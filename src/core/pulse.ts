/**
 * Le pouls d'un enregistrement : où tombent les temps, comment les croches se balancent, où commencent les mesures.
 * On ne cherche pas les notes, seulement ce qui démarre d'un coup : un coup de caisse, une corde pincée, un souffle.
 */
import { Fourier, hann } from "./fourier";
import type { Work } from "./work";

/** Échantillons par seconde du son qu'on analyse. L'air et le rythme n'ont pas besoin de plus. */
export const RATE = 22050;
/** Une image tous les 220 échantillons : cent par seconde. */
const HOP = 220;
export const FRAMES = RATE / HOP;
const SIZE = 1024;
/** On voit l'attaque un peu après l'avoir entendue : de rien du tout pour une baguette à un centième de seconde pour un piano. */
export const LATE = 0.004;

/** Le spectre se range en bandes, d'autant plus larges qu'elles sont aiguës, comme à l'oreille. */
export const BANDS = 36;
const [BOTTOM, TOP] = [40, 10000];
/** Bande où tombe une fréquence. */
export const bandOf = (hz: number): number => Math.max(0, Math.min(BANDS - 1, Math.round((BANDS + 1) * Math.log(hz / BOTTOM) / Math.log(TOP / BOTTOM)) - 1));

export interface Attacks {
  readonly frames: number;
  /** Niveau de chaque bande, image par image. */
  readonly level: Float32Array;
  /** Ce qui vient de monter d'un coup dans chaque bande. */
  readonly rise: Float32Array;
  /** La force des attaques sur tout le son, une fois enlevé le bruit de fond. 1 : une attaque ordinaire. */
  readonly all: Float64Array;
  /** Dans le grave seulement : grosse caisse et basse. */
  readonly low: Float64Array;
}

/** Enlève la moyenne d'alentour et met à l'échelle. */
function sharpen(a: Float64Array): Float64Array {
  const n = Math.round(0.4 * FRAMES);
  const out = new Float64Array(a.length);
  let sum = 0;
  for (let i = -n; i < a.length; i++) {
    sum += (a[i + n] ?? 0) - (a[i - n - 1] ?? 0);
    if (i >= 0) out[i] = Math.max(0, a[i]! - sum / (2 * n + 1));
  }
  const usual = Math.sqrt(out.reduce((s, v) => s + v * v, 0) / out.length);
  return usual > 0 ? out.map((v) => v / usual) : out;
}

/** Écoute tout l'enregistrement, en mono, et note ce qui démarre. */
export function* attacksOf(sound: Float32Array): Work<Attacks> {
  const frames = Math.floor(sound.length / HOP);
  const level = new Float32Array(frames * BANDS), rise = new Float32Array(frames * BANDS);
  const all = new Float64Array(frames), low = new Float64Array(frames);
  const loud = Math.sqrt(sound.reduce((s, v) => s + v * v, 0) / Math.max(1, sound.length));
  if (loud === 0) return { frames, level, rise, all, low };

  const fourier = new Fourier(SIZE), window = hann(SIZE);
  const edges = Array.from({ length: BANDS + 2 }, (_, b) => (BOTTOM * (TOP / BOTTOM) ** (b / (BANDS + 1))) / (RATE / SIZE));
  /** Ce que chaque raie du spectre donne à chaque bande : un triangle entre deux bandes voisines. */
  const shares = Array.from({ length: BANDS }, (_, b) => {
    const [from, middle, to] = [edges[b]!, edges[b + 1]!, edges[b + 2]!];
    const first = Math.max(1, Math.floor(from));
    const weights = Array.from({ length: Math.min(SIZE / 2 - 1, Math.ceil(to)) - first + 1 }, (_, i) => {
      const k = first + i;
      // Dans le grave, une bande est plus étroite qu'une raie : elle prend un peu de ses voisines.
      return Math.max(k < middle ? (k - from) / (middle - from) : (to - k) / (to - middle), to - from < 2 ? 0.3 : 0);
    });
    const sum = weights.reduce((s, w) => s + w, 0);
    return { first, weights: weights.map((w) => w / sum) };
  });
  const spectrum = [new Float64Array(SIZE / 2), new Float64Array(SIZE / 2)] as const;
  for (let t = 0; t < frames; t += 2) {
    // Deux images d'un coup : l'une dans la partie réelle, l'autre dans l'imaginaire.
    for (let i = 0; i < SIZE; i++) {
      const at = t * HOP - SIZE / 2 + i;
      fourier.re[i] = (sound[at] ?? 0) * window[i]!;
      fourier.im[i] = (sound[at + HOP] ?? 0) * window[i]!;
    }
    fourier.run();
    const { re, im } = fourier;
    for (let k = 1; k < SIZE / 2; k++) {
      const m = SIZE - k;
      spectrum[0][k] = Math.sqrt((re[k]! + re[m]!) ** 2 + (im[k]! - im[m]!) ** 2) / 2;
      spectrum[1][k] = Math.sqrt((im[k]! + im[m]!) ** 2 + (re[m]! - re[k]!) ** 2) / 2;
    }
    for (let j = 0; j < 2 && t + j < frames; j++) {
      shares.forEach(({ first, weights }, b) => {
        let sum = 0;
        for (let i = 0; i < weights.length; i++) sum += weights[i]! * spectrum[j as 0 | 1][first + i]!;
        level[(t + j) * BANDS + b] = Math.log(1 + sum / loud / 2);
      });
    }
    if (t % 400 === 0) yield t / frames;
  }

  // Une attaque : plus fort que deux images avant, même dans les bandes voisines. Un vibrato passe d'une bande à l'autre, lui, et ne compte pas.
  for (let t = 2; t < frames; t++) {
    for (let b = 0; b < BANDS; b++) {
      const before = (t - 2) * BANDS + b;
      const up = level[t * BANDS + b]! - Math.max(level[before]!, b > 0 ? level[before - 1]! : 0, b < BANDS - 1 ? level[before + 1]! : 0);
      if (up <= 0) continue;
      rise[t * BANDS + b] = up;
      all[t]! += up;
      if (b <= bandOf(150)) low[t]! += up;
    }
  }
  return { frames, level, rise, all: sharpen(all), low };
}

