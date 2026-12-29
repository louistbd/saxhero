/**
 * D'où vient l'air. En stéréo, chaque musicien a sa place entre la gauche et la droite. Le chanteur est presque toujours au milieu.
 * Mais sur beaucoup de disques de jazz des années cinquante et soixante, le soliste est tout d'un côté, et celui qui prend le relais, de l'autre.
 */
import type { Heard } from "./ear";
import { Fourier, hann } from "./fourier";
import { RATE } from "./pulse";
import type { Work } from "./work";

/** À partir de `from`, en secondes du fichier, l'air vient de `side` : 0, tout à gauche ; π/2, tout à droite. */
export interface Place { readonly from: number; readonly side: number }
export const CENTRE = Math.PI / 4;
/** Du début à la fin, l'air vient du milieu. */
export const MIDDLE: readonly Place[] = [{ from: 0, side: CENTRE }];
export const sideAt = (places: readonly Place[], t: number): number => (places.findLast((p) => p.from <= t) ?? places[0]!).side;

/** Un soliste sonne entre ces deux fréquences. Dessous, il y a la basse ; dessus, les cymbales. */
export const [LOW, HIGH] = [170, 7000];
export const SIZE = 4096;

/** Autour d'un instant, raie par raie : la force à gauche, la force à droite, et ce que les deux côtés ont en commun. */
export interface Sides { readonly l: Float64Array; readonly r: Float64Array; readonly both: Float64Array }
export function looker(left: Float32Array, right: Float32Array): (at: number) => Sides {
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

/** On écoute au plus tant de notes, réparties sur tout le morceau, une ou deux fois chacune, et leurs premières harmoniques. */
const [NOTES, LOOKS, HARMONICS] = [400, 2, 10];
/** Un degré par case, de tout à gauche à tout à droite. */
const SLOTS = 91;
const STEP = Math.PI / 2 / (SLOTS - 1);
/** Deux musiciens plus proches que ça se confondent. */
const NEAR = 0.12;
/** À moins de quatre degrés du milieu, il est au milieu : presque tous les disques sont faits comme ça. */
const SNAP = 0.075;

/** D'où viennent les harmoniques d'une note : une voix à partager entre les places. */
interface Vote { readonly start: number; readonly end: number; readonly slots: Float64Array }
/** Somme des cases voisines de `at`. */
const around = (slots: Float64Array, at: number, weigh: (v: number, i: number) => number = (v) => v): number =>
  slots.reduce((s, v, i) => (Math.abs(i - at) * STEP <= NEAR ? s + weigh(v, i) : s), 0);
const sum = (votes: readonly Vote[], count: (slots: Float64Array, i: number) => number): number => votes.reduce((s, { slots }, i) => s + count(slots, i), 0);
const whole = (slots: Float64Array): number => slots.reduce((s, v) => s + v, 0);

function voteOf(look: (at: number) => Sides, { midi, start, end }: Heard, cents: number): Vote {
  const slots = new Float64Array(SLOTS);
  const hz = 440 * 2 ** ((midi - 69 + cents / 100) / 12);
  const looks = Math.max(1, Math.min(LOOKS, Math.floor((end - start) / 0.2)));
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
      slots[Math.round(Math.max(0, Math.min(Math.PI / 2, place)) / STEP)]! += alone ** 8 * Math.sqrt(a + b);
    }
  }
  // Une note forte ne compte pas plus qu'une autre ; une longue, un peu plus.
  const all = whole(slots);
  return { start, end, slots: all > 0 ? slots.map((v) => (v / all) * Math.min(0.6, end - start)) : slots };
}

/** Demande à chaque note de l'air d'où elle vient. `heard` peut avoir des fausses notes. */
export function* votesOf(left: Float32Array, right: Float32Array, heard: readonly Heard[], cents: number): Work<readonly Vote[]> {
  const look = looker(left, right);
  const good = heard.filter((n) => n.start >= 0 && n.end * RATE <= left.length && n.end - n.start > 0.12);
  const notes = good.filter((_, i) => i % Math.ceil(good.length / NOTES) === 0);
  const votes: Vote[] = [];
  for (const note of notes) {
    votes.push(voteOf(look, note, cents));
    yield votes.length / notes.length;
  }
  return votes;
}

