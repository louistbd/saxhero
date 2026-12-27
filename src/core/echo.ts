/**
 * « L'écho » : l'orchestre joue une phrase de deux mesures, le joueur la rejoue de mémoire sur les deux suivantes.
 * Les phrases s'inventent ici, sur les cinq notes de la grille : des rythmes écrits à la main, et une ligne qui se chante.
 */
import type { Limits } from "./judge";
import { TICKS, type TimedNote } from "./notation";
import { parsePitch, pitchToMidi } from "./pitch";
import type { TakeSound } from "./take";

/** Une note, comptée en marches de la gamme : cinq par octave. */
export interface PhraseNote {
  readonly degree: number;
  readonly tick: number;
  readonly ticks: number;
}
export type Phrase = readonly PhraseNote[];
/** Où se promènent les phrases. `rests` : les marches où elles peuvent finir, celles de l'accord principal, la tonique d'abord. */
export interface Steps {
  readonly size: number;
  readonly rests: readonly number[];
}

/** Les mêmes marches, avec leurs notes écrites, du grave à l'aigu. */
export interface EchoScale extends Steps {
  readonly names: readonly string[];
  readonly midis: readonly number[];
}

const OCTAVE = 5;
/** La gamme monte d'une note ou deux au-dessus de son octave, jamais plus haut que ce sol aigu. */
const WIDEST = 7;
const TOP = 79;
/** `notes` et `rests` : ceux de la grille, déjà écrits pour l'instrument du joueur. */
export function stepsOf(notes: readonly string[], rests: readonly string[]): EchoScale {
  const all = [...notes, ...notes.map((name) => name.replace(/\d/, (octave) => String(Number(octave) + 1)))]
    .map((name) => ({ name, midi: pitchToMidi(parsePitch(name)) })).filter(({ midi }, i) => i < WIDEST && (i < OCTAVE || midi <= TOP));
  return { names: all.map((n) => n.name), midis: all.map((n) => n.midi), size: all.length, rests: rests.map((name) => notes.indexOf(name)) };
}

export const CALL_BARS = 2;
/** Un morceau entier : quarante-huit mesures, quelle que soit la grille. */
export const EXCHANGES = 12;
/** Deux phrases sur trois rejouées de mémoire : une belle partie. */
export const FINE = Math.ceil((EXCHANGES * 2) / 3);
/** Ce que vaut une partie, de 0 (E) à 5 (S) : une belle partie fait gagner le casque de studio, une partie parfaite le fait briller. */
export const echoRank = (remembered: number): number => (remembered >= EXCHANGES ? 5 : remembered >= FINE ? 3 : 0);
/** De mémoire, on n'est pas au centième : presque jusqu'à la note d'à côté, tant que l'ordre est bon. */
export const ECHO_WINDOWS: Limits = { parfait: 0.09, bien: 0.18, juste: 0.35, share: 0.85 };

const EIGHTH = TICKS / 2;
/**
 * Les rythmes, en croches : « x » attaque, « - » tient, « . » silence. Une ligne par niveau, une note de plus une fois sur deux.
 * La dernière attaque tombe au plus tard au milieu de la deuxième mesure : le temps de juger, et de préparer la suite.
 */
