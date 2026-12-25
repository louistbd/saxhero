/** Aide au joueur : le mode Apprendre, où le morceau attend. */
import { plays, type PlayerState } from "./judge";
import type { TimedNote } from "./notation";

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
    if (!plays(state, note.midi)) return "fausse";
    // Les mêmes doigts viennent de jouer la note d'avant : il faut souffler à nouveau.
    const previous = this.#notes[this.index - 1];
    if (!this.#auto && previous && plays(state, previous.midi) && state.breath === this.#usedBreath) return "attend";
    this.#usedBreath = state.breath;
    this.index++;
    // Avec le souffle automatique, une note répétée doit s'entendre avant la suivante.
    this.#readyAt = now + (this.#auto ? Math.min(0.6, Math.max(0.2, note.end - note.start)) : 0.03);
    return "juste";
  }
}
