/** L'accueil : on choisit un morceau comme on choisit un disque, on l'entend, on joue. */
import { compileScore, makeTimeline } from "../core/notation";
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { everyFrame, h } from "./dom";
import { freePlayScreen } from "./freePlay";
import { gameScreen } from "./game";
import { learnScreen } from "./learn";
import { pearls } from "./parts";
import { createPreview } from "./preview";
import { settingsScreen } from "./settings";
import { bestOf } from "./store";
import { photo, themeOf, wear } from "./themes";
import type { Mode } from "./run";

let chosen = 0;

const MODES: readonly { mode: Mode; name: string; what: string }[] = [
  { mode: "jouer", name: "Jouer", what: "À la vraie vitesse, pour le score" },
  { mode: "apprendre", name: "Apprendre", what: "Note par note, le jeu t'attend" },
  { mode: "entrainer", name: "S'entraîner", what: "Au ralenti, en boucle" },
];

const minutes = (seconds: number): string => `${Math.floor(seconds / 60)}\u00a0min\u00a0${String(Math.round(seconds % 60)).padStart(2, "0")}`;

export function homeScreen(app: App): Screen {
  const preview = createPreview(app);
  const title = h("h2", {});
  const mood = h("p", { class: "credit" });
  const record = h("p", { class: "record" });
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  const picture = h("div", { class: "photo", aria: { hidden: "true" } });
  const poster = h("section", { class: "affiche", aria: { label: "Morceau choisi" } },
    title, mood,
    h("div", { class: "modes" }, ...MODES.map((m) =>
      h("button", { class: `mode ${m.mode}`, type: "button", title: m.what, onclick: () => void start(m.mode) }, h("b", {}, m.name)))),
    record, status);

  const sleeves = SONGS.map((song, i) => {
    const best = bestOf(song.id, app.settings.autoBreath);
    const el = h("button", {
      class: "pochette", type: "button",
      aria: { label: `${song.title}, ${song.level.toLocaleLowerCase("fr")}`, pressed: "false" },
      onclick: () => { select(i); el.blur(); },
    }, photo(themeOf(song), "pochette-photo"), h("b", {}, song.title), h("span", {}, best ? pearls(best.pearls) : song.level));
    wear(el, themeOf(song));
    return el;
  });

  const el = h("main", { class: "ecran accueil" },
    picture,
    h("header", { class: "entete" },
      h("h1", { class: "marque" }, "Sax Hero"),
      h("nav", {},
        h("button", { type: "button", class: "lien", onclick: () => app.show(freePlayScreen) }, "Jeu libre"),
        h("button", { type: "button", class: "lien", onclick: () => app.show(chartScreen) }, "Tablature"),
        h("button", { type: "button", class: "lien", onclick: () => app.show(settingsScreen) }, "Réglages"))),
    poster,
    h("section", { class: "pochettes", aria: { label: "Morceaux" } }, ...sleeves));

  function select(i: number): void {
    chosen = (i + SONGS.length) % SONGS.length;
    const song = SONGS[chosen]!;
    const best = bestOf(song.id, app.settings.autoBreath);
    sleeves.forEach((s, k) => s.setAttribute("aria-pressed", String(k === chosen)));
    sleeves[chosen]!.scrollIntoView({ block: "nearest", inline: "nearest" });
    wear(el, themeOf(song));
    title.textContent = song.title;
    title.classList.toggle("long", song.title.length > 22);
    mood.replaceChildren(`${song.mood}. ${song.level}, ${minutes(makeTimeline(compileScore(song), 1).duration)}.`, h("br", {}), `${song.credit}.`);
    record.replaceChildren(...(best
      ? [pearls(best.pearls), h("span", {}, `Record : ${best.points.toLocaleString("fr-FR")} points`)]
      : ["Pas encore de record sur ce morceau."]));
    const shot = photo(themeOf(song));
    picture.className = `photo photo-${themeOf(song).name}`;
    picture.replaceChildren(shot);
    if (!app.calm) {
      shot.animate([{ transform: "translateX(5%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
      title.animate([{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    preview.play(song);
  }

  // Le dernier clic l'emporte, et quitter l'accueil pendant le chargement annule le départ.
  let request = 0;
  let loading = false;
  async function start(mode: Mode): Promise<void> {
    const mine = ++request;
    loading = true;
    await app.audio.unlock();
    const ready = await (app.soundFailed ? app.loadSounds() : app.loading);
    if (mine === request) loading = false;
    if (!ready || mine !== request) return;
    app.show((a) => (mode === "apprendre" ? learnScreen(a, SONGS[chosen]!) : gameScreen(a, SONGS[chosen]!, mode)));
  }

  app.onKey((e, down) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
    if (step) {
      if (down) select(chosen + step);
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat) void start("jouer");
    return true;
  });
  select(chosen);

  const stop = everyFrame(() => {
    status.textContent = app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer."
      : loading && app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : "";
  });
  return { el, destroy: () => { request++; stop(); preview.stop(); } };
}
