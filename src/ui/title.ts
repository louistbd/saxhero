/** L'écran titre, qui est aussi le menu du jeu. Le premier geste réveille le son : les navigateurs se taisent avant. */
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { concertScreen } from "./concert";
import { createScreen } from "./create";
import { everyFrame, h } from "./dom";
import { chooseInstrumentScreen } from "./firstSteps";
import { freePlayScreen } from "./freePlay";
import { homeScreen } from "./home";
import { createLobby, logo } from "./lobby";
import { musicScreen } from "./music";
import { keyHelp } from "./parts";
import { settingsScreen } from "./settings";
import { sheetsScreen } from "./sheets";
import { themeOf, wear } from "./themes";
import { tourScreen } from "./tour";
import { wardrobeScreen } from "./wardrobe";

type Entry = readonly [name: string, what: string, screen: (app: App) => Screen];
const MAIN: readonly Entry[] = [
  ["Jouer", "Choisis un morceau", homeScreen],
  ["La tournée", "De ville en ville, jusqu'à Paris", tourScreen],
  ["Le concert", "Trois morceaux, et un rappel", concertScreen],
  ["Jeu libre", "Improvise avec l'orchestre", freePlayScreen],
];
const MORE: readonly Entry[] = [
  ["Tablature", "Tous les doigtés", chartScreen],
  ["Vestiaire", "Tes chapeaux", wardrobeScreen],
  ["Réglages", "Touches, sons et volumes", settingsScreen],
  ["Ta musique", "Joue sur ta chanson", musicScreen],
  ["Créer", "Écris ton morceau en le jouant", createScreen],
  ["Mes partitions", "Ajoute une partition", sheetsScreen],
];
/** Gardé d'une visite à l'autre : on revient sur ce qu'on vient de quitter. */
let last = 0;

export function titleScreen(app: App): Screen {
  const song = SONGS[0]!;
  const lobby = createLobby(app);
  const entries = [...MAIN, ...MORE];
  let gone = false;
  const enter = (i: number): void => {
    if (gone) return;
    gone = true;
    last = i;
    void app.audio.unlock().then(() => app.audio.effect("valider"));
    const welcomed = app.settings.welcomed || app.settings.trumpetWelcomed;
    app.show(i === 0 && !welcomed ? chooseInstrumentScreen : entries[i]![2]);
  };
  // Une souris qui bouge choisit. Posée là où le menu s'ouvre, elle ne compte pas : Firefox la dit « entrée » dans le bouton.
  const buttons = entries.map(([name, what], i) => h("button", { type: "button", class: i < MAIN.length ? "entree" : "entree petite", aria: { label: name }, title: what, onclick: () => enter(i), onpointermove: () => pick(i) }, h("b", {}, name), i < MAIN.length && h("small", {}, what)));
  let at = 0;
  function pick(i: number): void {
    at = i;
    buttons.forEach((b, k) => b.classList.toggle("choisi", k === at));
  }
  const el = h("main", { class: "ecran titre" }, lobby.canvas,
    h("div", { class: "titre-bloc" }, logo(),
      h("nav", { class: "menu", aria: { label: "Menu" } }, ...buttons.slice(0, MAIN.length), h("div", { class: "menu-suite" }, ...buttons.slice(MAIN.length)))),
    keyHelp([["↑", "↓"], "choisir"], [["Espace"], "ouvrir"]));
  wear(el, themeOf(song));
  pick(last < buttons.length ? last : 0);

  /** Les quatre grandes entrées, puis deux rangées de trois. */
  const wide = MAIN.length;
  const moves: Readonly<Record<string, () => number>> = {
    ArrowDown: () => (at < wide ? at + 1 : at + 3 < buttons.length ? at + 3 : 0),
    ArrowUp: () => (at === 0 ? buttons.length - 3 : at < wide ? at - 1 : at < wide + 3 ? wide - 1 : at - 3),
    ArrowRight: () => (at < wide ? at : at + 1 < buttons.length ? at + 1 : wide),
    ArrowLeft: () => (at < wide ? at : at > wide ? at - 1 : buttons.length - 1),
  };
  app.onKey((e, down) => {
    const move = moves[e.code];
    if (move) {
      if (down) pick(move());
      return true;
    }
    if (!["Space", "Enter", "NumpadEnter"].includes(e.code)) return false;
    if (down && !e.repeat) enter(document.activeElement instanceof HTMLButtonElement ? Math.max(0, buttons.indexOf(document.activeElement)) : at);
    return true;
  });
  const stop = everyFrame(() => lobby.draw({ song: song.id, bpm: song.bpm, at: 0.25, size: 0.84, level: 2 }));
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
