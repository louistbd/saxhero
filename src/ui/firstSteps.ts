/** Premier lancement : l'instrument, puis quatre notes sous trois doigts, en les jouant. Elles suffisent pour le premier morceau. */
import type { InstrumentId } from "../core/instruments";
import type { Key } from "../core/keys";
import { frenchNameOfMidi } from "../core/pitch";
import { SONGS } from "../songs";
import { freePlay, type App, type Screen } from "./app";
import { everyFrame, h } from "./dom";
import { write } from "./still";
import { gameScreen } from "./game";
import { homeScreen } from "./home";
import { createLobby, logo } from "./lobby";
import { themeNamed, wear } from "./themes";
import { tourScreen } from "./tour";

interface Lesson { readonly say: (key: (k: Key) => string) => string; readonly midi: number }

const LESSONS: Readonly<Record<InstrumentId, readonly Lesson[]>> = {
  sax: [
    { say: (k) => `Appuie sur ${k("g1")}, et garde.`, midi: 71 },
    { say: (k) => `Garde ${k("g1")}, ajoute ${k("g2")}.`, midi: 69 },
    { say: (k) => `Garde les deux, ajoute ${k("g3")}.`, midi: 67 },
    { say: (k) => `Lève tout. ${k("g2")} tout seul.`, midi: 72 },
  ],
  trompette: [
    { say: (k) => `Souffle avec ${k("levreDoGrave")}, et garde.`, midi: 67 },
    { say: (k) => `Souffle toujours, ajoute ${k("p1")} et ${k("p2")}.`, midi: 69 },
    { say: (k) => `Lève ${k("p1")}, garde ${k("p2")}.`, midi: 71 },
    { say: (k) => `Lève ${k("p2")}, et souffle à nouveau.`, midi: 72 },
  ],
};
/** Les touches des premières notes. À la trompette, celle du souffle est large, sous les pistons. */
const SHOWN: Readonly<Record<InstrumentId, readonly Key[]>> = { sax: ["g1", "g2", "g3"], trompette: ["p1", "p2", "p3", "levreDoGrave"] };
/** Il faut entendre la note, pas seulement passer dessus. */
const HOLD_MS = 450;

const entrance = (skip: () => void): HTMLElement =>
  h("header", { class: "entete" }, logo(), h("nav", {}, h("button", { type: "button", class: "lien", onclick: skip }, "Passer")));

/** Première visite : saxophone ou trompette. */
export function chooseInstrumentScreen(app: App): Screen {
  const lobby = createLobby(app);
  const start = (instrument: InstrumentId): void => { app.update({ instrument }); app.audio.effect("valider"); app.show(firstStepsScreen); };
  const button = (instrument: InstrumentId, name: string): HTMLElement =>
    // Le canard prend l'instrument qu'on regarde. Une souris posée là ne regarde rien : il faut la bouger.
    h("button", { type: "button", class: "mode", onclick: () => start(instrument), onfocus: () => app.update({ instrument }), onpointermove: () => { if (app.instrument !== instrument) app.update({ instrument }); } }, h("b", {}, name));
  const el = h("main", { class: "ecran premiers-pas" }, lobby.canvas, entrance(() => { app.welcome(); app.show(homeScreen); }),
    h("section", { class: "pas" }, h("h2", {}, "Quel instrument ?"), h("div", { class: "modes choix-instrument" }, button("sax", "Saxophone"), button("trompette", "Trompette"))));
  wear(el, themeNamed("lumiere"));
  const stop = everyFrame(() => lobby.draw({ song: "lumiere", bpm: 96, at: 0.21, size: 0.76, act: "attente" }));
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}

export function firstStepsScreen(app: App): Screen {
  const lessons = LESSONS[app.instrument];
  const shown = SHOWN[app.instrument];
  let index = 0;
  let since = 0;
  const sounding = freePlay(app, { aim: () => lessons[Math.min(index, lessons.length - 1)]!.midi });
  const lobby = createLobby(app);
  const order = h("h2", { aria: { live: "polite" } });
  const name = h("strong", {});
  const label = (k: Key): string => app.labels.get(k) ?? "";
  const caps = shown.map((k) => h("span", { class: k === "levreDoGrave" ? "grosse-touche large" : "grosse-touche" }, label(k)));
  const found = h("p", { class: "trouvees" });
  const done = (next: (a: App) => Screen): void => { app.welcome(); app.show(next); };
  const actions = h("div", { class: "modes" });

  function show(): void {
    const lesson = lessons[index];
    order.textContent = lesson ? lesson.say(label) : "Quatre notes. Place à la musique.";
    found.replaceChildren(...lessons.slice(0, index).map((l) => h("span", {}, frenchNameOfMidi(l.midi))));
    if (lesson) return;
    actions.replaceChildren(
      h("button", { type: "button", class: "mode jouer", onclick: () => done((a) => gameScreen(a, a.fit(SONGS[0]!), "jouer")) }, h("b", {}, "Jouer")),
      h("button", { type: "button", class: "mode", onclick: () => done((a) => tourScreen(a)) }, h("b", {}, "Partir en tournée")),
      h("button", { type: "button", class: "mode", onclick: () => done(homeScreen) }, h("b", {}, "Voir les morceaux")));
    actions.querySelector("button")!.focus();
  }
  show();

  const el = h("main", { class: "ecran premiers-pas" },
    lobby.canvas,
    entrance(() => done(homeScreen)),
    h("section", { class: "pas" }, order, h("div", { class: "grosses-touches" }, ...caps), h("p", { class: "note-jouee", aria: { live: "off" } }, name), found, actions));
  wear(el, themeNamed("lumiere"));

  const stop = everyFrame(() => {
    const heard = sounding();
    lobby.draw({ song: "lumiere", bpm: 96, at: 0.21, size: 0.76, act: index === lessons.length ? "fete" : heard ? "joue" : "attente", level: index === lessons.length ? 4 : 1 });
    const { keys, state } = app.hands;
    const trumpet = app.instrument === "trompette";
    shown.forEach((k, i) => caps[i]!.classList.toggle("enfoncee", k === "levreDoGrave" ? state.breath > 0 : keys.has(k)));
    // Au sax, les doigts suffisent à nommer la note. À la trompette, il faut l'entendre.
    const played = trumpet ? heard : keys.size > 0 ? state.pitch : undefined;
    write(name, played ? frenchNameOfMidi(played) : "");
    const lesson = lessons[index];
    const now = performance.now();
    if (!lesson || played !== lesson.midi) { since = now; return; }
    if (now - since < HOLD_MS) return;
    since = now;
    index++;
    show();
  });
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
