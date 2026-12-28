/**
 * Baisser le soliste d'un disque, comme au karaoké. En stéréo, chaque musicien a sa place entre la gauche et la droite :
 * on trouve celle de celui qui joue l'air, puis on ne garde que ce qui sonne ailleurs. La basse et les cymbales restent entières.
 */
import { loudness, type Heard } from "./ear";
import { Fourier, hann } from "./fourier";
import type { SongSource } from "./notation";
import { RATE } from "./pulse";
import type { Work } from "./work";

export interface Hush {
  /** Place du soliste : de 0, tout à gauche, à π/2, tout à droite. */
  readonly side: number;
  /** Volume à donner au fichier une fois le soliste baissé : ce qui reste remonte un peu. */
  readonly gain: number;
}

/** Les solistes chantent entre ces deux fréquences. Dessous, il y a la basse ; dessus, les cymbales. */
const [LOW, HIGH] = [170, 7000];
const SIZE = 4096;

/** Autour d'un instant, raie par raie : la force à gauche, la force à droite, et ce que les deux côtés ont en commun. */
interface Sides { readonly l: Float64Array; readonly r: Float64Array; readonly both: Float64Array }
function looker(left: Float32Array, right: Float32Array): (at: number) => Sides {
  const fourier = new Fourier(SIZE), window = hann(SIZE), half = SIZE / 2;
  const [l, r, both] = [new Float64Array(half), new Float64Array(half), new Float64Array(half)];
  return (at) => {
    const from = Math.round(at * RATE) - half;
    for (let i = 0; i < SIZE; i++) {
      fourier.re[i] = (left[from + i] ?? 0) * window[i]!;
      fourier.im[i] = (right[from + i] ?? 0) * window[i]!;
    }
    fourier.run();
    const { re, im } = fourier;
    for (let k = 1; k < half; k++) {
      const m = SIZE - k;
      const lr = re[k]! + re[m]!, li = im[k]! - im[m]!, rr = im[k]! + im[m]!, ri = re[m]! - re[k]!;
      l[k] = lr * lr + li * li;
      r[k] = rr * rr + ri * ri;
      both[k] = lr * rr + li * ri;
    }
    return { l, r, both };
  };
}

/** On écoute les notes les plus longues de l'air, une à trois fois chacune, et leurs premières harmoniques. */
const [NOTES, LOOKS, HARMONICS] = [80, 3, 10];
/** Un degré par case, de tout à gauche à tout à droite. */
const PLACES = 91;
const STEP = Math.PI / 2 / (PLACES - 1);
/** Deux musiciens plus proches que ça se confondent. */
const NEAR = 0.12;
/** À moins de quatre degrés du milieu, il est au milieu : c'est là que presque tous les disques mettent leur soliste. */
const MIDDLE = 0.075;

/** Chaque harmonique de l'air dit d'où elle vient. Les autres musiciens jouent parfois les mêmes notes, mais chacun d'un autre endroit : la place la plus citée gagne. */
function* placeOf(look: (at: number) => Sides, heard: readonly Heard[], cents: number, seconds: number): Work<number | undefined> {
  const votes = new Float64Array(PLACES);
  const longest = heard.filter((n) => n.start >= 0 && n.end <= seconds).sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, NOTES);
  for (const [rank, { midi, start, end }] of longest.entries()) {
    yield rank / longest.length / 2;
    const hz = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
    const voices = new Float64Array(PLACES);
    const looks = Math.max(1, Math.min(LOOKS, Math.floor((end - start) / 0.15)));
    for (let i = 0; i < looks; i++) {
      const { l, r, both } = look(start + ((i + 0.5) / looks) * (end - start));
      for (let n = 1; n <= HARMONICS && hz * n < HIGH; n++) {
        if (hz * n < LOW) continue;
        const near = (hz * n * SIZE) / RATE, reach = Math.max(1.5, near * 0.02);
        let top = 0;
        for (let k = Math.ceil(near - reach); k <= near + reach; k++) if (l[k]! + r[k]! > l[top]! + r[top]!) top = k;
        if (top === 0) continue;
        const [a, b, x] = [l, r, both].map((side) => side[top - 1]! + side[top]! + side[top + 1]!) as [number, number, number];
        let place = Math.atan2(2 * x, a - b) / 2;
        if (place < -Math.PI / 4) place += Math.PI;
        // Les deux côtés en opposition : c'est de l'écho, ou plusieurs musiciens à la fois.
        if (place < -NEAR || place > Math.PI / 2 + NEAR) continue;
        const alone = Math.hypot(a - b, 2 * x) / (a + b);
        voices[Math.round(Math.max(0, Math.min(Math.PI / 2, place)) / STEP)]! += alone ** 8 * Math.sqrt(a + b);
      }
    }
    // Une note forte ne compte pas plus qu'une autre.
    const all = voices.reduce((s, v) => s + v, 0);
    if (all > 0) voices.forEach((v, i) => { votes[i]! += v / all; });
  }
  const around = (at: number, weigh: (v: number, i: number) => number): number => votes.reduce((s, v, i) => (Math.abs(i - at) * STEP <= NEAR ? s + weigh(v, i) : s), 0);
  const crowd = Array.from(votes, (_, at) => around(at, (v, i) => v * (1 - (Math.abs(i - at) * STEP) / (NEAR * 1.1))));
  const most = Math.max(...crowd);
  if (most === 0) return undefined;
  const at = crowd.indexOf(most);
  const place = (around(at, (v, i) => v * i) / around(at, (v) => v)) * STEP;
  return Math.abs(place - Math.PI / 4) < MIDDLE ? Math.PI / 4 : place;
}

