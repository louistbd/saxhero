/** Le vestiaire : tous les chapeaux du canard, gagnés ou à gagner. Celui qu'on choisit va droit sur sa tête. */
import { goalOf, HATS, ownsHat, TOUR_HAT } from "../core/hats";
import { hatReady, loadScene } from "../render/scene";
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { chooseSong, homeScreen } from "./home";
import { createLobby } from "./lobby";
import { choice, hatIcon, medal } from "./parts";
import { hatRank } from "./store";
import { themeNamed, themeOf, wear } from "./themes";
import { tourScreen } from "./tour";

const COLUMNS = 6;
const capital = (text: string): string => text[0]!.toLocaleUpperCase("fr") + text.slice(1);

export function wardrobeScreen(app: App): Screen {
  const lobby = createLobby(app);
  const hats = HATS.map((hat) => {
    const rank = hatRank(hat.id);
    // Sans l'article : « Bonnet de Noël ».
    return { ...hat, title: capital(hat.name.replace(/^(le|la) /, "")), rank, owned: ownsHat(hat.id, rank), song: SONGS.find((s) => s.id === hat.id) };
  });
  const won = hats.filter((hat) => hat.owned).length;
  let at = Math.max(0, hats.findIndex((hat) => hat.id === app.hat.id));

  const cells = hats.map((hat, i) => {
    const el = h("button", {
      type: "button", class: hat.owned ? "chapeau-case" : "chapeau-case a-gagner",
      aria: { label: `${hat.title}, ${hat.owned ? "gagné" : "à gagner"}`, pressed: "false" },
      onclick: () => { el.blur(); select(i); app.audio.effect("choix"); },
    }, hatIcon(hat.id, hat.owned), hat.rank !== undefined && hat.song && medal(hat.rank));
    wear(el, hat.song ? themeOf(hat.song) : themeNamed(hat.id === TOUR_HAT ? "paris" : "trottoir"));
    return el;
  });

  const title = h("h2", {});
  const text = h("p", {});
  const go = choice("", () => {
    const { song } = hats[at]!;
    app.audio.effect("valider");
    if (song) chooseSong(song.id);
    app.show(song ? homeScreen : tourScreen);
  }, true);
  const back = (): void => { app.audio.effect("retour"); app.show(homeScreen); };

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
    const tour = hat.id === TOUR_HAT;
    text.textContent = tour ? (goal?.rank === "B" ? "Gagne les huit villes de la tournée pour la recevoir." : goal ? "Affiche complet dans les huit villes pour la faire briller." : "Complet partout : elle brille de mille feux.")
      : !hat.song ? `Celui des débuts. Tu as ${won} chapeau${won > 1 ? "x" : ""} sur ${hats.length}.`
      : goal ? `Rang ${goal.rank} sur ${hat.song.title} pour ${it} ${goal.rank === "S" ? "faire briller" : "gagner"}.` : "Rang S : il brille de mille feux.".replace("il", it === "la" ? "elle" : "il");
    go.textContent = tour ? "Aller à la tournée" : "Aller au morceau";
    go.hidden = !goal || (!hat.song && !tour);
    void loadScene(app.instrument, place(), hat.id);
  }
  const place = (): string => hats[at]!.song?.id ?? (hats[at]!.id === TOUR_HAT ? "paris" : SONGS[0]!.id);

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
