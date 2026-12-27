import { around } from "../core/fullKeyboard";
import { INSTRUMENTS, type InstrumentId } from "../core/instruments";
import { surely } from "../core/judge";
import type { Fingering } from "../core/keys";
import { frenchNameOfMidi } from "../core/pitch";
import { drawFingering } from "../render/diagram";
import { PALETTE } from "../render/palette";
import { createSaxRenderer } from "../render/sax";
import { createTrumpetRenderer } from "../render/trumpet";
import { freePlay, type App, type Screen } from "./app";
import { createStation } from "./dial";
import { everyFrame, h, surface } from "./dom";
import { homeScreen } from "./home";
import { keysToTouch } from "./keyboard";
import { fingeringText, pistons, saxBox } from "./parts";
import { createStill, write } from "./still";
import { backdrop, themeNamed, wear } from "./themes";
import { reviewScreen } from "./review";

const { papier: PAPER, encre: INK } = PALETTE;

/** Les rangées de notes, chacune jusqu'à sa dernière. */
const ROWS: Readonly<Record<InstrumentId, readonly { readonly to: number; readonly title: string }[]>> = {
  sax: [{ to: 73, title: "Sans octave" }, { to: 85, title: "Avec l'octave" }, { to: 90, title: "Clés de paume" }],
  trompette: [{ to: 65, title: "Grave" }, { to: 77, title: "Médium" }, { to: 84, title: "Aigu" }],
};

/** Tablature : toutes les notes de l'instrument, leurs doigtés, et l'instrument pour essayer. */
export function chartScreen(app: App): Screen {
  app.playFreely();
  const player = INSTRUMENTS[app.instrument];
  const trumpet = player.id === "trompette";
  let midi = 67;
  let expected: Fingering = app.fingering(midi);
  const view = surface(trumpet ? "trompette-canvas" : "sax-canvas", `${trumpet ? "Trompette : les pistons" : "Saxophone : les clés"} de la note choisie ${trumpet ? "sont montrés" : "sont entourées"}`);
  const changed = createStill();
  const picture = trumpet ? drawTrumpet() : drawSax();
  const station = createStation(app);
  const sounding = freePlay(app, { aim: () => midi });
  const sheet = h("div", { class: "fiche" });
  const heard = h("p", { class: "note-jouee", aria: { live: "off" } });
  const all = Array.from({ length: player.highest - player.lowest + 1 }, (_, i) => player.lowest + i);
  const buttons = new Map(all.map((m) => [m, h("button", {
    type: "button", class: frenchNameOfMidi(m).length > 3 || /[♯♭]/.test(frenchNameOfMidi(m)) ? "note alteree" : "note",
    aria: { label: `${frenchNameOfMidi(m)} ${player.registerOf(m)}`, pressed: "false" },
    onclick: () => { midi = m; expected = app.fingering(m); buttons.get(m)!.blur(); show(); },
  }, frenchNameOfMidi(m))]));

  /** Vrai s'il faut redessiner l'instrument. */
  function moved(ready: boolean, pressed: Fingering, blowing: boolean): boolean {
    return changed(ready, [...pressed], [...expected], blowing, [...app.labels.values()], view.width, view.height, devicePixelRatio);
  }
  function drawSax(): (keys: Fingering, blowing: boolean) => void {
    const sax = createSaxRenderer();
    return (pressed, blowing) => {
      // Le souffle vacille dans le pavillon, sauf au calme.
      if (moved(sax.ready, pressed, blowing) || (blowing && !app.calm)) sax.draw(view.begin(), saxBox(view), { pressed, expected, labels: app.labels, blowing, clock: performance.now() / 1000, calm: app.calm });
    };
  }
  function drawTrumpet(): (keys: Fingering, blowing: boolean) => void {
    const instrument = createTrumpetRenderer();
    return (pressed, blowing) => {
      if (!moved(instrument.ready, pressed, blowing)) return;
      const { width, height } = view;
      instrument.draw(view.begin(), { x: width * 0.03, y: height * 0.16, width: width * 0.88, height: height * 0.8 }, { pressed, expected, labels: app.labels, blowing, right: player.gives(pressed, midi) });
    };
  }

  function show(): void {
    buttons.forEach((b, m) => b.setAttribute("aria-pressed", String(m === midi)));
    sheet.replaceChildren(
      h("div", { class: "fiche-note" },
        h("h2", {}, h("strong", {}, frenchNameOfMidi(midi)), " ", h("small", {}, player.registerOf(midi))),
        fingeringText(expected, app.labels, app.instrument),
        h("p", { class: "credit" }, `Son réel : ${frenchNameOfMidi(midi + player.transposition)}.`)),
      h("div", { class: "doigtes" }, ...player.fingerings(midi).map((f) => {
        const pick = h("button", { type: "button", class: "doigte-choix", aria: { pressed: String(f.keys === expected) }, onclick: () => { expected = f.keys; show(); } },
          trumpet ? pistons(f.keys) : diagram(f.keys), h("span", {}, f.name));
        return pick;
      })),
    );
  }
  function diagram(keys: Fingering): HTMLElement {
    const canvas = h("canvas", { width: 180, height: 420, class: "schema" });
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    drawFingering(ctx, { x: 5, y: 5, width: 80, height: 200 }, keys, INK, PAPER);
    return canvas;
  }
  show();

  const rows = ROWS[app.instrument];
  const el = h("main", { class: trumpet ? "ecran tablature trompette" : "ecran tablature" }, backdrop(themeNamed("saints")),
    h("header", { class: "entete" }, h("h1", {}, "Tablature"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(reviewScreen) }, "Fiche à relire"), h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
    h("section", { class: "notes" },
      h("div", { class: "registres" }, ...rows.map((r, i) =>
        h("div", { class: "registre" }, h("h3", {}, r.title), ...all.filter((m) => m <= r.to && m > (rows[i - 1]?.to ?? 0)).map((m) => buttons.get(m)!)))),
      sheet),
    h("section", { class: "poste" }, station.el, heard),
    h("aside", { class: "etui" }, view.canvas));

  /** Le clavier est plein : ce qui manque pour faire la note choisie, si on ne sait pas encore qu'il s'arrête là. */
  function doubt(keys: Fingering): string {
    const hidden = keysToTouch(around(keys, midi)).filter((k) => !keys.has(k)).map((k) => app.labels.get(k) ?? "?");
    return `Il manque ${hidden.join(" et ")}. Si tu ${hidden.length > 1 ? "les" : "la"} tiens déjà, c'est ton clavier qui s'arrête à six touches.`;
  }
  const stop = everyFrame(() => {
    const { keys, state } = app.hands;
    const blows = sounding() !== undefined;
    const seen = player.gives(keys, midi);
    const right = seen || surely(state, midi);
    // Le clavier ne dit pas tout : on montre aussi les touches qu'il cache.
    const pressed = right && !seen ? around(keys, midi) : keys;
    write(heard, !blows ? (app.real ? "Joue cette note." : "Essaie ce doigté sur le clavier.") : right ? `${frenchNameOfMidi(midi)} : c'est la bonne note.`
      : state.beyond?.includes(midi) ? doubt(keys) : `Tu joues ${frenchNameOfMidi(state.pitch)} ${player.registerOf(state.pitch)}.`);
    heard.classList.toggle("bonne", blows && right);
    station.draw({ pressed, expected, blowing: state.breath > 0, right });
    picture(pressed, blows);
  });
  wear(el, themeNamed("saints"));
  return { el, destroy: () => { stop(); view.destroy(); station.destroy(); } };
}
