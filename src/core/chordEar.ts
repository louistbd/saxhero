/**
 * Les accords d'un enregistrement, à l'oreille. Temps par temps, ce qui sonne dans chaque registre est comparé à ce que le jeu a appris
 * de chaque famille d'accords ; puis on garde la suite la plus probable d'un bout à l'autre. Elle se trompe parfois : l'écran le dit.
 */
import { BIAS, MOVES, NEXT, WEIGHTS } from "./chordEar.data";
import { SLOW, TONES } from "./ear";
import { spell } from "./spelling";

const [DOM, MIN, DIM] = [1, 2, 3] as const;
const FAMILIES = 4;
/** Un accord : sa fondamentale fois quatre, plus sa famille. */
const CHORDS = 12 * FAMILIES;
const REGISTERS = TONES / 12;
/** Un silence ne se gonfle pas : on ajoute à chaque temps cette part du niveau moyen avant de le ramener à un. */
const QUIET = 0.1;
/** Dans le milieu, part de la septième mineure à partir de laquelle elle fait partie de l'accord. */
const SEVENTH = 0.13;
const MIDDLE = 2;

const mod = (n: number): number => ((n % 12) + 12) % 12;
/** Ce que chaque accord d'arrivée vaut depuis chaque accord de départ. */
const LINKS = Float64Array.from({ length: CHORDS * CHORDS }, (_, i) => {
  const [to, from] = [Math.floor(i / CHORDS), i % CHORDS];
  return NEXT[from % FAMILIES]![mod(Math.floor(to / FAMILIES) - Math.floor(from / FAMILIES)) * FAMILIES + (to % FAMILIES)]! / 100;
});

/** Ce qu'on entend entre chaque temps et le suivant, registre par registre. Rien en dehors du son. */
function meansOf(tones: Float32Array, times: readonly number[]): Float64Array[] {
  const frames = tones.length / TONES;
  return times.slice(0, -1).map((at, i) => {
    const from = Math.max(0, Math.round(at * SLOW)), to = Math.min(frames, Math.max(from + 1, Math.round(times[i + 1]! * SLOW)));
    const mean = new Float64Array(TONES);
    for (let t = from; t < to; t++) for (let k = 0; k < TONES; k++) mean[k]! += tones[t * TONES + k]! / (to - from);
    return mean;
  });
}

/** Ramène chaque registre de chaque temps au même niveau : ce qui compte, c'est quelles notes y sonnent le plus. Une seconde fois au carré. */
function evened(means: readonly Float64Array[]): Float64Array[] {
  const out = means.map(() => new Float64Array(2 * TONES));
  for (const power of [1, 2]) for (let r = 0; r < REGISTERS; r++) {
    const sums = means.map((m) => { let s = 0; for (let k = r * 12; k < r * 12 + 12; k++) s += m[k]! ** power; return s; });
    const usual = sums.reduce((a, b) => a + b, 0) / Math.max(1, sums.filter((s) => s > 0).length);
    means.forEach((m, i) => {
      if (sums[i] === 0) return;
      for (let k = 0; k < 12; k++) out[i]![(power - 1) * TONES + r * 12 + k] = m[r * 12 + k]! ** power / (sums[i]! + QUIET * usual);
    });
  }
  return out;
}

/** À quel point chaque accord explique ce temps. */
function fitOf(even: Float64Array): Float64Array {
  return Float64Array.from({ length: CHORDS }, (_, chord) => {
    const root = Math.floor(chord / FAMILIES), family = chord % FAMILIES;
    let sum = BIAS[family]!;
    WEIGHTS[family]!.forEach((row, voice) => { for (let i = 0; i < 12; i++) sum += even[voice * 12 + ((root + i) % 12)]! * row[i]!; });
    return sum / 100;
  });
}

/** La suite d'accords la plus probable. Hors du son, l'accord voisin dure. */
function likeliest(fits: readonly (Float64Array | undefined)[], beats: 3 | 4): number[] {
  let score = fits[0] ?? new Float64Array(CHORDS);
  const cameFrom = fits.slice(1).map((fit, i) => {
    const move = MOVES[beats][(i + 1) % beats]! / 1000;
    const [stay, go] = [Math.log(1 - move), Math.log(move)];
    const [now, from] = [new Float64Array(CHORDS), new Uint8Array(CHORDS)];
    for (let to = 0; to < CHORDS; to++) {
      let [top, source] = [score[to]! + stay, to];
      if (fit) for (let c = 0; c < CHORDS; c++) {
        const other = score[c]! + go + LINKS[to * CHORDS + c]!;
        if (c !== to && other > top) { top = other; source = c; }
      }
      from[to] = source;
      now[to] = top + (fit?.[to] ?? 0);
    }
    score = now;
    return from;
  });
  let at = score.indexOf(Math.max(...score));
  const path = [at];
  for (const from of cameFrom.reverse()) path.push((at = from[at]!));
  return path.reverse();
}

/**
 * L'accord de chaque temps, comme les lit `parseChords`, en sons réels. `times` : l'instant de chaque temps, plus la fin du dernier ; le premier
 * ouvre une mesure. Rien si rien ne sonne.
 */
export function chordsHeard(tones: Float32Array, times: readonly number[], beats: 3 | 4): readonly string[] | undefined {
  const means = meansOf(tones, times);
  const sounds = means.map((m) => m.some((v) => v > 0));
  if (!sounds.includes(true)) return undefined;
  const path = likeliest(evened(means).map((even, i) => (sounds[i] ? fitOf(even) : undefined)), beats);
  // Un accord garde le même nom aussi longtemps qu'il dure.
  const names: string[] = [];
  for (let from = 0; from < path.length;) {
    const chord = path[from]!, root = Math.floor(chord / FAMILIES);
    let to = from + 1;
    while (to < path.length && path[to] === chord) to++;
    const heard = (interval: number): number => means.slice(from, to).reduce((s, m) => s + m[MIDDLE * 12 + ((root + interval) % 12)]!, 0);
    const family = chord % FAMILIES;
    // Un accord diminué mène le plus souvent un demi-ton plus haut : fa♯, do♯, sol♯. Pour les autres, le ton du morceau choisira.
    const name = family === DIM ? spell((root * 7) % 12, -3, 8) : spell((root * 7) % 12, -6, 5);
    names.push(...Array<string>(to - from).fill(name + quality(family, heard)));
    from = to;
  }
  return names;
}

function quality(family: number, heard: (interval: number) => number): string {
  if (family === DOM) return "7";
  if (family === MIN) return heard(10) > SEVENTH * (heard(0) + heard(3) + heard(4) + heard(7)) ? "m7" : "m";
  if (family === DIM) return heard(9) > heard(10) ? "dim7" : "m7b5";
  return "";
}
