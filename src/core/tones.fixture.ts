/** Pour les essais : ce que l'oreille relève d'un accompagnement tout simple, dont on connaît les accords. */
import { SLOW, TONES } from "./ear";
import { parseChords } from "./notation";

/** `at` : la seconde où l'accord commence. Avant le premier, rien ne sonne. */
export function tonesOf(chords: readonly { readonly at: number; readonly symbol: string }[], seconds: number): Float32Array {
  const frames = Math.floor(seconds * SLOW);
  const out = new Float32Array(frames * TONES);
  for (let t = 0; t < frames; t++) {
    const now = chords.findLast((c) => c.at <= (t + 0.5) / SLOW);
    if (!now) continue;
    const { root, intervals } = parseChords(now.symbol);
    const put = (register: number, interval: number, level: number): void => { out[t * TONES + register * 12 + ((root + interval) % 12)] = level; };
    out.fill(0.03, t * TONES, (t + 1) * TONES);
    put(0, 0, 1);
    put(1, 0, 0.5);
    for (const i of intervals) { put(2, i, 0.8); put(3, i, 0.4); }
    if (intervals.includes(7)) put(1, 7, 0.4);
  }
  return out;
}
