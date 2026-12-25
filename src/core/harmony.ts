/**
 * Trouve les accords d'une musique qui n'en donne pas. Les habitudes viennent des grilles des morceaux du jeu : quelles notes on entend
 * sur chaque accord, lesquels reviennent dans un ton, lequel suit lequel. On garde la suite d'accords la plus probable d'un bout à l'autre.
 */
import { BAND, BASS, MAJOR, MELODY, MINOR, NEXT } from "./harmony.data";
import { TICKS } from "./notation";
import { placeOfPc, spell } from "./spelling";

/** Une note entendue, en tics et en hauteur réelle. */
export interface HeardNote {
  readonly at: number;
  readonly end: number;
  readonly midi: number;
}
/** La note la plus basse du moment est la basse, si elle est plus grave que ça. */
export const BASS_BELOW = 53;

const [MAJ, DOM, MIN, DIM] = [0, 1, 2, 3] as const;
const FAMILIES = 4;
/** Un accord : sa fondamentale fois quatre, plus sa famille. */
const CHORDS = 12 * FAMILIES;
export function familyOf(intervals: readonly number[]): number {
  if (intervals.includes(4)) return intervals.includes(10) ? DOM : MAJ;
  if (!intervals.includes(3)) return DOM;
  return intervals.includes(6) && !intervals.includes(7) ? DIM : MIN;
}

const mod = (n: number): number => ((n % 12) + 12) % 12;
const log = (x: number): number => (x > 0 ? 10 * Math.log(x) : -Infinity);
/** Part des fois où l'accord change en arrivant sur chaque temps de la mesure, dans les morceaux du jeu. */
const MOVES: Readonly<Record<number, readonly number[]>> = { 2: [0.68, 0.35], 3: [0.78, 0, 0], 4: [0.8, 0, 0.38, 0], 5: [0.8, 0, 0, 0.4, 0] };
/** Poids de la mélodie, du ton et de l'enchaînement. Seule, la mélodie en dit moins : le ton compte davantage. */
const ALONE = { melody: 1.6, key: 0.7, next: 0.7 };
const ACCOMPANIED = { melody: 1, key: 0.3, next: 0.6 };
const BASS_WEIGHT = 2;
/** Un air est en majeur, sauf si le mineur l'explique nettement mieux. */
const MINOR_PRICE = 10;

export interface Bars {
  /** Temps par mesure. */
  readonly beats: number;
  /** Nombre de mesures. */
  readonly count: number;
  /** Armure réelle. */
  readonly fifths: number;
}

interface Heard {
  /** Temps passé sur chaque note, temps par temps : par la mélodie, la basse et le reste. */
  readonly rows: readonly (readonly (readonly number[])[])[];
  /** Les accords les plus probables si le morceau est dans ce ton. */
  path(fifths: number): { readonly score: number; readonly minor: boolean; readonly chords: readonly number[] };
}

