/** Le choix du morceau, comme dans un jeu de rythme : la liste à droite, le canard qui le joue à gauche. */
import { knowsChords } from "../core/chorus";
import { BANDS, canCover, cover, recordKey } from "../core/cover";
import { hasSecondVoice } from "../core/duo";
import { canHush, hushed } from "../core/hush";
import { factsOf } from "../core/effort";
import { goalOf, ownsHat } from "../core/hats";
import type { SongSource } from "../core/notation";
import { isMine, type Style } from "../core/sheetSong";
import { loadScene } from "../render/scene";
import { FAMOUS } from "../songs/famous";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { everyFrame, h } from "./dom";
import { createScreen } from "./create";
import { firstStepsScreen } from "./firstSteps";
import { freePlayScreen } from "./freePlay";
import { createLauncher } from "./launch";
import { createLobby, logo } from "./lobby";
import { allSongs } from "./library";
import { musicScreen } from "./music";
import { microScreen, realName, takeReal } from "./micro";
import { PARTNER } from "./partner";
import { handsPicker, hatIcon, instrumentPicker, medal, minutes, modeButtons, MODES, stars, toggle, voicePicker } from "./parts";
import { createPreview } from "./preview";
import { printScreen } from "./printSheet";
import { write } from "./still";
import { sheetsScreen, STYLES } from "./sheets";
import { settingsScreen } from "./settings";
import { bestOf, rankOf } from "./store";
import { themeOf, wear } from "./themes";
import { tourScreen } from "./tour";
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
/** Improviser demande des accords : sur une musique du joueur, l'oreille du jeu ne les a pas toujours trouvés. */
const offered = (song: SongSource): typeof MODES => (knowsChords(song) ? MODES : MODES.filter(({ mode }) => mode !== "improviser"));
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

