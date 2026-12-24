/** Les morceaux du jeu, puis les partitions ajoutées par le joueur. Elles restent dans ce navigateur. */
import { arrange } from "../audio/band";
import { compileScore, type SongSource } from "../core/notation";
import { isMine } from "../core/sheetSong";
import { SONGS } from "../songs";

const KEY = "saxhero.partitions";

/** Une partition abîmée ne doit pas empêcher l'accueil de s'ouvrir. */
function playable(song: unknown): song is SongSource {
  try {
    return isMine(song as SongSource) && arrange(compileScore(song as SongSource)).length > 0;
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
export const allSongs = (): readonly SongSource[] => [...SONGS, ...mySongs()];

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
export const removeSong = (id: string): boolean => keep(mySongs().filter((s) => s.id !== id));
