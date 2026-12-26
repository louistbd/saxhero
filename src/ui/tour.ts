/** La tournée : une affiche de concert par ville, et la route qui les relie. Les règles sont dans core/tour.ts. */
import type { SongSource } from "../core/notation";
import { nextSong, STOPS, stopGoal, tourState, type StopState } from "../core/tour";
import { songFor } from "../core/transpose";
import { publicFile } from "../files";
import { loadScene } from "../render/scene";
import { SONGS } from "../songs";
import type { App, Screen } from "./app";
import { everyFrame, h } from "./dom";
import { homeScreen } from "./home";
import { createLauncher } from "./launch";
import { createLobby } from "./lobby";
import { medal, modeButtons, MODES, stars } from "./parts";
import { createPreview } from "./preview";
import { rankOf } from "./store";
import { themeNamed, wear } from "./themes";

/** Gardés d'une visite à l'autre : la ville qu'on regardait, son morceau, et jusqu'où la tournée était allée. */
let at = 0;
let last: string | undefined;
let reached: number | undefined;

/** Sur l'affiche, un nom long prend deux lignes. */
const LINES: Readonly<Record<string, readonly string[]>> = { "nouvelle-orleans": ["La Nouvelle-", "Orléans"] };
/** Largeur d'un texte dans la police des titres, à la taille 1 : chaque ville s'étire jusqu'aux bords de l'affiche. */
function widthOf(text: string): number {
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.font = '100px "Titan One"';
  return pen.measureText(text).width / 100;
}

