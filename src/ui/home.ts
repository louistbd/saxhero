/** Le choix du morceau, comme dans un jeu de rythme : la liste à droite, le canard qui le joue à gauche. */
import { goalOf, ownsHat } from "../core/hats";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { isMine } from "../core/sheetSong";
import { songFor } from "../core/transpose";
import { loadScene } from "../render/scene";
import { FAMOUS } from "../songs/famous";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { everyFrame, h } from "./dom";
import { createScreen } from "./create";
import { firstStepsScreen } from "./firstSteps";
import { freePlayScreen } from "./freePlay";
import { gameScreen } from "./game";
import { learnScreen } from "./learn";
import { createLobby, logo } from "./lobby";
import { allSongs } from "./library";
import { lostMusic, musicScreen } from "./music";
import { hatIcon, instrumentPicker, medal, minutes, voicePicker } from "./parts";
import { createPreview } from "./preview";
import type { Mode } from "./run";
import { sheetsScreen } from "./sheets";
import { settingsScreen } from "./settings";
import { bestOf, rankOf, wayOf } from "./store";
import { themeOf, wear } from "./themes";
import { wardrobeScreen } from "./wardrobe";

let chosen = 0;
interface Filter {
  readonly name: string;
  readonly what: string;
  readonly keep: (song: SongSource) => boolean;
  /** Place dans la liste. Sans elle, du plus facile au plus difficile. */
  readonly rank?: (song: SongSource) => number;
  /** Ce qu'il faut savoir avant de chercher plus loin. */
  readonly note?: string;
}
const own = (names: string): string => `Ses propres airs (${names}…) sont encore protégés. Joue-les toi-même dans « Créer », ou ajoute-les avec « Mes partitions ».`;
const ALL: Filter = { name: "Tous", what: "Tous les morceaux, du plus facile au plus difficile", keep: () => true };
const FILTERS: readonly Filter[] = [
  { name: "Grands classiques", what: "Les plus connus d'abord", keep: (s) => FAMOUS.includes(s.id), rank: (s) => FAMOUS.indexOf(s.id) },
  ALL,
  { name: "Jazz", what: "Le jazz", keep: (s) => s.genre === "jazz" },
  { name: "Parker", what: "Ce que Charlie Parker a enregistré", keep: (s) => s.playedBy?.includes("Charlie Parker") ?? false, note: own("Ornithology, Donna Lee") },
  { name: "Coltrane", what: "Ce que John Coltrane a enregistré", keep: (s) => s.playedBy?.includes("John Coltrane") ?? false, note: own("Giant Steps, Blue Train") },
  { name: "À moi", what: "Tes partitions", keep: isMine },
];
let filtered = FILTERS[0]!;
/** Ce que le joueur a tapé dans « Chercher ». */
let query = "";
/** Sans accents ni apostrophes, pour qu'on trouve « Misbehavin' » et « Tchaïkovski » en tapant au plus simple. */
const plain = (text: string): string => text.normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase();
const wordsOf = (s: SongSource): string => plain([s.title, s.credit, s.mood, s.level, s.style, { 3: "valse", 5: "cinq temps" }[s.beats] ?? "", ...(s.playedBy ?? [])].join(" "));
const matches = (words: string): boolean => plain(query).split(/\s+/).every((word) => words.includes(word));

/** Le morceau sur lequel l'accueil s'ouvrira. */
export function chooseSong(id: string): void {
  const songs = allSongs();
  chosen = Math.max(0, songs.findIndex((s) => s.id === id));
  if (!filtered.keep(songs[chosen]!)) filtered = ALL;
  if (!matches(wordsOf(songs[chosen]!))) query = "";
}

const MODES: readonly { mode: Mode; name: string; what: string }[] = [
  { mode: "jouer", name: "Jouer", what: "À la vraie vitesse, pour le score" },
  { mode: "apprendre", name: "Apprendre", what: "Note par note, le jeu t'attend" },
  { mode: "entrainer", name: "S'entraîner", what: "Au ralenti, en boucle" },
];
const STARS: Record<SongSource["level"], number> = { Facile: 1, Moyen: 2, Difficile: 3 };

const stars = (song: SongSource): HTMLElement =>
  h("span", { class: "etoiles", role: "img", aria: { label: song.level } }, ...[1, 2, 3].map((n) => h("i", { class: n <= STARS[song.level] ? "pleine" : "" }, "★")));

