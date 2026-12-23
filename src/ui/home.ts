import { frenchNameOfMidi, registerName } from "../core/pitch";
import { compileScore, makeTimeline } from "../core/notation";
import { createSaxRenderer } from "../render/sax";
import { SONGS } from "../songs";
import { actionLabel } from "../input/bindings";
import { freePlay, type App, type Screen } from "./app";
import { chartScreen } from "./chart";
import { everyFrame, h, surface } from "./dom";
import { gameScreen } from "./game";
import { learnScreen } from "./learn";
import { pearls, toggle } from "./parts";
import { settingsScreen } from "./settings";
import { bestOf } from "./store";
import type { Mode } from "./run";

let chosen = 0;

const MODES: readonly { mode: Mode; name: string; what: string }[] = [
  { mode: "apprendre", name: "Apprendre", what: "Quelques notes, puis les phrases. Le morceau t'attend." },
  { mode: "entrainer", name: "S'entraîner", what: "Au ralenti, un passage en boucle." },
  { mode: "jouer", name: "Jouer", what: "À la vitesse du morceau, pour le score." },
];

export function homeScreen(app: App): Screen {
  const sax = createSaxRenderer();
  const view = surface("sax-canvas", "Saxophone alto : les clés s'enfoncent quand tu joues");
  const blowing = freePlay(app);
  const name = h("strong", {});
  const register = h("span", {});
  const hint = h("span", { class: "indice" });

  const detail = h("div", { class: "morceau-choisi" });
  const reeds = SONGS.map((song, i) =>
    h("button", {
      class: "anche", type: "button", title: song.title,
      aria: { label: `${song.title}, ${song.level.toLocaleLowerCase("fr")}`, pressed: "false" },
      onclick: () => { chosen = i; select(); reeds[i]!.blur(); },
    }, h("span", { class: "anche-force" }, song.reed), h("span", { class: "anche-niveau" }, song.level)));

  function select(): void {
    const song = SONGS[chosen]!;
    reeds.forEach((r, i) => r.setAttribute("aria-pressed", String(i === chosen)));
    const seconds = Math.round(makeTimeline(compileScore(song), 1).duration);
    const best = bestOf(song.id, app.settings.autoBreath);
    detail.replaceChildren(
      h("h2", {}, song.title),
      h("p", { class: "credit" }, `${song.credit}. ${song.level}, ${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")}.`),
      h("div", { class: "modes" }, ...MODES.map((m) =>
        h("button", { class: `mode ${m.mode}`, type: "button", onclick: () => void start(m.mode) },
          h("b", {}, m.name), h("span", {}, m.what)))),
      h("p", { class: "record" }, ...(best
        ? [pearls(best.pearls), ` Ton record : ${best.points.toLocaleString("fr-FR")} points`]
        : ["Pas encore de record sur ce morceau."])),
    );
  }

  // Le dernier clic l'emporte, et quitter l'accueil pendant le chargement annule le départ.
  let request = 0;
  async function start(mode: Mode): Promise<void> {
    const mine = ++request;
    await app.audio.unlock();
    if (!(await (app.soundFailed ? app.loadSounds() : app.loading)) || mine !== request) return;
    app.show((a) => (mode === "apprendre" ? learnScreen(a, SONGS[chosen]!) : gameScreen(a, SONGS[chosen]!, mode)));
  }

  select();
  const breathKey = actionLabel(app.settings.bindings, "souffle");
  const explain = (): string => app.settings.autoBreath
    ? "Pose les doigts sur les lettres du sax : ça sonne tout seul."
    : `Pose les doigts sur les lettres du sax et souffle avec ${breathKey}.`;

  const el = h("main", { class: "ecran accueil" },
    h("header", { class: "entete" },
      h("h1", { class: "gravure" }, "Sax Hero"),
      h("nav", {},
        h("button", { type: "button", class: "lien", onclick: () => app.show(chartScreen) }, "Tablature"),
        h("button", { type: "button", class: "lien", onclick: () => app.show(settingsScreen) }, "Réglages"))),
    h("section", { class: "choix", aria: { label: "Morceaux" } },
      h("div", { class: "boite-anches" }, ...reeds),
      detail),
    h("section", { class: "libre", aria: { label: "Jeu libre" } },
      h("div", { class: "libre-note" },
        h("p", { class: "note-jouee", aria: { live: "off" } }, name, register), hint,
        toggle("Souffle automatique", app.settings.autoBreath, (on) => { app.update({ autoBreath: on }); select(); })),
      view.canvas));

  const stop = everyFrame(() => {
    const { keys, state } = app.hands;
    const blows = blowing();
    name.textContent = frenchNameOfMidi(state.pitch);
    register.textContent = registerName(state.pitch);
    el.classList.toggle("souffle", blows);
    hint.textContent = app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer."
      : app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : explain();
    sax.draw(view.begin(), { x: 0, y: 0, width: view.width, height: view.height },
      { pressed: keys, labels: app.labels, blowing: blows, clock: performance.now() / 1000, calm: app.calm });
  });
  return { el, destroy: () => { request++; stop(); view.destroy(); } };
}
