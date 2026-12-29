/** Un riff : une petite phrase que le joueur vient d'inventer, et que l'orchestre reprend en boucle pendant qu'il joue par-dessus. */
import { swingTick, TICKS } from "./notation";
import type { TakeSound } from "./take";
import { Recorder, settle, type Tempo } from "./transcribe";

interface RiffNote {
  readonly midi: number;
  /** Secondes depuis le début du tour. */
  readonly at: number;
  readonly long: number;
  /** Liée à la note d'avant. */
  readonly legato: boolean;
}
export interface Riff {
  /** Ce que dure un tour, en mesures, puis en secondes. */
  readonly bars: number;
  readonly period: number;
  /** L'instant de sa première note, depuis le premier temps de l'orchestre. */
  readonly start: number;
  readonly notes: readonly RiffNote[];
}

/** Les tours possibles, en mesures : l'orchestre compte toujours ainsi. */
const SIZES = [1, 2, 4];
const LONGEST = SIZES.at(-1)!;
/** Un doigt levé un peu tard ne fait pas une mesure de plus, en temps. */
const LATE = 0.5;
/** Le temps d'aller appuyer, en secondes ; au moins une demi-mesure. Au-delà, le silence qu'on laisse fait partie du riff. */
const REACH = 1;
const TINY = 1e-6;

/**
 * La dernière phrase jouée, remise en place sur les temps de l'orchestre : une mesure de silence la sépare de la précédente.
 * `now` : quand le joueur demande qu'elle tourne. `since` : ce qui a commencé avant ne compte pas.
 */
export function riffOf(sounds: readonly TakeSound[], now: number, { bpm, swing, beats }: Tempo & { readonly beats: number }, since = -Infinity): Riff | undefined {
  const beat = 60 / bpm;
  const bar = beats * beat;
  const recorder = new Recorder();
  for (const s of sounds) recorder.input(s.at, s.breath, s.pitch);
  const played = recorder.notes(now).filter((n) => n.start >= since);
  let first = played.length - 1;
  while (first > 0 && played[first]!.start - played[first - 1]!.end < bar && played.at(-1)!.end - played[first - 1]!.start < LONGEST * bar + LATE * beat) first--;
  const placed = settle(played.slice(Math.max(0, first)), { bpm, swing });
  const last = placed.at(-1);
  const phrase = placed.filter((n) => last!.tick - n.tick < LONGEST * beats * TICKS);
  if (!last || !phrase.length) return undefined;

  const seconds = (tick: number): number => (swingTick(tick, swing) / TICKS) * beat;
  const start = seconds(phrase[0]!.tick);
  const notes = phrase.map((n, i): RiffNote => {
    const next = phrase[i + 1];
    const room = next ? seconds(next.tick) - seconds(n.tick) : Infinity;
    return { midi: n.midi, at: seconds(n.tick) - start, long: next?.legato ? room : Math.min(room, n.end - n.start), legato: n.legato && i > 0 };
  });
  const end = notes.at(-1)!;
  const waited = now - start;
  const reach = Math.max(REACH, bar / 2);
  const bars = SIZES.find((size) => size * bar > end.at + TINY && size * bar >= end.at + end.long - LATE * beat
    && (waited > LONGEST * bar + reach || size * bar >= waited - reach)) ?? LONGEST;
  const period = bars * bar;
  return { bars, period, start, notes: [...notes.slice(0, -1), { ...end, long: Math.min(end.long, period - end.at) }] };
}

/** Ce que joue un riff entre ces deux instants. Il n'y reprend pas une note déjà commencée, et coupe celle qui sonne encore à la fin. */
export function riffSounds({ notes, start, period }: Riff, from: number, to: number): TakeSound[] {
  const out: TakeSound[] = [];
  let breath = 0;
  for (let turn = Math.floor((from - start) / period); start + turn * period < to; turn++) notes.forEach((n, i) => {
    const at = start + turn * period + n.at;
    if (at < from - TINY || at > to - TINY) return;
    const before = out.at(-1);
    if (!n.legato || !before?.breath) breath++;
    if (before?.breath === 0 && at - before.at < TINY) out.pop();
    out.push({ at, breath, pitch: n.midi });
    if (!notes[i + 1]?.legato) out.push({ at: Math.min(to, at + n.long), breath: 0, pitch: n.midi });
  });
  const last = out.at(-1);
  if (last?.breath) out.push({ at: to, breath: 0, pitch: last.pitch });
  return out;
}
