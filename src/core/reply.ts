/** « Le dialogue », au jeu libre : un autre musicien écoute la phrase du joueur, et lui répond avec ce qu'il vient d'entendre. */
import { harmonyAt, harmonyOf } from "./chorus";
import { singing } from "./echo";
import type { Instrument } from "./instruments";
import { compileScore, swingTick, TICKS, type SongSource } from "./notation";
import { parsePitch, pitchToMidi } from "./pitch";
import type { TakeSound } from "./take";
import { Recorder, writeDown, type Tempo, type TuneNote } from "./transcribe";
import { scaleFor } from "./transpose";

export type Said = readonly TuneNote[];
type Dice = () => number;

/** Ce que l'autre musicien sait de la musique en cours. Hauteurs écrites pour le joueur, instants en tics depuis le premier temps. */
export interface Ground extends Tempo {
  readonly beats: number;
  /** Les notes de la grille que son instrument sait jouer, du grave à l'aigu. */
  readonly steps: readonly number[];
  /** Où une phrase peut se poser à cet instant, de 0 (do) à 11 (si) : les notes de l'accord, la fondamentale d'abord. */
  landing(tick: number): readonly number[];
}

/** Au-delà de la quatrième, une note d'accord est une couleur : on ne s'y pose pas. */
const SOLID = 4;
/** `reach` : la plus grave et la plus aiguë de son instrument, en notes réelles. */
export function groundOf({ song, notes }: { readonly song: SongSource; readonly notes: readonly string[] }, player: Instrument, reach: readonly [number, number]): Ground {
  const score = compileScore(song);
  const chords = harmonyOf(score, player);
  const names = new Set(scaleFor(notes, player).map((name) => pitchToMidi(parsePitch(name)) % 12));
  const [low, high] = reach.map((midi) => midi - player.transposition) as [number, number];
  return {
    bpm: song.bpm, swing: song.swing, beats: song.beats,
    steps: Array.from({ length: high - low + 1 }, (_, i) => low + i).filter((m) => names.has(m % 12)),
    landing: (tick) => [...harmonyAt(chords, tick % score.ticks).tones.keys()].slice(0, SOLID).filter((tone) => names.has(tone)),
  };
}

/** Le silence qui dit que le joueur a sans doute fini, en secondes : un peu plus d'un demi-temps. S'il reprend avant la réponse, elle attend encore. */
export const patience = (bpm: number): number => Math.min(0.6, Math.max(0.3, 36 / bpm));
/** Le silence qu'on laisse au moins avant de répondre, en temps. */
export const GAP = 0.8;

/** Ce que le joueur a dit depuis `from`, écrit sur les temps de l'orchestre. */
export function phraseOf(sounds: readonly TakeSound[], from: number, now: number, tempo: Tempo): TuneNote[] {
  const recorder = new Recorder();
  for (const s of sounds) if (s.at >= from) recorder.input(s.at, s.breath, s.pitch);
  return writeDown(recorder.notes(now), tempo);
}

/** D'une longue phrase, on ne retient que la fin : huit temps. */
const LONGEST = 8 * TICKS;
/** En dessous, on ne répond pas : on continue l'idée, avec un de ces rythmes, en temps. */
const FEW = 3;
const TAILS = [[0, 1], [0, 0.5], [0.5, 1], [0, 0.5, 1], [0, 1, 2]] as const;
/** Jusqu'où s'éloigner de ce qu'on a entendu, en demi-tons. */
const NEAR = 5;
/** Notes de la fin qu'on change, au plus ; jamais plus de la moitié de la phrase. */
const ENDING = 4;
/** Une fois sur trois, une petite note de plus amène la dernière, si elle a un temps de place. */
const EXTRA = 1 / 3;
/** Fins essayées pour chaque façon de commencer. */
const TRIES = 6;
/** Le temps de prendre son souffle, en secondes. */
const BREATH = 0.08;

const pick = <T>(list: readonly T[], random: Dice): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
const HALF = TICKS / 2;

/** Une ou deux notes ne font pas une phrase : on leur ajoute une suite, à partir du temps d'après. */
function continued(said: Said, random: Dice): number[] {
  const last = said.at(-1)!;
  const from = (Math.floor(last.tick / TICKS) + (last.ticks > TICKS ? 2 : 1)) * TICKS;
  return [...said.map((n) => n.tick), ...pick(TAILS, random).map((beat) => from + beat * TICKS)];
}

/**
 * Une réponse à cette phrase : sa première idée telle quelle, un peu plus haut, un peu plus bas ou en miroir, puis une autre fin, posée sur l'accord du moment.
 * Elle commence bientôt, au même endroit d'une demi-mesure. `now` : secondes depuis le premier temps. `before` : sa réponse précédente, pour ne pas la refaire.
 * `random` : de 0 à 1, comme `Math.random`.
 */
