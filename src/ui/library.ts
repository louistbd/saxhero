/** Les morceaux du jeu, puis les partitions ajoutées par le joueur. Elles restent dans ce navigateur. */
import { arrange } from "../audio/band";
import { chordsOf } from "../core/chorus";
import { effortOf } from "../core/effort";
import { compileScore, type Level, type SongSource } from "../core/notation";
import { isMine, isStyle } from "../core/sheetSong";
import { readTune, type Tune } from "../core/tune";
import { SONGS } from "../songs";
import { tidyMusic } from "./musicFiles";

const KEY = "saxhero.partitions";

const LEVELS: readonly Level[] = ["Facile", "Moyen", "Difficile"];
/** Ce que les écrans affichent et mesurent d'un morceau est bien là. */
function whole({ id, title, credit, mood, melody, chords, level, style, bpm, swing, preview, sections }: Partial<SongSource>): boolean {
  const number = (...values: unknown[]): boolean => values.every((v) => Number.isFinite(v) && (v as number) > 0);
  return [id, title, credit, mood, melody, chords].every((x) => typeof x === "string") && LEVELS.includes(level!) && isStyle(style)
    && number(bpm, swing, preview?.from) && Array.isArray(sections) && sections.every((s) => typeof s.name === "string" && number(s.from, s.to));
}
/** Une partition abîmée ne doit pas empêcher l'accueil de s'ouvrir. */
function playable(song: unknown): song is SongSource {
  try {
    if (!whole(song as SongSource) || !isMine(song as SongSource)) return false;
    const score = compileScore(song as SongSource);
    // Sur la musique du joueur, il n'y a pas d'orchestre à écrire : ses accords, s'il y en a, doivent se lire.
    return score.notes.length > 0 && ((song as SongSource).recording !== undefined ? chordsOf(song as SongSource) : arrange(score)).length > 0;
  } catch {
    return false;
  }
}
export function mySongs(): readonly SongSource[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter(playable) : [];
  } catch {
    return [];
  }
}

let ranked: readonly SongSource[] | undefined;
/** Du plus facile au plus difficile, puis les partitions du joueur, dans l'ordre où il les a ajoutées. */
export function allSongs(): readonly SongSource[] {
  ranked ??= SONGS.map((song) => ({ song, rank: LEVELS.indexOf(song.level) * 1000 + effortOf(song) })).sort((a, b) => a.rank - b.rank).map(({ song }) => song);
  return [...ranked, ...mySongs()];
}

function keep(list: readonly SongSource[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
/** Renvoie faux si le navigateur n'a plus de place. */
export const addSong = (song: SongSource): boolean => keep([...mySongs().filter((s) => s.id !== song.id), song]);
export function removeSong(id: string): boolean {
  const done = keep(mySongs().filter((s) => s.id !== id));
  void tidyMusics();
  return done;
}
/** Oublie les musiques dont plus aucun morceau ne se sert, ni le brouillon. */
export const tidyMusics = (): Promise<void> => tidyMusic(new Set([...mySongs(), draft()].flatMap((s) => s?.recording?.id ?? [])));

const DRAFT_KEY = "saxhero.brouillon";
/** L'air qu'on est en train de créer : il survit à une page fermée trop vite. */
export function draft(): Tune | undefined {
  try {
    return readTune(JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null"));
  } catch {
    return undefined;
  }
}
export function keepDraft(tune: Tune | undefined): void {
  try {
    if (tune) localStorage.setItem(DRAFT_KEY, JSON.stringify(tune)); else localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Plus de place : le brouillon ne vaut que pour cette visite.
  }
}
