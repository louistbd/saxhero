import type { App, Screen } from "./app";
import { h, everyFrame } from "./dom";
import { settingsScreen } from "./settings";
import { slider } from "./parts";
import { backdrop, themeNamed, wear } from "./themes";

const BEAT = 0.6;
const WARM_UP = 4;
const TAPS = 12;
/** On programme les clics au fur et à mesure : quitter l'écran les arrête. */
const AHEAD = 0.5;

/** Décalage médian entre les frappes et les clics les plus proches, en secondes. */
export function medianOffset(taps: readonly number[], first: number, beat: number): number {
  const offsets = taps.map((t) => t - first - Math.round((t - first) / beat) * beat).sort((a, b) => a - b);
  const middle = offsets.length / 2;
  return offsets.length % 2 ? offsets[Math.floor(middle)]! : (offsets[middle - 1]! + offsets[middle]!) / 2;
}

export function latencyScreen(app: App): Screen {
  let first = 0;
  let taps: number[] = [];
  let running = false;
  let clicks = 0;
  const lamps = h("div", { class: "lampes" }, ...Array.from({ length: TAPS }, () => h("i", { class: "perle" })));
  const message = h("p", { class: "consigne", aria: { live: "polite" } }, "Écoute les clics, puis tape sur Espace exactement avec eux, douze fois.");
  const startButton = h("button", { type: "button", class: "mode jouer", onclick: () => void begin() }, h("b", {}, "Lancer les clics"));
  const manual = h("div", {});
  const showManual = (): void => manual.replaceChildren(
    slider("À la main", Math.round(app.settings.latency * 1000), { min: -100, max: 350, step: 5 }, (v) => `${v} ms`, (v) => app.update({ latency: v / 1000 })));
  showManual();

  async function begin(): Promise<void> {
    startButton.blur();
    await app.audio.unlock();
    await app.loading;
    first = app.audio.clock() + 0.3;
    taps = [];
    running = true;
    startButton.disabled = true;
    clicks = 0;
    message.textContent = "Écoute d'abord quatre clics…";
  }
  function finish(): void {
    running = false;
    startButton.disabled = false;
    if (taps.length < TAPS / 2) {
      message.textContent = "Trop peu de frappes pour mesurer. Relance les clics et tape avec chacun d'eux.";
      return;
    }
    const offset = medianOffset(taps, first, BEAT);
    const spread = Math.max(...taps.map((t) => Math.abs(medianOffset([t], first, BEAT) - offset)));
    app.update({ latency: offset });
    showManual();
    message.textContent = `Réglé : ${Math.round(offset * 1000)} ms.` + (spread > 0.12 ? " Tes frappes varient beaucoup : refais-le si le jeu te semble décalé." : "");
  }
  app.onKey((e, down) => {
    if (!running || e.code !== "Space") return e.code === "Space" && document.activeElement?.tagName !== "BUTTON";
    if (down && !e.repeat) {
      const t = app.audio.heardAt(e.timeStamp);
      if (t > first + (WARM_UP - 0.5) * BEAT && taps.length < TAPS) taps.push(t);
    }
    return true;
  });
  const stop = everyFrame(() => {
    [...lamps.children].forEach((l, i) => l.classList.toggle("pleine", i < taps.length));
    if (!running) return;
    for (; clicks < WARM_UP + TAPS + 2 && first + clicks * BEAT < app.audio.clock() + AHEAD; clicks++)
      app.audio.click(first + clicks * BEAT, clicks % 4 === 0);
    const now = app.audio.heard();
    if (now > first + (WARM_UP - 0.5) * BEAT && taps.length < TAPS) message.textContent = "Tape maintenant, avec chaque clic.";
    if (taps.length >= TAPS || now > first + (WARM_UP + TAPS + 1.5) * BEAT) finish();
  });
  const el = h("main", { class: "ecran page" }, backdrop(themeNamed("velours")),
    h("header", { class: "entete" }, h("h1", {}, "Régler la latence"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(settingsScreen) }, "Retour"))),
    h("section", { class: "fiche" },
      h("p", {}, "Entre ton doigt et tes oreilles, il y a toujours un petit retard, surtout avec un casque sans fil. Ce réglage le mesure et le retire du jugement."),
      message, lamps, h("div", { class: "modes" }, startButton), manual));
  wear(el, themeNamed("velours"));
  return { el, destroy: stop };
}
