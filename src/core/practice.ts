/** Aides au joueur : souffle automatique et mode Apprendre. */
import type { PlayerState } from "./judge";
import type { TimedNote } from "./notation";

/** Petite coupure avant de répéter la même note, comme un coup de langue. */
const TONGUE_GAP = 0.035;

/**
 * Souffle du mode débutant à l'instant t : 0 = silence, sinon un numéro de souffle.
 * Deux notes différentes qui se touchent partagent le même souffle.
 */
export function autoBreathAt(notes: readonly TimedNote[], t: number): number {
  let breath = 0;
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i]!;
    if (n.start > t) return 0;
    const prev = notes[i - 1];
    if (!prev || prev.midi === n.midi || n.start - prev.end > 0.01) breath = i + 1;
    const next = notes[i + 1];
    const repeated = next !== undefined && next.midi === n.midi && next.start - n.end <= 0.01;
    if (t < n.end - (repeated ? Math.min(TONGUE_GAP, (n.end - n.start) / 3) : 0)) return breath;
    if (next && t < next.start) return 0;
  }
  return 0;
}

export type GuideResult = "juste" | "fausse" | "attend";

/** Mode Apprendre : le morceau attend la bonne note, puis passe à la suivante. */
export class WaitingGuide {
  index = 0;
  readonly #notes: readonly TimedNote[];
  readonly #auto: boolean;
  #usedBreath = 0;
  #readyAt = -Infinity;

  constructor(notes: readonly TimedNote[], options: { readonly autoBreath: boolean }) {
    this.#notes = notes;
    this.#auto = options.autoBreath;
  }

  get done(): boolean {
    return this.index >= this.#notes.length;
  }

  /** `now` est en secondes réelles : le morceau, lui, ne bouge pas. À rappeler à chaque image. */
  input(now: number, state: PlayerState): GuideResult {
    const note = this.#notes[this.index];
    if (!note || now < this.#readyAt) return "attend";
    if (!this.#auto && state.breath === 0) return "attend";
    if (state.pitch !== note.midi) return "fausse";
    const previous = this.#notes[this.index - 1];
    if (!this.#auto && previous?.midi === note.midi && state.breath === this.#usedBreath) return "attend";
    this.#usedBreath = state.breath;
    this.index++;
    // Avec le souffle automatique, une note répétée doit s'entendre avant la suivante.
    this.#readyAt = now + (this.#auto ? Math.min(0.6, Math.max(0.2, note.end - note.start)) : 0.03);
    return "juste";
  }
}
