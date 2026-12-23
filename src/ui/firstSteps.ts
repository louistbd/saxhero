/** Premier lancement : quatre notes sous trois doigts, en les jouant. Elles suffisent pour le premier morceau. */
import { frenchNameOfMidi } from "../core/pitch";
import type { SaxKey } from "../core/keys";
import { SONGS } from "../songs";
import { freePlay, type App, type Screen } from "./app";
import { everyFrame, h } from "./dom";
import { gameScreen } from "./game";
import { homeScreen } from "./home";
import { createLobby, logo } from "./lobby";
import { themeNamed, wear } from "./themes";

interface Lesson { readonly say: (key: (k: SaxKey) => string) => string; readonly midi: number }

const LESSONS: readonly Lesson[] = [
  { say: (k) => `Appuie sur ${k("g1")}, et garde.`, midi: 71 },
  { say: (k) => `Garde ${k("g1")}, ajoute ${k("g2")}.`, midi: 69 },
  { say: (k) => `Garde les deux, ajoute ${k("g3")}.`, midi: 67 },
  { say: (k) => `Lève tout. ${k("g2")} tout seul.`, midi: 72 },
];
const SHOWN: readonly SaxKey[] = ["g1", "g2", "g3"];
/** Il faut entendre la note, pas seulement passer dessus. */
const HOLD_MS = 450;

export function firstStepsScreen(app: App): Screen {
  let index = 0;
  let since = 0;
  const blowing = freePlay(app);
  const lobby = createLobby(app);
  const order = h("h2", { aria: { live: "polite" } });
  const name = h("strong", {});
  const caps = SHOWN.map((k) => h("span", { class: "grosse-touche" }, app.labels.get(k) ?? ""));
  const found = h("p", { class: "trouvees" });
  const label = (k: SaxKey): string => app.labels.get(k) ?? "";
  const done = (next: (a: App) => Screen): void => { app.update({ welcomed: true }); app.show(next); };
  const actions = h("div", { class: "modes" });

  function show(): void {
    const lesson = LESSONS[index];
    order.textContent = lesson ? lesson.say(label) : "Quatre notes. Place à la musique.";
    found.replaceChildren(...LESSONS.slice(0, index).map((l) => h("span", {}, frenchNameOfMidi(l.midi))));
    if (lesson) return;
    actions.replaceChildren(
      h("button", { type: "button", class: "mode jouer", onclick: () => done((a) => gameScreen(a, SONGS[0]!, "jouer")) }, h("b", {}, "Jouer")),
      h("button", { type: "button", class: "mode", onclick: () => done(homeScreen) }, h("b", {}, "Voir les morceaux")));
    actions.querySelector("button")!.focus();
  }
  show();

  const el = h("main", { class: "ecran premiers-pas" },
    lobby.canvas,
    h("header", { class: "entete" }, logo(),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => done(homeScreen) }, "Passer"))),
    h("section", { class: "pas" }, order, h("div", { class: "grosses-touches" }, ...caps), h("p", { class: "note-jouee", aria: { live: "off" } }, name), found, actions));
  wear(el, themeNamed("lumiere"));

  const stop = everyFrame(() => {
    const blows = blowing();
    lobby.draw({ song: "lumiere", bpm: 96, at: 0.21, size: 0.76, act: index === LESSONS.length ? "fete" : blows ? "joue" : "attente", level: index === LESSONS.length ? 4 : 1 });
    const { keys, state } = app.hands;
    SHOWN.forEach((k, i) => caps[i]!.classList.toggle("enfoncee", keys.has(k)));
    name.textContent = keys.size > 0 ? frenchNameOfMidi(state.pitch) : "";
    const lesson = LESSONS[index];
    const now = performance.now();
    if (!lesson || state.pitch !== lesson.midi) { since = now; return; }
    if (now - since < HOLD_MS) return;
    since = now;
    index++;
    show();
  });
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
