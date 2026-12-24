/** Retouches d'un air écrit. Chacune rend une nouvelle liste, ou la même si la place manque ; les autres notes ne bougent pas. */
import { TICKS } from "./notation";
import { HIGHEST_WRITTEN, LOWEST_WRITTEN } from "./pitch";
import type { TuneNote } from "./transcribe";

type Tune = readonly TuneNote[];
const EIGHTH = TICKS / 2;
/** Une note ne devient jamais plus courte que ça. */
const SHORTEST = TICKS / 4;

const end = (n: TuneNote): number => n.tick + n.ticks;
const upTo = (n: TuneNote, tick: number): TuneNote => ({ ...n, ticks: tick - n.tick });
/** La croche suivante, ou celle d'avant. */
const step = (tick: number, by: 1 | -1): number => (by > 0 ? Math.floor(tick / EIGHTH) + 1 : Math.ceil(tick / EIGHTH) - 1) * EIGHTH;
/** Change quelques notes d'un coup, si toutes gardent une durée. */
function change(notes: Tune, changed: ReadonlyMap<number, TuneNote>): Tune {
  if ([...changed.values()].some((n) => n.ticks < SHORTEST)) return notes;
  return notes.map((n, i) => changed.get(i) ?? n);
}

export const repitch = (notes: Tune, i: number, midi: number): Tune =>
  change(notes, new Map([[i, { ...notes[i]!, midi: Math.min(HIGHEST_WRITTEN, Math.max(LOWEST_WRITTEN, midi)) }]]));

/** La note d'avant prend la place, si elles se touchaient. */
export function erase(notes: Tune, i: number): Tune {
  const [gone, before] = [notes[i]!, notes[i - 1]];
  return notes.flatMap((n, k) => (k === i ? [] : k === i - 1 && before && end(before) === gone.tick ? [upTo(n, end(gone))] : [n]));
}

/** Plus longue ou plus courte d'une croche. Plus longue, elle retarde la suivante si elles se touchent. */
export function resize(notes: Tune, i: number, by: 1 | -1): Tune {
  const [note, next] = [notes[i]!, notes[i + 1]];
  const stop = step(end(note), by);
  return change(notes, new Map([
    [i, upTo(note, stop)],
    ...(next && stop > next.tick ? [[i + 1, { ...next, tick: stop, ticks: end(next) - stop }] as const] : []),
  ]));
}

/** Plus tôt ou plus tard d'une croche. Les voisines qui la touchent s'allongent ou se raccourcissent. */
export function nudge(notes: Tune, i: number, by: 1 | -1): Tune {
  const [note, before, next] = [notes[i]!, notes[i - 1], notes[i + 1]];
  const tick = step(note.tick, by);
  // Collée à la suivante, elle le reste. Sinon elle garde sa durée, sans dépasser.
  const stop = next && end(note) === next.tick ? next.tick : Math.min(tick + note.ticks, next?.tick ?? Infinity);
  const follows = before && (end(before) === note.tick || end(before) > tick);
  return change(notes, new Map([
    [i, { ...note, tick, ticks: stop - tick }],
    ...(follows ? [[i - 1, upTo(before, tick)] as const] : []),
  ]));
}

/** Met ce qu'on vient de rejouer, entre deux barres, à la place de ce qui y était. */
export function punchIn(notes: Tune, fresh: Tune, from: number, to: number): Tune {
  const start = Math.min(from, fresh[0]?.tick ?? from);
  const kept = notes.filter((n) => n.tick < start).map((n) => (end(n) > start ? upTo(n, start) : n));
  const after = notes.filter((n) => n.tick >= to);
  const stop = after[0]?.tick ?? Infinity;
  return [...kept, ...fresh.filter((n) => n.tick < stop).map((n) => (end(n) > stop ? upTo(n, stop) : n)), ...after];
}