/** Nombre d'instants où l'on mesure ce qui resterait. */
const SAMPLES = 120;
/** En dessous, il ne resterait presque rien de l'orchestre : le disque est en mono, ou presque. */
const LEAST = 0.03;
/** Ce qui reste ne remonte pas de plus de six décibels. */
const MOST = 2;
/** Sans soliste, un orchestre joue un peu moins fort. Mesuré sur le nôtre : 0,051 en moyenne, pour les 0,065 d'un disque entier. */
const ALONE = 0.8;

/** La place du soliste, et le volume du reste. Rien si tout vient du même endroit : on ne pourrait pas le baisser sans baisser les autres. */
export function* hushOf(left: Float32Array, right: Float32Array, heard: readonly Heard[], cents: number, gain: number): Work<Hush | undefined> {
  const look = looker(left, right), seconds = left.length / RATE;
  const side = yield* placeOf(look, heard, cents, seconds);
  if (side === undefined) return undefined;
  const [sin, cos] = [Math.sin(side), Math.cos(side)];
  let before = 0, after = 0, rest = 0;
  for (let i = 0; i < SAMPLES; i++) {
    yield (1 + i / SAMPLES) / 2;
    const { l, r, both } = look(((i + 0.5) / SAMPLES) * seconds);
    for (let k = 1; k < SIZE / 2; k++) {
      const hz = (k * RATE) / SIZE;
      const weight = loudness(hz) ** 2, full = (weight * (l[k]! + r[k]!)) / 2;
      if (hz < LOW || hz > HIGH) { rest += full; continue; }
      before += full;
      after += weight * Math.max(0, sin * sin * l[k]! + cos * cos * r[k]! - 2 * sin * cos * both[k]!);
    }
  }
  if (!(after > LEAST * before)) return undefined;
  return { side, gain: gain * Math.max(1, Math.min(MOST, ALONE * Math.sqrt((before + rest) / (after + rest)))) };
}

/** Le jeu sait où se tient celui qui joue l'air sur cette musique : il peut le baisser. */
export const canHush = ({ recording }: Pick<SongSource, "recording">): boolean => recording?.hush !== undefined;
/** Le même morceau, où la musique baisse son soliste pour laisser la place au joueur. */
export const hushed = (song: SongSource, on: boolean): SongSource => (on && canHush(song) ? { ...song, hush: true } : song);

/** Demi-longueur du filtre, en secondes : assez pour couper net entre la basse et le reste. C'est aussi son retard. */
const HALF = 0.0085;

/**
 * Le filtre qui baisse le soliste : quatre chemins, de la gauche vers la gauche et la droite, puis de la droite vers la gauche et la droite.
 * Entre `LOW` et `HIGH`, il ne garde que ce qui n'est pas à la place `side`, et le rend des deux côtés. Un quart de tour de phase
 * évite que ce son, à la jonction avec la basse, n'annule celui qui passe tel quel.
 */
export function filterFor(side: number, rate: number): { readonly paths: readonly [Float32Array, Float32Array, Float32Array, Float32Array]; readonly lag: number } {
  const half = Math.round(HALF * rate);
  const [low, high] = [LOW, Math.min(HIGH, 0.42 * rate)].map((hz) => (2 * Math.PI * hz) / rate) as [number, number];
  const paths = Array.from({ length: 4 }, () => new Float32Array(2 * half + 1)) as [Float32Array, Float32Array, Float32Array, Float32Array];
  const [sin, cos] = [Math.sin(side), Math.cos(side)];
  for (let i = 0; i <= 2 * half; i++) {
    const n = i - half;
    const bell = 0.5 + 0.5 * Math.cos((Math.PI * n) / (half + 1));
    const band = n === 0 ? (high - low) / Math.PI : (bell * (Math.sin(high * n) - Math.sin(low * n))) / (Math.PI * n);
    const turned = n === 0 ? 0 : (bell * (Math.cos(low * n) - Math.cos(high * n))) / (Math.PI * n);
    const direct = (n === 0 ? 1 : 0) - band;
    paths[0][i] = direct - sin * turned;
    paths[1][i] = -sin * turned;
    paths[2][i] = cos * turned;
    paths[3][i] = direct + cos * turned;
  }
  return { paths, lag: half / rate };
}
