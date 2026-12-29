/** Où ça a coincé : ce que le bilan montre du morceau, mesure par mesure, et le passage à reprendre. */
import type { Score, Section } from "./notation";

export interface BarResult {
  /** Notes qui commencent dans cette mesure. */
  readonly notes: number;
  readonly missed: number;
}
/** Première et dernière mesure, à partir de 1, incluses. */
export interface Passage {
  readonly from: number;
  readonly to: number;
}

/** Une case par mesure. `missed` : les indices des notes ratées. */
export function barResults(score: Score, missed: ReadonlySet<number>): BarResult[] {
  const bars = score.measures.map(() => ({ notes: 0, missed: 0 }));
  for (const n of score.notes) {
    bars[n.measure]!.notes++;
    if (missed.has(n.index)) bars[n.measure]!.missed++;
  }
  return bars;
}

/** Une phrase fait le plus souvent quatre mesures : assez court pour tourner en boucle. */
export const PHRASE = 4;

/** Les quatre mesures qui ont coûté le plus de notes. Une faute isolée n'est pas un passage difficile. */
export function hardestPassage(bars: readonly BarResult[], sections: readonly Section[]): (Passage & { readonly missed: number }) | undefined {
  const lost = (from: number): number => bars.slice(from, from + PHRASE).reduce((sum, b) => sum + b.missed, 0);
  /** Les phrases se comptent depuis le début de leur partie. */
  const opens = (i: number): boolean => sections.some((s) => i + 1 >= s.from && i + 1 <= s.to && (i + 1 - s.from) % PHRASE === 0);
  let first = 0;
  const worth = (i: number): number => lost(i) + (opens(i) ? 0.5 : 0);
  for (let i = 1; i <= bars.length - PHRASE; i++) if (worth(i) > worth(first)) first = i;
  const missed = lost(first);
  if (missed < 2) return undefined;
  let last = Math.min(bars.length, first + PHRASE) - 1;
  while (bars[first]!.notes === 0) first++;
  while (bars[last]!.notes === 0) last--;
  return { from: first + 1, to: last + 1, missed };
}