/** Part des voix qui désigne le milieu. */
const middleOf = (votes: readonly Vote[]): number => sum(votes, (slots) => around(slots, CENTRE / STEP)) / (sum(votes, whole) || 1);
/** Un tiers des voix suffit au milieu : dans un orchestre, les autres musiciens jouent toujours une partie des notes de l'air. */
const CLEAR = 0.35;
/** L'air vient clairement du milieu. */
export const isCentred = (votes: readonly Vote[]): boolean => middleOf(votes) >= CLEAR;

/** Au plus tant de solistes, et chacun joue au moins cette part de l'air. */
export const SOLOISTS = 4;
const SHARE = 0.12;
/** Les places les plus citées, l'une après l'autre, en cases. Les autres musiciens jouent parfois les notes de l'air, mais chacun d'un autre endroit. */
function soloistsOf(votes: readonly Vote[]): number[] {
  const slots = new Float64Array(SLOTS);
  for (const vote of votes) vote.slots.forEach((v, i) => { slots[i]! += v; });
  const all = whole(slots);
  const soloists: number[] = [];
  while (all > 0 && soloists.length < SOLOISTS) {
    const crowd = slots.map((_, at) => around(slots, at, (v, i) => v * (1 - (Math.abs(i - at) * STEP) / (NEAR * 1.1))));
    const at = crowd.indexOf(Math.max(...crowd)), voters = around(slots, at);
    if (voters < SHARE * all) break;
    soloists.push(around(slots, at, (v, i) => v * i) / voters);
    slots.forEach((_, i) => { if (Math.abs(i - at) * STEP <= 2 * NEAR) slots[i] = 0; });
  }
  return soloists;
}

/** Changer de place coûte autant que deux secondes d'air venues clairement d'ailleurs : une fausse note n'y suffit pas. */
const CHANGE = 2;
/** Le moindre doute profite au milieu. Pour en sortir, il faut que l'air vienne à ce point des places trouvées, et deux fois plus que du milieu. */
const [ENOUGH, TWICE] = [0.4, 2];
/** Les places de celui qui joue l'air, du début à la fin du fichier. */
export function placesOf(votes: readonly Vote[]): readonly Place[] {
  const soloists = soloistsOf(votes);
  if (soloists.length === 0 || isCentred(votes)) return MIDDLE;
  // D'une note à l'autre, rester ne coûte rien, changer de place, si : on garde le chemin le mieux voté.
  let best = soloists.map(() => 0);
  const came = votes.map(({ slots }) => {
    const top = best.indexOf(Math.max(...best)), moved = best[top]! - CHANGE;
    const from = best.map((v, k) => (moved > v ? top : k));
    best = best.map((v, k) => Math.max(v, moved) + around(slots, soloists[k]!));
    return from;
  });
  const who = votes.map(() => best.indexOf(Math.max(...best)));
  for (let i = who.length - 1; i > 0; i--) who[i - 1] = came[i]![who[i]!]!;
  const share = sum(votes, (slots, i) => around(slots, soloists[who[i]!]!)) / sum(votes, whole);
  if (share < Math.max(ENOUGH, TWICE * middleOf(votes))) return MIDDLE;
  const side = (i: number): number => { const place = soloists[who[i]!]! * STEP; return Math.abs(place - CENTRE) < SNAP ? CENTRE : place; };
  const relays = who.flatMap((k, i) => (i > 0 && k !== who[i - 1] ? [i] : []));
  return [{ from: 0, side: side(0) }, ...relays.map((i) => ({ from: (votes[i - 1]!.end + votes[i]!.start) / 2, side: side(i) }))];
}
