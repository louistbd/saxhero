/** Où travailler une note : une phrase d'un vrai morceau où les doigts y reviennent souvent. */
import { effortOf } from "./effort";
import { compileScore, type SongSource } from "./notation";
import { PHRASE, type Passage } from "./stumbles";

export interface Drill extends Passage {
  readonly song: SongSource;
  /** Combien de fois on y arrive sur la note en venant d'une autre : la répéter sur place n'apprend pas à la trouver. */
  readonly times: number;
}

/** Y revenir encore plus n'apporte rien : mieux vaut alors un morceau plus calme. */
const ENOUGH = 4;

/** Les passages de chaque note écrite, le meilleur d'abord, un seul par morceau. */
export function drillsIn(songs: readonly SongSource[]): ReadonlyMap<number, readonly Drill[]> {
  const all = new Map<number, Drill[]>();
  for (const song of songs) {
    const { notes } = compileScore(song);
    const best = new Map<number, Drill>();
    for (const s of song.sections) {
      for (let first = s.from; first <= s.to; first += PHRASE) {
        const inside = notes.filter((n) => n.measure + 1 >= first && n.measure + 1 <= Math.min(s.to, first + PHRASE - 1));
        const times = new Map<number, number>();
        inside.forEach(({ midi }, i) => { if (midi !== inside[i - 1]?.midi) times.set(midi, (times.get(midi) ?? 0) + 1); });
        for (const [midi, count] of times) {
          if (count > (best.get(midi)?.times ?? 0)) best.set(midi, { song, from: inside[0]!.measure + 1, to: inside.at(-1)!.measure + 1, times: count });
        }
      }
    }
    for (const [midi, drill] of best) (all.get(midi) ?? all.set(midi, []).get(midi)!).push(drill);
  }
  /** Un morceau difficile ne passe devant que s'il apporte nettement plus. */
  const worth = ({ times, song }: Drill): number => Math.min(times, ENOUGH) - (song.level === "Difficile" ? 1 : 0);
  for (const drills of all.values()) drills.sort((a, b) => worth(b) - worth(a) || effortOf(a.song) - effortOf(b.song));
  return all;
}