function listen(melody: readonly HeardNote[], band: readonly HeardNote[], { beats, count }: Omit<Bars, "fifths">): Heard {
  const all = beats * count;
  const table = (): number[][] => Array.from({ length: all }, () => Array<number>(12).fill(0));
  const [sung, low, high] = [table(), table(), table()];
  const share = (n: HeardNote, beat: number): number => (Math.min(n.end, (beat + 1) * TICKS) - Math.max(n.at, beat * TICKS)) / TICKS;
  const each = (notes: readonly HeardNote[], run: (n: HeardNote, beat: number) => void): void => {
    for (const n of notes) for (let b = Math.max(0, Math.floor(n.at / TICKS)); b < all && b * TICKS < n.end; b++) if (share(n, b) > 0) run(n, b);
  };
  const lowest = Array<number>(all).fill(BASS_BELOW);
  each(melody, (n, b) => { sung[b]![mod(n.midi)]! += share(n, b); });
  each(band, (n, b) => { lowest[b] = Math.min(lowest[b]!, n.midi); });
  each(band, (n, b) => { (n.midi === lowest[b] && n.midi < BASS_BELOW ? low : high)[b]![mod(n.midi)]! += share(n, b); });
  const total = (rows: number[][]): number => rows.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);
  const weights = total(low) + total(high) > total(sung) / 2 ? ACCOMPANIED : ALONE;

  /** À quel point chaque accord va avec ce qu'on entend sur ce temps. */
  const fit = sung.map((_, b) => Array.from({ length: CHORDS }, (_, chord) => {
    const [root, family] = [Math.floor(chord / FAMILIES), chord % FAMILIES];
    let sum = 0;
    for (let pc = 0; pc < 12; pc++) {
      const i = mod(pc - root);
      sum += weights.melody * sung[b]![pc]! * MELODY[family]![i]! + BASS_WEIGHT * low[b]![pc]! * BASS[family]![i]! + high[b]![pc]! * BAND[family]![i]!;
    }
    return sum;
  }));
  const silent = Array.from({ length: count }, (_, i) => fit.slice(i * beats, (i + 1) * beats).every((row) => row.every((x) => x === 0)));

  /** Pour chaque accord où l'on va, ce que vaut chaque accord d'où l'on vient. */
  const links = new Float64Array(CHORDS * CHORDS).map((_, i) => {
    const [to, from] = [Math.floor(i / CHORDS), i % CHORDS];
    return to === from ? -Infinity : weights.next * NEXT[from % FAMILIES]![mod(Math.floor(to / FAMILIES) - Math.floor(from / FAMILIES)) * FAMILIES + (to % FAMILIES)]!;
  });
  function bestPath(tonic: number, mode: typeof MAJOR): { score: number; chords: number[] } {
    const inKey = Array.from({ length: CHORDS }, (_, c) => weights.key * mode[mod(Math.floor(c / FAMILIES) - tonic)]![c % FAMILIES]!);
    let score = Float64Array.from(inKey, (x, c) => x + (fit[0]?.[c] ?? 0));
    const cameFrom: Uint8Array[] = [];
    for (let b = 1; b < all; b++) {
      const moves = silent[Math.floor(b / beats)] ? 0 : (MOVES[beats]?.[b % beats] ?? (b % beats === 0 ? 0.8 : 0));
      const [stay, go] = [log(1 - moves), log(moves / (CHORDS - 1))];
      const [now, from] = [new Float64Array(CHORDS), new Uint8Array(CHORDS)];
      for (let to = 0; to < CHORDS; to++) {
        let [top, source] = [score[to]! + stay, to];
        if (moves > 0) {
          const gain = go + inKey[to]!;
          for (let c = 0, i = to * CHORDS; c < CHORDS; c++, i++) {
            const other = score[c]! + gain + links[i]!;
            if (other > top) { top = other; source = c; }
          }
        }
        from[to] = source;
        now[to] = top + fit[b]![to]!;
      }
      cameFrom.push(from);
      score = now;
    }
    const top = Math.max(...score);
    let at = score.indexOf(top);
    const chords = [at];
    for (const from of cameFrom.reverse()) chords.push((at = from[at]!));
    return { score: top, chords: chords.reverse() };
  }
  return {
    rows: [sung, low, high],
    path: (fifths) => {
      const [major, minor] = [bestPath(mod(fifths * 7), MAJOR), bestPath(mod(fifths * 7), MINOR)];
      return minor.score - MINOR_PRICE > major.score ? { ...minor, score: minor.score - MINOR_PRICE, minor: true } : { ...major, minor: false };
    },
  };
}

/** Le ton où les accords s'enchaînent le mieux, parmi ces armures ou toutes. À égalité, la première. */
export function findKey(melody: readonly HeardNote[], band: readonly HeardNote[], bars: Omit<Bars, "fifths">, among: readonly number[] = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, 6]): { fifths: number; minor: boolean } {
  const heard = listen(melody, band, bars);
  const { fifths, minor } = among.map((f) => ({ fifths: f, ...heard.path(f) })).reduce((a, b) => (b.score > a.score ? b : a));
  return { fifths, minor };
}

/** L'accord de chaque temps, comme les lit `parseChords`. */
export function findChords(melody: readonly HeardNote[], band: readonly HeardNote[], bars: Bars): string[] {
  const { fifths } = bars;
  const { rows, path } = listen(melody, band, bars);
  const best = path(fifths);
  const all = best.chords.length;

  // Un accord garde le même nom aussi longtemps qu'il dure.
  const names: string[] = [];
  for (let b = 0; b < all;) {
    const chord = best.chords[b]!;
    let to = b + 1;
    while (to < all && best.chords[to] === chord) to++;
    const root = Math.floor(chord / FAMILIES);
    const heard = (interval: number): number => rows.reduce((sum, table) => sum + table.slice(b, to).reduce((s, row) => s + row[mod(root + interval)]!, 0), 0);
    names.push(...Array<string>(to - b).fill(spell(placeOfPc(root, fifths), -6, 6) + quality(chord % FAMILIES, mod(root - fifths * 7), heard)));
    b = to;
  }
  return names;

  function quality(family: number, degree: number, heard: (interval: number) => number): string {
    if (family === DOM) return "7";
    if (family === MIN) return best.minor && degree === 9 ? "m" : "m7";
    if (family === DIM) return heard(9) > heard(10) || (heard(9) === heard(10) && ![2, 6, 11].includes(degree)) ? "dim7" : "m7b5";
    return "";
  }
}
