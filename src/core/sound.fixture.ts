/** Pour les essais : un petit orchestre de synthèse, dont on connaît chaque note et chaque temps. */
import { TICKS, swingTick } from "./notation";
import { RATE } from "./pulse";
import type { TuneNote } from "./transcribe";

export interface Piece {
  readonly bpm: number;
  readonly beats: 3 | 4;
  readonly bars: number;
  readonly swing?: number;
  /** L'air, en hauteurs réelles. */
  readonly melody?: readonly TuneNote[];
  /** Force de l'air ; l'accompagnement vaut 1. */
  readonly loud?: number;
  /** Fondamentale de chaque mesure, en hauteur réelle grave. L'accord est majeur. */
  readonly roots?: readonly number[];
  readonly drums?: boolean;
  /** Silence avant le premier temps, en secondes. */
  readonly start?: number;
  /** Désaccord, en centièmes de demi-ton. */
  readonly cents?: number;
  /** Ampleur du rubato, en secondes. */
  readonly sway?: number;
  /** Un disque bien étalé : les accords tout à gauche et tout à droite, et plus forts. */
  readonly wide?: boolean;
  /** Place de l'air, de -1, tout à gauche, à 1, tout à droite. Elle peut changer en route. Au milieu si rien n'est dit. */
  readonly place?: (tick: number) => number;
}
export interface Rendered {
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly beats: readonly number[];
  readonly seconds: (tick: number) => number;
}

/** Le même hasard à chaque essai. */
export function dice(seed = 7): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

export function band({ bpm, beats, bars, swing = 0.5, melody = [], loud = 1.4, roots = [36, 41, 43, 36], drums = true, start = 0.4, cents = 0, sway = 0, wide = false, place = () => 0 }: Piece): Rendered {
  const total = bars * beats * TICKS;
  const seconds = (tick: number): number => {
    const t = (swingTick(tick, swing) / TICKS) * (60 / bpm);
    return start + t + sway * Math.sin(t / 3);
  };
  const size = Math.ceil((seconds(total) + 1) * RATE);
  const left = new Float32Array(size), right = new Float32Array(size);
  const random = dice();
  const hz = (midi: number): number => 440 * 2 ** ((midi - 69 + cents / 100) / 12);
  /** Une note : ses harmoniques, une attaque brève, puis elle tient (`fade` 0) ou s'éteint. */
  const tone = (midi: number, from: number, to: number, level: number, partials: readonly number[], fade: number, pan: number): void => {
    const f = hz(midi), a = Math.round(from * RATE), b = Math.min(size, Math.round(to * RATE));
    for (let i = a; i < b; i++) {
      const t = (i - a) / RATE;
      const shape = Math.min(1, t / 0.008) * Math.min(1, (b - i) / RATE / 0.012) * Math.exp(-t * fade);
      let v = 0;
      partials.forEach((p, k) => { if (f * (k + 1) < RATE / 2) v += p * Math.sin(2 * Math.PI * f * (k + 1) * t); });
      left[i]! += level * shape * v * (1 - pan);
      right[i]! += level * shape * v * (1 + pan);
    }
  };
  const noise = (from: number, length: number, level: number, dull: number): void => {
    let low = 0;
    const a = Math.round(from * RATE);
    for (let i = a; i < Math.min(size, a + length * RATE); i++) {
      low += (random() * 2 - 1 - low) * dull;
      const v = level * low * Math.exp(-(i - a) / RATE / (length / 4));
      left[i]! += v;
      right[i]! += v;
    }
  };
  for (let bar = 0; bar < bars; bar++) {
    const root = roots[bar % roots.length]!;
    const at = bar * beats * TICKS;
    tone(root, seconds(at), seconds(at + (beats - 1) * TICKS), 0.12, [1, 0.5, 0.25, 0.1], 1.5, 0);
    for (let beat = 0; beat < beats; beat++) {
      const tick = at + beat * TICKS;
      if (beat > 0) for (const step of [24, 28, 31]) tone(root + step, seconds(tick), seconds(tick + TICKS * 0.6), wide ? 0.07 : 0.03, [1, 0.4, 0.2], 4, (step === 28 ? -1 : 1) * (wide ? 1 : 0.5));
      if (!drums) continue;
      if (beat % 2 === 0) tone(28, seconds(tick), seconds(tick) + 0.12, 0.35, [1], 25, 0);
      else noise(seconds(tick), 0.12, 0.3, 0.6);
      noise(seconds(tick), 0.04, 0.12, 1);
      noise(seconds(tick + TICKS / 2), 0.04, 0.08, 1);
    }
  }
  for (const n of melody) tone(n.midi, seconds(n.tick), seconds(n.tick + n.ticks) - 0.02, 0.09 * loud, [1, 0.8, 0.5, 0.35, 0.2, 0.1], 0.3, place(n.tick));
  return { left, right, seconds, beats: Array.from({ length: bars * beats }, (_, i) => seconds(i * TICKS)) };
}

/** Ce que donne un micro : tant d'échantillons par seconde, comme dans la plupart des ordinateurs. */
export const MICRO_RATE = 48000;
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Une note jouée. */
export interface Blow {
  readonly midi: number;
  readonly from: number;
  readonly to: number;
  /** Lié à la note d'avant : la langue ne coupe pas le son. */
  readonly tied?: boolean;
  readonly loud?: number;
}
/** Un instrument à anche de synthèse : des harmoniques fortes, un souffle, une attaque, et la langue qui coupe à peine. */
export function reed(blows: readonly Blow[], { seconds = blows.at(-1)!.to + 0.4, partials = [1, 1.3, 0.9, 0.7, 0.4, 0.3, 0.15], noise = 0.002, cents = 0, vibrato = 0, rate = MICRO_RATE } = {}): Float32Array {
  const out = new Float32Array(Math.round(seconds * rate));
  const random = dice();
  let phase = 0;
  blows.forEach((b, k) => {
    const next = blows[k + 1];
    for (let i = Math.round(b.from * rate); i < Math.min(out.length, Math.round(b.to * rate)); i++) {
      const t = i / rate - b.from, left = b.to - i / rate;
      phase += (2 * Math.PI * hz(b.midi + cents / 100 + vibrato * Math.sin(2 * Math.PI * 5.5 * t))) / rate;
      const shape = (b.tied ? 1 : Math.min(1, t / 0.02)) * (next?.tied ? 1 : Math.min(1, left / 0.02));
      let v = 0;
      partials.forEach((p, n) => { v += p * Math.sin((n + 1) * phase); });
      out[i]! += 0.12 * (b.loud ?? 1) * shape * v;
    }
  });
  for (let i = 0; i < out.length; i++) out[i]! += noise * (random() * 2 - 1);
  return out;
}
