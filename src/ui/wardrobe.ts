/** Le vestiaire : tous les chapeaux du canard, gagnés ou à gagner. Celui qu'on choisit va droit sur sa tête. */
import { EXCHANGES, FINE } from "../core/echo";
import { CONCERT_HAT, DUO_HAT, ECHO_HAT, goalOf, HATS, ownsHat, SOLO_HAT, TOUR_HAT } from "../core/hats";
import { hatReady, loadScene } from "../render/scene";
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { concertScreen } from "./concert";
import { everyFrame, h } from "./dom";
import { freePlayScreen } from "./freePlay";
import { chooseSong, homeScreen } from "./home";
import { createLobby } from "./lobby";
import { choice, hatIcon, medal } from "./parts";
import { hatRank, progressOf } from "./store";
import { themeNamed, themeOf, wear } from "./themes";
import { titleScreen } from "./title";
import { tourScreen } from "./tour";

const COLUMNS = 8;

/** Les chapeaux qui ne viennent pas d'un seul morceau : leur décor, et où aller les gagner. */
interface Elsewhere {
  readonly decor: string;
  readonly go: string;
  readonly screen: (app: App) => Screen;
  /** Pour le gagner, pour le faire briller, et quand c'est fait. Ceux qui demandent plusieurs morceaux le disent eux-mêmes : progressOf. */
  readonly goals?: readonly [toWin: string, toShine: string, done: string];
}
const ELSEWHERE: Readonly<Record<string, Elsewhere>> = {
  [TOUR_HAT]: {
    decor: "paris", go: "Aller à la tournée", screen: (app) => tourScreen(app),
    goals: ["Gagne les huit villes de la tournée pour la recevoir.", "Affiche complet dans les huit villes pour la faire briller.", "Complet partout : elle brille de mille feux."],
  },
  [ECHO_HAT]: {
    decor: "velours", go: "Aller au jeu libre", screen: (app) => freePlayScreen(app),
    goals: [`À « L'écho », rejoue de mémoire ${FINE} phrases sur ${EXCHANGES} pour le gagner.`, `À « L'écho », rejoue les ${EXCHANGES} phrases de mémoire pour le faire briller.`, `${EXCHANGES} phrases sur ${EXCHANGES} : il brille de mille feux.`],
  },
  [DUO_HAT]: { decor: "teafortwo", go: "Jouer en duo", screen: (app) => { app.update({ duo: true }); return homeScreen(app); } },
  [CONCERT_HAT]: {
    decor: "broadway", go: "Aller au concert", screen: (app) => concertScreen(app),
    goals: ["Joue un concert entier, rappel compris, avec un rang B de moyenne pour le gagner.", "Rang S aux quatre morceaux d'un concert pour le faire briller.", "Rang S du début au rappel : il brille de mille feux."],
  },
  [SOLO_HAT]: { decor: "stardust", go: "Choisir un morceau", screen: (app) => homeScreen(app) },
};
const capital = (text: string): string => text[0]!.toLocaleUpperCase("fr") + text.slice(1);

export function wardrobeScreen(app: App): Screen {
  const lobby = createLobby(app);
  const hats = HATS.map((hat) => {
    const rank = hatRank(hat.id);
    // Sans l'article : « Bonnet de Noël ».
    return { ...hat, title: capital(hat.name.replace(/^(le |la |l')/, "")), rank, owned: ownsHat(hat.id, rank), song: SONGS.find((s) => s.id === hat.id), elsewhere: ELSEWHERE[hat.id] };
  });
  const won = hats.filter((hat) => hat.owned).length;
  let at = Math.max(0, hats.findIndex((hat) => hat.id === app.hat.id));

  const cells = hats.map((hat, i) => {
    const el = h("button", {
      type: "button", class: hat.owned ? "chapeau-case" : "chapeau-case a-gagner",
      aria: { label: `${hat.title}, ${hat.owned ? "gagné" : "à gagner"}`, pressed: "false" },
      onclick: () => { el.blur(); select(i); app.audio.effect("choix"); },
    }, hatIcon(hat.id, hat.owned), hat.rank !== undefined && hat.song && medal(hat.rank));
    wear(el, hat.song ? themeOf(hat.song) : themeNamed(hat.elsewhere?.decor ?? "trottoir"));
    return el;
  });

  const title = h("h2", {});
  const text = h("p", {});
  const go = choice("", () => {
    const { song, elsewhere } = hats[at]!;
    app.audio.effect("valider");
    if (song) chooseSong(song.id);
    app.show(elsewhere?.screen ?? homeScreen);
  }, true);
  const back = (): void => { app.audio.effect("retour"); app.show(titleScreen); };

  const el = h("main", { class: "ecran vestiaire" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, "Vestiaire"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: back }, "Retour"))),
    h("section", { class: "chapeaux", aria: { label: "Chapeaux" } }, h("div", { class: "chapeaux-grille" }, ...cells),
      h("div", { class: "chapeau-texte", aria: { live: "polite" } }, h("div", {}, title, text), go)));

  function select(i: number): void {
    at = i;
    const hat = hats[i]!;
    cells.forEach((c, k) => { c.classList.toggle("choisi", k === i); c.setAttribute("aria-pressed", String(k === i)); });
    if (hat.owned && app.settings.hat !== hat.id) app.update({ hat: hat.id });
    const goal = goalOf(hat.id, hat.rank);
    title.textContent = hat.title;
    const it = hat.name.startsWith("la ") ? "la" : "le";
    const { elsewhere } = hat;
    text.textContent = elsewhere ? elsewhere.goals?.[goal?.rank === "B" ? 0 : goal ? 1 : 2] ?? progressOf(hat.id)!.text
      : !hat.song ? `Celui des débuts. Tu as ${won} chapeau${won > 1 ? "x" : ""} sur ${hats.length}.`
      : goal ? `Rang ${goal.rank} sur ${hat.song.title} pour ${it} ${goal.rank === "S" ? "faire briller" : "gagner"}.` : "Rang S : il brille de mille feux.".replace("il", it === "la" ? "elle" : "il");
    go.textContent = elsewhere?.go ?? "Aller au morceau";
    go.hidden = !goal || (!hat.song && !elsewhere);
    void loadScene(app, place(), hat.id);
  }
  const place = (): string => hats[at]!.song?.id ?? hats[at]!.elsewhere?.decor ?? SONGS[0]!.id;

  app.onKey((e, down) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS }[e.code];
    if (step) {
      if (down) { select((at + step + hats.length) % hats.length); app.audio.effect("choix"); }
      return true;
    }
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) back();
    return true;
  });
  select(at);

  const stop = everyFrame(() => {
    lobby.draw({ song: place(), bpm: hats[at]!.song?.bpm ?? SONGS[0]!.bpm, at: 0.185, size: 0.66, act: hatReady(hats[at]!.id) && hats[at]!.owned ? "fete" : "attente" });
  });
  return { el, destroy: () => { stop(); lobby.destroy(); } };
}
