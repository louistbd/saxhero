/** Hauteurs et noms de notes. Un numéro MIDI « écrit » est celui que lit le saxophoniste. */

/** L'alto est en mi♭ : le son réel est 9 demi-tons sous la note écrite. */
export const ALTO_TRANSPOSITION = -9;

export const writtenToConcert = (written: number): number => written + ALTO_TRANSPOSITION;

/** Étendue de l'alto en notes écrites : du si♭ grave au fa♯ aigu. */
export const LOWEST_WRITTEN = 58;
export const HIGHEST_WRITTEN = 90;

export type Step = "C" | "D" | "E" | "F" | "G" | "A" | "B";
export type Alter = -1 | 0 | 1;

/** Une hauteur avec son orthographe : fa♯ et sol♭ sonnent pareil mais ne s'écrivent pas pareil. */
export interface Pitch {
  readonly step: Step;
  readonly alter: Alter;
  /** Octave scientifique : do central = 4. */
  readonly octave: number;
}

export const STEPS: readonly Step[] = ["C", "D", "E", "F", "G", "A", "B"];
const SEMITONES: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FRENCH: Record<Step, string> = { C: "do", D: "ré", E: "mi", F: "fa", G: "sol", A: "la", B: "si" };
const ALTER_SIGN: Record<Alter, string> = { [-1]: "♭", 0: "", 1: "♯" };

export const pitchToMidi = (p: Pitch): number => 12 * (p.octave + 1) + SEMITONES[p.step] + p.alter;

/** Position sur la portée : nombre de degrés depuis do0. Deux degrés voisins diffèrent de 1. */
export const staffDegree = (p: Pitch): number => p.octave * 7 + STEPS.indexOf(p.step);

/** « F#5 », « Bb4 », « C5 ». */
export function parsePitch(text: string): Pitch {
  const m = /^([A-G])([#b]?)(\d)$/.exec(text);
  if (!m) throw new Error(`Hauteur illisible : « ${text} »`);
  return {
    step: m[1] as Step,
    alter: m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0,
    octave: Number(m[3]),
  };
}

/** L'inverse de `parsePitch`. */
export const pitchText = (p: Pitch): string => `${p.step}${p.alter === 1 ? "#" : p.alter === -1 ? "b" : ""}${p.octave}`;

const SHARP_SPELLING: readonly (readonly [Step, Alter])[] = [
  ["C", 0], ["C", 1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
  ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["B", -1], ["B", 0],
];

/** Orthographe habituelle du sax : do♯, mi♭, fa♯, sol♯, si♭. */
export function midiToPitch(midi: number): Pitch {
  const [step, alter] = SHARP_SPELLING[((midi % 12) + 12) % 12]!;
  return { step, alter, octave: Math.floor(midi / 12) - 1 };
}

export const frenchName = (p: Pitch): string => FRENCH[p.step] + ALTER_SIGN[p.alter];
export const frenchNameOfMidi = (midi: number): string => frenchName(midiToPitch(midi));

/**
 * Registre en clair, d'un si♭ au la suivant : deux notes de même nom n'ont jamais le même registre
 * (do♯ grave, do♯ médium, do♯ aigu), comme dans la conception.
 */
export type Register = "grave" | "médium" | "aigu";
export function registerName(midi: number): Register {
  if (midi < 70) return "grave";
  if (midi < 82) return "médium";
  return "aigu";
}
