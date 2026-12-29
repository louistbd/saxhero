/**
 * Baisser le soliste d'un disque, comme au karaoké. En stéréo, chaque musicien a sa place entre la gauche et la droite :
 * on ne garde que ce qui sonne ailleurs qu'à celle du soliste. La basse et les cymbales restent entières.
 */
import { loudness } from "./ear";
import type { SongSource } from "./notation";
import { HIGH, looker, LOW, sideAt, SIZE, type Place } from "./places";
import { RATE } from "./pulse";
import type { Work } from "./work";

export interface Hush {
  /** Où se tient le soliste, du début à la fin du fichier. */
  readonly places: readonly Place[];
  /** Volume à donner au fichier une fois le soliste baissé : ce qui reste remonte un peu. */
  readonly gain: number;
}

/** Nombre d'instants où l'on mesure ce qui resterait. */
const SAMPLES = 120;
/** En dessous, il ne resterait presque rien de l'orchestre : le disque est en mono, ou presque. */
const LEAST = 0.03;
/** Ce qui reste ne remonte pas de plus de six décibels. */
const MOST = 2;
/** Sans soliste, un orchestre joue un peu moins fort. Mesuré sur le nôtre : 0,051 en moyenne, pour les 0,065 d'un disque entier. */
const ALONE = 0.8;

/** Le volume de ce qui reste, une fois baissé le soliste. Rien si tout vient du même endroit : on ne pourrait pas le baisser sans baisser les autres. */
export function* hushOf(left: Float32Array, right: Float32Array, places: readonly Place[], gain: number): Work<Hush | undefined> {
  const look = looker(left, right), seconds = left.length / RATE;
  let before = 0, after = 0, rest = 0;
  for (let i = 0; i < SAMPLES; i++) {
    yield i / SAMPLES;
    const at = ((i + 0.5) / SAMPLES) * seconds;
    const { l, r, both } = look(at);
    const side = sideAt(places, at), [sin, cos] = [Math.sin(side), Math.cos(side)];
    for (let k = 1; k < SIZE / 2; k++) {
      const hz = (k * RATE) / SIZE;
      const weight = loudness(hz) ** 2, full = (weight * (l[k]! + r[k]!)) / 2;
      if (hz < LOW || hz > HIGH) { rest += full; continue; }
      before += full;
      after += weight * Math.max(0, sin * sin * l[k]! + cos * cos * r[k]! - 2 * sin * cos * both[k]!);
    }
  }
  if (!(after > LEAST * before)) return undefined;
  return { places, gain: gain * Math.max(1, Math.min(MOST, ALONE * Math.sqrt((before + rest) / (after + rest)))) };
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