export function answerTo(said: Said, now: number, ground: Ground, random: Dice, before: Said = []): TuneNote[] {
  const { steps, landing, bpm, swing, beats } = ground;
  const heard = said.filter((n) => said.at(-1)!.tick - n.tick < LONGEST);
  const ticks = heard.length < FEW ? continued(heard, random) : heard.map((n) => n.tick);
  let by = 0;
  while ((swingTick(ticks[0]! + by, swing) / TICKS) * (60 / bpm) < now + BREATH) by += (beats / 2) * TICKS;

  // Ce qu'on a entendu, à l'octave où son instrument sait le jouer : on n'en change que si plusieurs notes lui manquent.
  const nearest = (midi: number): number => steps.reduce((best, m, i) => (Math.abs(m - midi) < Math.abs(steps[best]! - midi) ? i : best), 0);
  const beyond = (midi: number): boolean => midi < steps[0]! || midi > steps.at(-1)!;
  const loss = (up: number): number => heard.filter(({ midi }) => beyond(midi + up)).length + Math.abs(up) / 8;
  const up = [0, 12, -12, 24, -24].reduce((best, octave) => (loss(octave) < loss(best) ? octave : best));
  const known = heard.map(({ midi }) => (beyond(midi + up) ? steps[nearest(midi + up)]! : midi + up));
  const degrees = known.map(nearest);
  const [low, high] = [Math.min(...known) - NEAR, Math.max(...known) + NEAR];

  // La dernière note, si elle devance le temps, va avec l'accord qui arrive.
  const chord = landing(ticks.at(-1)! + by + HALF);
  const rests = steps.flatMap((midi, step) => (chord.includes(midi % 12) ? [step] : []));
  /** Une fin nouvelle à partir de cette note : quelques pas, puis on se pose tout près. */
  const ending = (from: number, count: number): number[] => {
    const out: number[] = [];
    let at = from;
    for (let i = 1; i < count; i++) out.push((at = pick([-1, -1, 1, 1, -2, 2].map((move) => at + move).filter((step) => step in steps), random)));
    const near = rests.filter((step) => step !== at).sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
    return [...out, pick(near.slice(0, 2), random)];
  };

  /** Les façons de reprendre l'idée. Une ou deux notes se reprennent telles quelles : sinon, on ne les reconnaîtrait pas. */
  const few = heard.length < FEW;
  const shapes = [known, ...(few ? [] : [
    ...[-2, -1, 1, 2].map((move) => degrees.map((step) => steps[step + move] ?? NaN)),
    degrees.map((step) => steps[2 * degrees[0]! - step] ?? NaN),
  ])];
  const old = [known, before.map((n) => n.midi)].map((midis) => midis.join());
  let best: { readonly cost: number; readonly midis: readonly number[]; readonly ticks: readonly number[] } | undefined;
  const [last, previous] = [ticks.at(-1)!, ticks.at(-2)!];
  for (const midis of shapes) for (let changed = few ? 0 : 1; changed <= (few ? 0 : Math.min(ENDING, Math.floor(heard.length / 2))); changed++) {
    // L'envie du moment : c'est elle qui choisit la façon de répondre ; ensuite, on cherche la plus belle fin.
    const mood = random() * 3;
    const line = last - previous >= TICKS && random() < EXTRA ? [...ticks.slice(0, -1), last - HALF, last] : ticks;
    const start = midis.slice(0, heard.length - changed);
    for (let i = 0; i < TRIES; i++) {
      const all = [...start, ...ending(nearest(start.at(-1)!), line.length - start.length).map((step) => steps[step]!)];
      if (all.some(Number.isNaN) || old.includes(all.join())) continue;
      const leaps = all.reduce((sum, m, k) => sum + (k >= start.length ? Math.max(0, Math.abs(m - all[k - 1]!) - 4) * 0.3 : 0), 0);
      const cost = mood + leaps + all.filter((m) => m < low || m > high).length * 10
        // Une question reste en l'air : la réponse finit ailleurs qu'elle, sur la meilleure note de l'accord.
        + chord.indexOf(all.at(-1)! % 12) * 0.25 + (all.at(-1) === known.at(-1) ? 1 : 0) + random();
      if (cost < (best?.cost ?? Infinity)) best = { cost, midis: all, ticks: line };
    }
  }
  const { midis, ticks: line } = best!;
  const held = few ? 2 * TICKS : heard.at(-1)!.ticks;
  return midis.map((midi, i) => {
    const room = (line[i + 1] ?? Infinity) - line[i]!;
    const long = heard.find((n) => n.tick === line[i])?.ticks ?? room;
    return { midi, tick: line[i]! + by, ticks: i < midis.length - 1 ? Math.min(room, long) : Math.min(3 * TICKS, Math.max(TICKS, held)) };
  });
}

/** Sa réponse, telle qu'il la joue : en secondes depuis le premier temps. */
export function sung(answer: Said, { bpm, swing }: Tempo): TakeSound[] {
  const beat = 60 / bpm;
  const at = (tick: number): number => (swingTick(tick, swing) / TICKS) * beat;
  return singing(answer.map(({ midi, tick, ticks }, index) => ({ index, midi, start: at(tick), end: at(tick + ticks) })), beat);
}