const RHYTHMS: readonly (readonly string[])[] = [
  ["x---x---", "x-x-----", "..x-x---", "x-----x---"],
  ["x-x-x---", "x---x---x---", "x---x-x---", "x-x---x---", "..x-x-x---"],
  ["x--xx---", "x-x--x----", "x--x--x---", "x-xx----", "..x--xx---"],
  ["x-x-x-x---", "x-x-x---x---", "x---x-x-x---", "x-x---x-x---", "..x-x-x-x---"],
  ["xxx-x---", "x-xxx---", "x--xx-x---", "x--x--x-x---", "..xxx-x---", "x-x--xx---"],
  ["x-x-xxx---", "xxx-x-x---", "x-xxx-x---", "x-x-x-x-x---", "x-xxx---x---", "..x-xxx-x---"],
  ["x--xx--xx---", "xx-xx-x---", "x-xx-xx---", "x--x--x-xx---", "x-x--x-xx---", ".xx-x-x-x---"],
  ["xxx-xxx---", "x-xxx-x-x---", "x-x-xxx-x---", "x-xxxxx---", "xxx-x---x-x---"],
  ["x--xx--xx-x---", "x-xx-xx-x---", "xx-xx-xx---", ".xx-xxx-x---", "x--x--xxx-x---"],
  ["xxx-xxx-x---", "x-xxx-xxx---", "xxxxx-x-x---", "x-x-xxxxx---", "xx-xx-xxx---"],
  ["xxx-xxx-xx---", "x-xxxxx-x-x---", "xxxxx-xxx---", "x-xxx-xxx-x---", "xx-xx-xx-xx---"],
  ["xxx-xxx-xxx---", "xxxxx-xxx-x---", "x-xxxxx-xxx---", "xxxxxxx-x-x---", "xxxx-xxx-xx---"],
];
export const LEVELS = RHYTHMS.length;

/** Les marches permises à ce niveau : les trois notes les plus faciles d'abord, puis toute la gamme, puis au-dessus. */
const rangeAt = (level: number, size: number): readonly [number, number] =>
  [level < 3 ? 2 : level < 5 ? 1 : 0, level < 9 ? OCTAVE - 1 : size - 1];

/** Les attaques d'un rythme, en croches, et la durée de chacune. */
const attacksOf = (rhythm: string): { readonly at: number; readonly length: number }[] =>
  [...rhythm.matchAll(/x-*/g)].map((m) => ({ at: m.index, length: m[0].length }));

type Dice = () => number;
const pick = <T>(list: readonly T[], random: Dice): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;
/** D'une note à la suivante : le plus souvent la marche d'à côté. */
const MOVES = [-1, -1, -1, -1, 1, 1, 1, 1, 0, 0, -2, 2] as const;

/** Une ligne au hasard sur ce rythme. Un motif qui revient garde sa forme, une marche plus haut ou plus bas : c'est ce qui se retient. */
function line(rhythm: string, [low, high]: readonly [number, number], steps: Steps, random: Dice): { degrees: number[]; echoes: number } {
  const inside = steps.rests.flatMap((r) => [r, r + OCTAVE]).filter((d) => d >= low && d <= high);
  const degrees: number[] = [];
  let at = random() < 0.6 ? pick(inside, random) : low + Math.floor(random() * (high - low + 1));
  let echoes = 0;
  /** Les demi-mesures déjà écrites : leur rythme, et la place de leur première note. */
  const cells = new Map<string, number>();
  for (let half = 0; half < rhythm.length; half += 4) {
    const cell = rhythm.slice(half, half + 4);
    const count = cell.split("x").length - 1;
    const from = degrees.length;
    const known = count > 1 ? cells.get(cell) : undefined;
    const shift = known !== undefined && random() < 0.7 ? pick([-1, 0, 1], random) : undefined;
    for (let k = 0; k < count; k++) {
      if (shift !== undefined) at = degrees[known! + k]! + shift;
      else if (degrees.length > 0) at += pick(MOVES, random);
      degrees.push(at);
    }
    if (shift !== undefined) echoes++;
    if (count > 1 && known === undefined) cells.set(cell, from);
  }
  return { degrees, echoes };
}