export function tourScreen(app: App): Screen {
  const state = tourState(rankOf);
  const here = state.findLastIndex((s) => s.open);
  /** D'où part le véhicule : la ville où l'on était la dernière fois. */
  const from = Math.min(reached ?? here, here);
  if (reached !== here) at = here;
  reached = here;

  const songOf = (id: string): SongSource => SONGS.find((s) => s.id === id)!;
  const preview = createPreview(app);
  const launcher = createLauncher(app);
  const lobby = createLobby(app);
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  let song = songOf(STOPS[at]!.songs[0]!);
  /** Le décor affiché : celui d'avant, tant que le nouveau n'est pas chargé. */
  let decor = STOPS[at]!.id;

  const playable = (id: string, { stop, open, encore }: StopState): boolean => open && (id !== stop.encore || encore);
  function play(index: number): void {
    if (playable(song.id, state[at]!)) void launcher.start(song, MODES[index]!.mode);
  }
  const buttons = modeButtons(play);
  buttons[0]!.classList.add("choisi");
  const modes = h("div", { class: "modes" }, ...buttons);
  let rows: readonly { readonly id: string; readonly el: HTMLElement; readonly head: HTMLElement }[] = [];

  /** L'affiche d'une ville. */
  function poster(s: StopState): HTMLElement {
    const { stop, open, won, full } = s;
    rows = [...stop.songs, stop.encore].map((id) => {
      const { title } = songOf(id);
      const rank = rankOf(id);
      const head = h("button", { type: "button", class: "numero-tete", onclick: () => { head.blur(); if (id !== song.id) { app.audio.effect("choix"); pick(id); } } },
        id === stop.encore && h("small", {}, "Rappel"), h("b", {}, title), h("i", { class: "conduite" }), stars(songOf(id)),
        rank !== undefined ? medal(rank) : h("span", { class: "medaille vide", aria: { hidden: "true" } }));
      const el = h("li", { class: ["numero", id === stop.encore && "rappel", !playable(id, s) && "ferme"].filter(Boolean).join(" ") }, head);
      return { id, el, head };
    });
    const lines = LINES[stop.id] ?? [stop.name];
    const el = h("article", { class: open ? "affiche" : "affiche fermee", aria: { label: stop.name } },
      h("header", {}, h("p", {}, !open ? "Bientôt, un canard joue à" : won ? "Ce soir encore, un canard joue à" : "Ce soir, un canard joue à"),
        h("h2", { aria: { label: stop.name } }, ...lines.map((text) => { const line = h("span", {}, text); line.style.setProperty("--large", widthOf(text).toFixed(3)); return line; }))),
      h("p", { class: "histoire" }, stop.story),
      h("ol", { class: "programme" }, ...rows.map((r) => r.el)),
      h("p", { class: "pied" }, stopGoal(s)),
      full && h("p", { class: "bande" }, "Complet"));
    wear(el, themeNamed(stop.id));
    return el;
  }

  function pick(id: string): void {
    last = id;
    song = songOf(id);
    for (const r of rows) { r.el.classList.toggle("choisi", r.id === id); r.head.setAttribute("aria-pressed", String(r.id === id)); }
    const s = state[at]!;
    const row = rows.find((r) => r.id === id)!;
    if (playable(id, s)) row.el.append(modes); else modes.remove();
    row.el.scrollIntoView({ block: "nearest" });
    preview.play(songFor(song, app.instrument));
  }

  const steps = state.map(({ stop, open, won, full }, i) => {
    const el = h("button", { type: "button", class: ["etape", stop.by, won ? "gagnee" : open ? "ouverte" : "fermee", i === here && "ici"].filter(Boolean).join(" "),
      aria: { label: `${stop.name}, ${full ? "complet" : won ? "gagnée" : open ? "à conquérir" : "encore fermée"}` },
      onclick: () => { el.blur(); if (i !== at) { app.audio.effect("choix"); visit(i); } } },
      h("i", { class: "borne" }, full ? "★" : ""), h("span", {}, stop.name));
    return el;
  });
  const vehicle = h("img", { class: "vehicule", alt: "", src: publicFile(`voyage/${STOPS[here]!.by}.webp`) });
  const drive = (to: number): void => vehicle.style.setProperty("--ici", String(to));
  drive(from);

  let sheet = h("article", {});
  function visit(i: number): void {
    at = i;
    const s = state[i]!;
    app.menu = { screen: tourScreen, city: s.stop.id };
    const old = sheet;
    sheet = poster(s);
    old.replaceWith(sheet);
    steps.forEach((b, k) => { if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    pick(nextSong(s, rankOf, last));
    void loadScene(app.instrument, s.stop.id, app.hat.id).then(() => { if (at === i) decor = s.stop.id; });
  }

  const back = (): void => { app.audio.effect("retour"); app.show(homeScreen); };
  const el = h("main", { class: "ecran tournee" }, lobby.canvas,
    h("header", { class: "entete" }, h("h1", {}, "La tournée"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: back }, "Retour"))),
    h("p", { class: "aide-touches" }, h("kbd", {}, "←"), h("kbd", {}, "→"), " ville ", h("kbd", {}, "↑"), h("kbd", {}, "↓"), " morceau ", h("kbd", {}, "Entrée"), " jouer"),
    sheet,
    h("nav", { class: "route", aria: { label: "Les villes" } }, ...steps, vehicle),
    status);
  visit(at);

  app.onKey((e, down) => {
    const city = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    const row = { ArrowDown: 1, ArrowUp: -1 }[e.code];
    if (city || row) {
      if (down) {
        app.audio.effect("choix");
        if (city) visit((at + city + STOPS.length) % STOPS.length);
        else pick(rows[(rows.findIndex((r) => r.id === song.id) + row! + rows.length) % rows.length]!.id);
      }
      return true;
    }
    if (e.code === "Escape") {
      if (down && !e.repeat) back();
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat) play(0);
    return true;
  });

  // Une ville gagnée : la tournée part pour la suivante, sous nos yeux.
  let started = false;
  const stop = everyFrame(() => {
    if (!started) { started = true; if (from !== here) { void vehicle.offsetWidth; vehicle.classList.add("roule"); drive(here); } }
    const s = state[at]!;
    lobby.draw({ song: decor, bpm: song.bpm, at: app.instrument === "sax" ? 0.17 : 0.15, size: 0.6, floor: 0.862, mirror: decor === "memphis", act: !s.open ? "attente" : s.won ? "fete" : "joue" });
    status.textContent = launcher.status();
  });
  return { el, destroy: () => { launcher.cancel(); stop(); preview.stop(); lobby.destroy(); } };
}