/** Valeur entre deux cases d'un tableau. */
const between = (a: Float64Array, x: number): number => {
  const i = Math.floor(x);
  return (a[i] ?? 0) * (1 - x + i) + (a[i + 1] ?? 0) * (x - i);
};

/** À quel point le son se ressemble, décalé de tant d'images : c'est ainsi qu'on reconnaît un battement régulier. */
function echoes(a: Float64Array, most: number): Float64Array {
  const out = new Float64Array(most + 1);
  const [length, step] = [Math.round(8 * FRAMES), Math.round(4 * FRAMES)];
  for (let from = 0; from === 0 || from + length / 2 < a.length; from += step) {
    const to = Math.min(a.length, from + length);
    let power = 0;
    for (let i = from; i < to; i++) power += a[i]! * a[i]!;
    if (power <= 0) continue;
    for (let lag = 1; lag <= most; lag++) {
      let sum = 0;
      for (let i = from; i < to && i + lag < a.length; i++) sum += a[i]! * a[i + lag]!;
      out[lag]! += sum / power;
    }
  }
  return out;
}

/** Durée d'un temps, en images. À égalité, on tape du pied plutôt autour de ♩ = 125 qu'à 60 ou à 250. */
function periodOf(attacks: Float64Array): number {
  const echo = echoes(attacks, Math.round(4.9 * FRAMES));
  const usual = echo.slice(20).reduce((s, v) => s + v, 0) / (echo.length - 20);
  const peak = (x: number): number => Math.max(between(echo, x - 1), between(echo, x), between(echo, x + 1)) - usual;
  let best = { period: 0, score: 0 };
  for (let bpm = 50; bpm <= 260; bpm *= 1.004) {
    const period = (60 / bpm) * FRAMES;
    const score = (peak(period) + 0.6 * peak(2 * period) + 0.4 * peak(4 * period)) * Math.exp(-0.5 * (Math.log2(bpm / 125) / 0.7) ** 2);
    if (score > best.score) best = { period, score };
  }
  return best.period;
}

/** Les temps, en images : la suite la plus régulière qui passe par les attaques les plus fortes. */
function track(attacks: Float64Array, period: number): number[] {
  const n = attacks.length;
  const best = new Float64Array(n);
  const from = new Int32Array(n).fill(-1);
  for (let t = 0; t < n; t++) {
    let top = 0, who = -1;
    for (let gap = Math.round(period * 0.6); gap <= period * 1.7 && gap <= t; gap++) {
      const score = best[t - gap]! - 100 * Math.log(gap / period) ** 2;
      if (score > top) { top = score; who = t - gap; }
    }
    // Un peu de flou : une attaque à une image près compte presque autant.
    best[t] = top + 0.6 * attacks[t]! + 0.2 * ((attacks[t - 1] ?? 0) + (attacks[t + 1] ?? 0));
    from[t] = who;
  }
  let end = n - 1;
  for (let t = Math.max(0, Math.round(n - 1.2 * period)); t < n; t++) if (best[t]! > best[end]!) end = t;
  const out: number[] = [];
  for (let t = end; t >= 0; t = from[t]!) out.push(t);
  return out.reverse();
}