export function homeScreen(app: App): Screen {
  app.menu = { screen: homeScreen };
  const songs = allSongs();
  const words = songs.map(wordsOf);
  const shown = (i: number): boolean => filtered.keep(songs[i]!) && matches(words[i]!);
  // La partition choisie a pu être retirée, et le filtre rester vide.
  if (chosen >= songs.length) chosen = 0;
  if (!songs.some(filtered.keep)) filtered = ALL;
  /** Les morceaux dans l'ordre du filtre. */
  let order: readonly number[] = songs.map((_, i) => i);
  const inDuo = (song: SongSource): boolean => app.settings.duo && hasSecondVoice(song);
  /** Les mêmes, chacun avec l'orchestre que le joueur lui a choisi ; sur sa propre musique, avec ou sans la voix. */
  const played = songs.map((song) => hushed(cover(song, app.settings.bands[song.id]), app.settings.hushed.includes(song.id)));
  /** Le morceau choisi, écrit pour l'instrument du joueur, qui y tient la deuxième voix s'il joue en duo. */
  const chosenSong = (): SongSource => (inDuo(songs[chosen]!) ? app.duet(played[chosen]!) : app.fit(played[chosen]!));
  const preview = createPreview(app);
  const lobby = createLobby(app);
  const launcher = createLauncher(app);
  const status = h("p", { class: "etat", aria: { live: "polite" } });
  let mode = 0;

  const start = (): void => void launcher.start(played[chosen]!, MODES[mode]!.mode, inDuo(songs[chosen]!));
  const buttons = modeButtons((i) => { mode = i; start(); });
  const modes = h("div", { class: "modes" }, ...buttons);
  const what = h("p", {});
  const { the: partner } = PARTNER[app.instrument];
  const duo = toggle("En duo", app.settings.duo, (on) => {
    app.audio.effect("valider");
    app.update({ duo: on });
    songs.forEach((_, i) => showFacts(i));
    pick(mode);
    preview.play(chosenSong());
  });
  /** L'orchestre du morceau d'abord, puis les autres. */
  const bandsFor = ({ style }: SongSource): readonly Style[] => [style, ...BANDS.filter((band) => band !== style)];
  const band = h("select", { title: "L'orchestre : même air, autre ambiance", aria: { label: "Orchestre" }, onchange: () => { chooseBand(band.value as Style); band.blur(); } });
  function chooseBand(style: Style): void {
    const song = songs[chosen]!;
    const { [song.id]: _, ...others } = app.settings.bands;
    app.audio.effect("valider");
    app.update({ bands: style === song.style ? others : { ...others, [song.id]: style } });
    played[chosen] = cover(song, style);
    band.value = style;
    showFacts(chosen);
    preview.play(chosenSong());
  }
  const quiet = toggle("Baisser la voix", false, (on) => {
    const { id } = songs[chosen]!;
    app.audio.effect("valider");
    app.update({ hushed: [...app.settings.hushed.filter((other) => other !== id), ...(on ? [id] : [])] });
    played[chosen] = hushed(songs[chosen]!, on);
    preview.play(chosenSong());
  });
  quiet.title = "Comme au karaoké : la voix, ou l'instrument qui joue l'air, passe derrière toi.";
  /** Ce que fait la touche O : l'orchestre d'un morceau du jeu, la voix d'une musique à soi. */
  const whatO = h("span", {});
  /** Qui fait quoi en duo. Sur la musique du joueur, c'est elle qui a l'air. */
  const roles = ({ recording }: SongSource): string => `${recording ? "Ta musique garde" : `${partner} joue`} l'air, et toi la deuxième voix.`;
  const foot = h("div", { class: "quoi" }, what, band, quiet, duo, h("button", { type: "button", class: "lien", onclick: () => { app.audio.effect("valider"); app.show(printScreen(played[chosen]!, inDuo(songs[chosen]!))); } }, "Imprimer la partition"));

  const cards = songs.map((song, i) => {
    // La médaille est celle de l'instrument. Le chapeau, lui, se gagne avec n'importe lequel.
    const rank = rankOf(song.id, app.instrument);
    const goal = goalOf(song.id, rankOf(song.id));
    const level = h("span", {});
    const head = h("button", {
      class: "morceau-tete", type: "button", aria: { pressed: "false" },
      onclick: () => { if (i !== chosen) { select(i); app.audio.effect("choix"); } head.blur(); },
    }, h("b", {}, song.title), hatIcon(song.id, ownsHat(song.id, rankOf(song.id))), level, rank !== undefined ? medal(rank) : h("span", { class: "medaille vide", aria: { hidden: "true" } }));
    const length = h("span", {});
    const record = h("span", { class: "record" });
    const el = h("article", { class: "morceau" }, head,
      h("p", { class: "morceau-texte" }, `${song.mood}. `, length, record, goal && h("span", { class: "but" }, ` Rang ${goal.rank} pour ${goal.text}.`)));
    wear(el, themeOf(song));
    return { el, head, level, length, record };
  });
  /** Les étoiles et la durée changent avec l'orchestre. Chaque orchestre a ses records, et la deuxième voix aussi. */
  function showFacts(i: number): void {
    const { head, level, length, record } = cards[i]!;
    head.ariaLabel = `${songs[i]!.title}, ${played[i]!.level.toLocaleLowerCase("fr")}`;
    level.replaceChildren(stars(played[i]!));
    const best = bestOf(recordKey(played[i]!, inDuo(songs[i]!)), app.way);
    length.textContent = `${minutes(factsOf(played[i]!).seconds)}.`;
    record.textContent = best ? ` Record : ${best.points.toLocaleString("fr-FR")}.` : " Pas encore de record.";
  }
  songs.forEach((_, i) => showFacts(i));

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
      if (e.code === "Enter" && shown(chosen)) start();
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

  /** Au clavier, on choisit le son de l'instrument. Avec le sien, c'est lui qu'on entend. */
  const hands = handsPicker(app, (real) => {
    app.audio.effect("valider");
    if (real) return void takeReal(app, el);
    app.playKeys();
    app.show(homeScreen);
  });

  const go = (to: (a: App) => Screen) => (): void => { app.audio.effect("valider"); app.show(to); };
  const el = h("main", { class: "ecran accueil" }, lobby.canvas,
    h("header", { class: "entete" }, logo(),
      h("nav", {},
        h("button", { type: "button", class: "lien phare", onclick: go(tourScreen) }, "La tournée"),
        h("button", { type: "button", class: "lien", onclick: go(musicScreen) }, "Ta musique"),
        h("button", { type: "button", class: "lien", onclick: go(createScreen) }, "Créer"),
        h("button", { type: "button", class: "lien", onclick: go(sheetsScreen) }, "Mes partitions"),
        h("button", { type: "button", class: "lien", onclick: go(wardrobeScreen) }, "Vestiaire"),
        h("button", { type: "button", class: "lien", onclick: go(freePlayScreen) }, "Jeu libre"),
        h("button", { type: "button", class: "lien", onclick: go(chartScreen) }, "Tablature"),
        h("button", { type: "button", class: "lien", onclick: go(settingsScreen) }, "Réglages"))),
    filters.length > 1 && h("div", { class: "filtres", role: "group", aria: { label: "Choix des morceaux" } }, ...filters.map(({ el: b }) => b), search),
    list,
    h("section", { class: "choix" }, instrument.el, hands,
      app.real ? h("div", { class: "vrai-instrument" }, h("b", {}, realName(app.real.id)), h("button", { type: "button", class: "lien", onclick: go(microScreen) }, "Régler")) : voice.el),
    h("p", { class: "aide-touches" }, h("kbd", {}, "V"), " instrument ", ...(app.real ? [] : [h("kbd", {}, "X"), h("kbd", {}, "C"), " son "]), h("kbd", {}, "O"), whatO, h("kbd", {}, "D"), " duo ", h("kbd", {}, "↑"), h("kbd", {}, "↓"), " morceau ", h("kbd", {}, "←"), h("kbd", {}, "→"), " mode ", h("kbd", {}, "Entrée"), " jouer"),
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
    card.el.append(modes, foot);
    buttons.forEach((b, k) => { b.hidden = !offered(song).includes(MODES[k]!); });
    duo.hidden = !hasSecondVoice(song);
    duo.title = roles(song);
    band.hidden = !canCover(song);
    if (!band.hidden) {
      band.replaceChildren(...bandsFor(song).map((style) => h("option", { value: style }, STYLES.find(([key]) => key === style)![1])));
      band.value = played[chosen]!.style;
    }
    quiet.querySelector("input")!.checked = played[chosen]!.hush === true;
    whatO.textContent = canHush(song) ? " voix " : " orchestre ";
    pick(buttons[mode]!.hidden ? 0 : mode);
    center(!app.calm);
    wear(el, themeOf(song));
    void loadScene(app, song.id, app.hat.id);
    if (!app.calm) card.el.animate([{ transform: "scale(.94)" }, { transform: "scale(1.025)", offset: 0.45 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    preview.play(chosenSong());
  }
  /** La liste défile sous le morceau choisi, qui reste au milieu tant qu'il y en a au-dessus et en dessous. */
  function center(smooth: boolean): void {
    const card = cards[chosen]!.el;
    list.scrollTo({ top: card.offsetTop + card.offsetHeight / 2 - list.clientHeight / 2, behavior: smooth ? "smooth" : "auto" });
  }
  function pick(i: number): void {
    const { length } = offered(songs[chosen]!);
    mode = (i + length) % length;
    buttons.forEach((b, k) => b.classList.toggle("choisi", k === mode));
    // En duo, c'est la voix du disque qui joue l'air : elle reste.
    quiet.hidden = !canHush(songs[chosen]!) || inDuo(songs[chosen]!);
    what.textContent = inDuo(songs[chosen]!) && MODES[mode]!.mode !== "improviser" ? roles(songs[chosen]!) : `${MODES[mode]!.what}.`;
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
      if (down && !e.repeat && !app.real) voice.turn(e.code === "KeyC" ? 1 : -1);
      return true;
    }
    if (e.code === "KeyV") {
      if (down && !e.repeat) instrument.turn();
      return true;
    }
    if (e.code === "KeyO") {
      if (down && !e.repeat && !band.hidden) chooseBand(band.options[(band.selectedIndex + 1) % band.options.length]!.value as Style);
      if (down && !e.repeat && !quiet.hidden) quiet.querySelector("input")!.click();
      return true;
    }
    if (e.code === "KeyD") {
      if (down && !e.repeat && !duo.hidden) duo.querySelector("input")!.click();
      return true;
    }
    // Un bouton choisi au clavier garde sa propre touche Entrée.
    if (e.code !== "Enter" || document.activeElement instanceof HTMLButtonElement) return false;
    if (down && !e.repeat && shown(chosen)) start();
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
    lobby.draw({ song: song.id, bpm: played[chosen]!.bpm, at: app.instrument === "sax" ? 0.21 : 0.185, size: 0.63 });
    write(status, launcher.status());
  });
  return { el, destroy: () => { launcher.cancel(); stop(); preview.stop(); lobby.destroy(); } };
}