export function homeScreen(app: App): Screen {
  const songs = allSongs();
  const words = songs.map(wordsOf);
  const shown = (i: number): boolean => filtered.keep(songs[i]!) && matches(words[i]!);
  // La partition choisie a pu être retirée, et le filtre rester vide.
  if (chosen >= songs.length) chosen = 0;
  if (!songs.some(filtered.keep)) filtered = ALL;
  /** Les morceaux dans l'ordre du filtre. */
  let order: readonly number[] = songs.map((_, i) => i);
  /** Le morceau choisi, écrit pour l'instrument du joueur. */
  const chosenSong = (): SongSource => songFor(songs[chosen]!, app.instrument);
  const preview = createPreview(app);
  const lobby = createLobby(app);
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  let mode = 0;

  const modeButtons = MODES.map((m, i) => h("button", { class: `mode ${m.mode}`, type: "button", title: m.what, onclick: () => { mode = i; void start(m.mode); } }, m.name));
  const modes = h("div", { class: "modes" }, ...modeButtons);
  const what = h("p", { class: "quoi" });

  const cards = songs.map((song, i) => {
    const best = bestOf(song.id, wayOf(app.settings));
    // La médaille est celle de l'instrument. Le chapeau, lui, se gagne avec n'importe lequel.
    const rank = rankOf(song.id, app.instrument);
    const goal = goalOf(song.id, rankOf(song.id));
    const length = minutes(makeTimeline(compileScore(song), 1).duration);
    const head = h("button", {
      class: "morceau-tete", type: "button", aria: { label: `${song.title}, ${song.level.toLocaleLowerCase("fr")}`, pressed: "false" },
      onclick: () => { if (i !== chosen) { select(i); app.audio.effect("choix"); } head.blur(); },
    }, h("b", {}, song.title), hatIcon(song.id, ownsHat(song.id, rankOf(song.id))), stars(song), rank !== undefined ? medal(rank) : h("span", { class: "medaille vide", aria: { hidden: "true" } }));
    const el = h("article", { class: "morceau" }, head,
      h("p", { class: "morceau-texte" }, `${song.mood}. ${length}.`, h("span", { class: "record" }, best ? ` Record : ${best.points.toLocaleString("fr-FR")}.` : " Pas encore de record."),
        goal && h("span", { class: "but" }, ` Rang ${goal.rank} pour ${goal.text}.`)));
    wear(el, themeOf(song));
    return { el, head };
  });

  // Un filtre sans morceau n'est pas montré.
  const filters = FILTERS.map((f) => ({ f, count: songs.filter(f.keep).length })).filter(({ count }) => count > 0).map(({ f, count }) => ({
    f, el: h("button", { type: "button", class: "lien", title: f.what, onclick: (e) => { app.audio.effect("choix"); filter(f); (e.currentTarget as HTMLElement).blur(); } }, f.name, h("span", { class: "nombre" }, ` (${count})`)),
  }));
  const search = h("input", {
    type: "search", class: "cherche", placeholder: "Chercher", title: "Un titre, un auteur, un musicien ou un style", aria: { label: "Chercher un titre, un auteur ou un style" }, value: query,
    // On cherche dans tout le jeu, pas seulement dans le filtre du moment.
    oninput: () => { query = search.value; if (query && filtered !== ALL) filter(ALL); refresh(true); },
    onkeydown: (e) => {
      const by = ({ ArrowDown: 1, ArrowUp: -1 } as const)[e.code as "ArrowDown" | "ArrowUp"];
      if (by) { e.preventDefault(); app.audio.effect("choix"); step(by); }
      if (e.code === "Escape") { search.value = query = ""; refresh(); }
      if (e.code === "Escape" || (e.code === "Enter" && shown(chosen))) search.blur();
      if (e.code === "Enter" && shown(chosen)) void start(MODES[mode]!.mode);
    },
  });
  const nothing = h("p", { class: "rien", aria: { live: "polite" } });
  const list = h("section", { class: "morceaux", aria: { label: "Morceaux" } }, nothing, ...cards.map((c) => c.el));
  const voice = voicePicker(app);
  const instrument = instrumentPicker(app, (id) => {
    app.audio.effect("valider");
    app.update({ instrument: id });
    app.show(app.welcomed ? homeScreen : firstStepsScreen);
  });

  const go = (to: (a: App) => Screen) => (): void => { app.audio.effect("valider"); app.show(to); };
  const el = h("main", { class: "ecran accueil" }, lobby.canvas,
    h("header", { class: "entete" }, logo(),
      h("nav", {},
        h("button", { type: "button", class: "lien", onclick: go(musicScreen) }, "Ta musique"),
        h("button", { type: "button", class: "lien", onclick: go(createScreen) }, "Créer"),
        h("button", { type: "button", class: "lien", onclick: go(sheetsScreen) }, "Mes partitions"),
        h("button", { type: "button", class: "lien", onclick: go(wardrobeScreen) }, "Vestiaire"),
        h("button", { type: "button", class: "lien", onclick: go(freePlayScreen) }, "Jeu libre"),
        h("button", { type: "button", class: "lien", onclick: go(chartScreen) }, "Tablature"),
        h("button", { type: "button", class: "lien", onclick: go(settingsScreen) }, "Réglages"))),
    filters.length > 1 && h("div", { class: "filtres", role: "group", aria: { label: "Choix des morceaux" } }, ...filters.map(({ el: b }) => b), search),
    list,
    h("section", { class: "choix" }, instrument.el, voice.el),
    h("p", { class: "aide-touches" }, h("kbd", {}, "V"), " instrument ", h("kbd", {}, "X"), h("kbd", {}, "C"), " son ", h("kbd", {}, "↑"), h("kbd", {}, "↓"), " morceau ", h("kbd", {}, "←"), h("kbd", {}, "→"), " mode ", h("kbd", {}, "Entrée"), " jouer"),
    status);

  function filter(f: Filter): void {
    filtered = f;
    const rank = (i: number): number => (f.keep(songs[i]!) ? f.rank?.(songs[i]!) ?? 0 : songs.length);
    order = songs.map((_, i) => i).sort((a, b) => rank(a) - rank(b));
    list.append(...order.map((i) => cards[i]!.el));
    filters.forEach(({ f: other, el: b }) => b.setAttribute("aria-current", String(other === f)));
    refresh();
  }
  /** Montre les morceaux du filtre et de la recherche. En tapant, on se place sur le titre le plus proche. */
  function refresh(typed = false): void {
    const kept = order.filter(shown);
    cards.forEach((c, i) => { c.el.hidden = !kept.includes(i); });
    nothing.textContent = kept.length === 0 ? "Aucun morceau ne correspond. Les airs d'après 1930 sont presque tous protégés : joue-les toi-même dans « Créer », ou ajoute-les avec « Mes partitions »." : query ? "" : filtered.note ?? "";
    if (kept.length === 0) return;
    const wanted = plain(query).trim();
    const best = typed && wanted ? (kept.find((i) => plain(songs[i]!.title).startsWith(wanted)) ?? kept.find((i) => plain(songs[i]!.title).includes(wanted)) ?? kept[0]!) : chosen;
    if (!shown(best)) select(kept[0]!); else if (best !== chosen) select(best); else center(false);
  }
  /** Le morceau suivant ou précédent dans la liste affichée. */
  function step(by: 1 | -1): void {
    const kept = order.filter(shown);
    if (kept.length > 0) select(kept[(kept.indexOf(chosen) + by + kept.length) % kept.length]!);
  }
  function select(i: number): void {
    chosen = i;
    const song = songs[chosen]!;
    cards.forEach((c, k) => { c.head.setAttribute("aria-pressed", String(k === chosen)); c.el.classList.toggle("choisi", k === chosen); });
    const card = cards[chosen]!;
    card.el.append(modes, what);
    center(!app.calm);
    wear(el, themeOf(song));
    void loadScene(app.instrument, song.id, app.hat.id);
    if (!app.calm) card.el.animate([{ transform: "scale(.94)" }, { transform: "scale(1.025)", offset: 0.45 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    preview.play(chosenSong());
  }
  /** La liste défile sous le morceau choisi, qui reste au milieu tant qu'il y en a au-dessus et en dessous. */
  function center(smooth: boolean): void {
    const card = cards[chosen]!.el;
    list.scrollTo({ top: card.offsetTop + card.offsetHeight / 2 - list.clientHeight / 2, behavior: smooth ? "smooth" : "auto" });
  }
  function pick(i: number): void {
    mode = (i + MODES.length) % MODES.length;
    modeButtons.forEach((b, k) => b.classList.toggle("choisi", k === mode));
    what.textContent = `${MODES[mode]!.what}.`;
  }

  // Le dernier clic l'emporte, et quitter l'accueil pendant le chargement annule le départ.
  let request = 0;
  let loading = false;
  async function start(to: Mode): Promise<void> {
    const mine = ++request;
    loading = true;
    await app.audio.unlock();
    app.audio.effect("valider");
    const song = chosenSong();
    const [ready, music] = await Promise.all([app.soundFailed ? app.loadSounds() : app.loading, app.openMusic(song), loadScene(app.instrument, song.id, app.hat.id)]);
    if (mine === request) loading = false;
    if (!ready || mine !== request) return;
    const play = (a: App): Screen => (to === "apprendre" ? learnScreen(a, song) : gameScreen(a, song, to));
    app.show(music ? play : lostMusic(song.recording!, play));
  }

  app.onKey((e, down) => {
    const song = ({ ArrowDown: 1, ArrowUp: -1 } as const)[e.code as "ArrowDown" | "ArrowUp"];
    const side = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (song || side) {
      if (down) {
        app.audio.effect("choix");
        if (song) step(song);
        else pick(mode + side!);
      }
      return true;
    }
    if (e.code === "KeyX" || e.code === "KeyC") {
      if (down && !e.repeat) voice.turn(e.code === "KeyC" ? 1 : -1);
      return true;
    }
    if (e.code === "KeyV") {
      if (down && !e.repeat) instrument.turn();
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat && shown(chosen)) void start(MODES[mode]!.mode);
    return true;
  });
  filter(filtered);
  select(chosen);
  pick(0);

  // Au retour d'une partie, la liste s'ouvre directement sur le morceau qu'on vient de jouer.
  let placed = false;
  const stop = everyFrame(() => {
    if (!placed) { placed = true; center(false); }
    const song = songs[chosen]!;
    lobby.draw({ song: song.id, bpm: song.bpm, at: app.instrument === "sax" ? 0.21 : 0.185, size: 0.63 });
    status.textContent = app.soundFailed ? "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer."
      : loading && app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : loading && song.recording ? "J'ouvre ta musique…" : "";
  });
  return { el, destroy: () => { request++; stop(); preview.stop(); lobby.destroy(); } };
}