/** Ce qui rend une ligne moins belle ; `Infinity` : on ne la joue pas. */
function flaws(degrees: readonly number[], lengths: readonly number[], level: number, [low, high]: readonly [number, number], { rests }: Steps): number {
  const last = degrees.at(-1)!;
  if (degrees.some((d) => d < low || d > high) || !rests.some((r) => r % OCTAVE === last % OCTAVE)) return Infinity;
  if (new Set(degrees).size < (degrees.length < 5 ? 2 : 3)) return Infinity;
  let cost = 0;
  let turns = 0;
  for (let i = 1; i < degrees.length; i++) {
    const [two, before, now] = [degrees[i - 2], degrees[i - 1]!, degrees[i]!];
    const leap = Math.abs(now - before);
    if (leap > (level < 3 ? 2 : 3) || (leap === 0 && (two === now || lengths[i - 1]! < 2))) return Infinity;
    cost += leap === 0 ? 0.6 : leap > 1 ? 0.5 * leap : 0;
    if (two !== undefined && (before - two) * (now - before) < 0) turns++;
  }
  // Une ligne qui monte puis redescend se retient ; un zigzag, non.
  cost += Math.max(0, turns - 2) * 0.6;
  if (Math.abs(last - degrees.at(-2)!) > 1) cost += 0.7;
  if (last % OCTAVE !== rests[0]! % OCTAVE) cost += 0.4;
  return cost;
}

const textOf = (phrase: Phrase): string => phrase.map((n) => `${n.degree}@${n.tick}`).join();
/** Essais pour trouver une ligne qui se chante. */
const TRIES = 60;

/** Une phrase nouvelle pour ce niveau, différente de `before`. `random` : de 0 à 1, comme `Math.random`. */
export function invent(level: number, steps: Steps, random: Dice, before?: Phrase): Phrase {
  const range = rangeAt(level, steps.size);
  let best: { readonly phrase: Phrase; readonly cost: number } | undefined;
  for (let i = 0; i < TRIES || !best; i++) {
    const rhythm = pick(RHYTHMS[level]!, random);
    const attacks = attacksOf(rhythm);
    const { degrees, echoes } = line(rhythm, range, steps, random);
    const cost = flaws(degrees, attacks.map((a) => a.length), level, range, steps) - Math.min(2, echoes) * 0.8 + random() * 2;
    if (cost >= (best?.cost ?? Infinity)) continue;
    const phrase = attacks.map((a, k) => ({ degree: degrees[k]!, tick: a.at * EIGHTH, ticks: a.length * EIGHTH }));
    if (!before || textOf(phrase) !== textOf(before)) best = { phrase, cost };
  }
  return best.phrase;
}

/** Un aller et retour entre l'orchestre et le joueur. */
export interface Exchange {
  readonly level: number;
  readonly phrase: Phrase;
  /** Elle a été manquée : elle revient, et cette fois ses notes sont écrites d'avance. */
  readonly written: boolean;
}
type Inventor = (level: number) => Phrase;

/** Notes ratées qu'une phrase pardonne. */
export const forgiven = (notes: number): number => (notes < 5 ? 0 : 1);
export const first = (invented: Inventor): Exchange => ({ level: 0, phrase: invented(0), written: false });
/** L'échange qui suit : plus long si on a réussi de mémoire, le même avec ses notes si on a manqué, puis plus simple. */
export function next({ level, phrase, written }: Exchange, ok: boolean, invented: Inventor): Exchange {
  if (!ok && !written) return { level, phrase, written: true };
  const then = Math.min(LEVELS - 1, Math.max(0, level + (written ? (ok ? 0 : -1) : 1)));
  return { level: then, phrase: invented(then), written: false };
}

/** Une petite place pour la langue, avant une nouvelle attaque. */
const TONGUE = 0.035;
/** La phrase telle qu'un musicien la joue. `beat` : la durée d'un temps ; les notes plus courtes qui se touchent sont liées. */
export function singing(notes: readonly TimedNote[], beat: number): TakeSound[] {
  const out: TakeSound[] = [];
  let breath = 0;
  notes.forEach((n, i) => {
    const after = notes[i + 1];
    const seconds = n.end - n.start;
    if (out.at(-1)?.breath !== breath || breath === 0) breath++;
    out.push({ at: n.start, breath, pitch: n.midi, seconds });
    if (after && after.midi !== n.midi && after.start - n.end < 0.01 && seconds < beat - 0.01) return;
    out.push({ at: Math.min(n.end, (after?.start ?? Infinity) - Math.min(TONGUE, seconds * 0.15)), breath: 0, pitch: n.midi });
  });
  return out;
}