/** Au plus juste, puis lissé sur les voisins : la main du musicien tremble un peu, pas le pouls. */
function settle(beats: readonly number[], attacks: Float64Array): number[] {
  const exact = beats.map((b) => {
    let sum = 0, turn = 0;
    for (let i = b - 3; i <= b + 3; i++) { sum += attacks[i] ?? 0; turn += (attacks[i] ?? 0) * i; }
    return { at: sum > 0 ? turn / sum : b, weight: Math.min(3, sum) + 0.05 };
  });
  const reach = 6;
  return exact.map(({ at }, i) => {
    let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let j = Math.max(0, i - reach); j <= Math.min(exact.length - 1, i + reach); j++) {
      const x = j - i, y = exact[j]!.at, w = exact[j]!.weight * (1 - (x / (reach + 1)) ** 2);
      sw += w; sx += w * x; sy += w * y; sxx += w * x * x; sxy += w * x * y;
    }
    const spread = sw * sxx - sx * sx;
    return spread > 1e-9 ? (sy * sxx - sx * sxy) / spread : at;
  });
}

/** Une musique jouée au métronome tient sur une grille exacte. Rien si sa vitesse bouge. */
function gridOf(beats: readonly number[]): { readonly first: number; readonly period: number } | undefined {
  const gaps = beats.slice(1).map((b, i) => b - beats[i]!).sort((a, b) => a - b);
  const usual = gaps[gaps.length >> 1]!;
  const step = (0.05 * usual * usual) / (beats.at(-1)! - beats[0]!);
  let best = { period: usual, first: 0, together: 0 };
  // La durée qui met le plus de temps ensemble, chacun vu comme une aiguille sur un cadran.
  for (let period = usual * 0.97; period <= usual * 1.03; period += step) {
    let x = 0, y = 0;
    for (const b of beats) { x += Math.cos((2 * Math.PI * b) / period); y += Math.sin((2 * Math.PI * b) / period); }
    const together = Math.sqrt(x * x + y * y);
    if (together > best.together) best = { period, together, first: (Math.atan2(y, x) / (2 * Math.PI)) * period };
  }
  let share = 0;
  for (let turn = 0; turn < 4; turn++) {
    const { first, period } = best;
    const near = beats.map((b) => ({ i: Math.round((b - first) / period), b })).filter(({ i, b }) => Math.abs(b - first - i * period) < 0.03);
    const [mi, mb] = [near.reduce((s, n) => s + n.i, 0) / near.length, near.reduce((s, n) => s + n.b, 0) / near.length];
    const spread = near.reduce((s, n) => s + (n.i - mi) ** 2, 0);
    if (!(spread > 0)) return undefined;
    const slope = near.reduce((s, n) => s + (n.i - mi) * (n.b - mb), 0) / spread;
    best = { ...best, period: slope, first: mb - slope * mi };
    share = near.length / beats.length;
  }
  return share > 0.6 ? best : undefined;
}

/** Les temps de tout l'enregistrement, en secondes, d'un bout à l'autre du fichier. Aucun s'il n'y a pas de pouls. */
export function findBeats({ all, frames }: Attacks, seconds: number): number[] {
  if (frames < 4 * FRAMES || !all.some((v) => v > 0)) return [];
  const period = periodOf(all);
  if (!period) return [];
  const heard = settle(track(all, period), all).map((b) => b / FRAMES - LATE);
  if (heard.length < 8) return [];
  const grid = gridOf(heard);
  if (grid) {
    const from = Math.ceil((-0.02 - grid.first) / grid.period);
    return Array.from({ length: Math.floor((seconds - grid.first) / grid.period) - from + 1 }, (_, i) => grid.first + (from + i) * grid.period);
  }
  const [head, tail] = [(heard[7]! - heard[0]!) / 7, (heard.at(-1)! - heard.at(-8)!) / 7];
  while (heard[0]! - head > -0.02) heard.unshift(heard[0]! - head);
  while (heard.at(-1)! + tail < seconds) heard.push(heard.at(-1)! + tail);
  return heard;
}

/** Place de la deuxième croche dans le temps, comme `swing` dans un morceau : l'endroit où démarrent le plus de notes, vers le milieu. */
export function offBeat(beats: readonly number[], { all }: Pick<Attacks, "all">): number {
  const FROM = 0.44, COUNT = 28;
  const heard = Array.from({ length: COUNT }, () => 0);
  for (let i = 0; i + 1 < beats.length; i++) {
    for (let k = 0; k < COUNT; k++) heard[k]! += Math.min(4, between(all, (beats[i]! + (beats[i + 1]! - beats[i]!) * (FROM + k / 100) + LATE) * FRAMES));
  }
  const soft = heard.map((v, k) => v + 0.7 * ((heard[k - 1] ?? v) + (heard[k + 1] ?? v)));
  const best = soft.indexOf(Math.max(...soft));
  const place = Math.round(100 * FROM + best) / 100;
  // Rien de net au milieu des temps, ou à un cheveu du milieu : croches égales.
  const usual = soft.reduce((s, v) => s + v, 0) / COUNT;
  return soft[best]! > 1.3 * usual && Math.abs(place - 0.5) >= 0.025 ? place : 0.5;
}
