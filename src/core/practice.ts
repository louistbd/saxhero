/** Aide au joueur : le mode Apprendre, où le morceau attend. */
import { plays, type PlayerState } from "./judge";
import type { TimedNote } from "./notation";

/** « admise » : un clavier plein ne peut pas dire si la note est juste, et on croit le joueur. */
export type GuideResult = "juste" | "admise" | "fausse" | "attend";

/** Clavier plein : les doigts sont posés, et plus en train d'arriver. */
const SETTLED = 0.07;
/** Aucune touche n'avait à paraître : le temps de faire le geste qu'on ne verra pas. */
const UNSEEN = 0.4;
/** Un vrai essai, et pas des doigts de passage. */
const TRY = 0.3;
/** Sans bouger aussi longtemps, le joueur fait ce qu'on lui demande : on ne le bloque pas davantage. */
const LONG = 5;

/** Mode Apprendre : le morceau attend la bonne note, puis passe à la suivante. */
export class WaitingGuide {
  index = 0;
  readonly #notes: readonly TimedNote[];
  readonly #auto: boolean;
  #usedBreath = 0;
  /** Depuis quand cette note est attendue, et depuis quand on l'écoute. */
  #arrivedAt = -Infinity;
  #readyAt = -Infinity;
  #hands: PlayerState | undefined;
  #movedAt = -Infinity;
  /** Clavier plein : un essai est posé, puis relevé. */
  #tries: "aucun" | "posé" | "relevé" = "aucun";

  constructor(notes: readonly TimedNote[], options: { readonly autoBreath: boolean }) {
    this.#notes = notes;
    this.#auto = options.autoBreath;
  }

  get done(): boolean {
    return this.index >= this.#notes.length;
  }

  /** `now` est en secondes réelles : le morceau, lui, ne bouge pas. À rappeler à chaque image. */
  input(now: number, state: PlayerState): GuideResult {
    if (state.pitch !== this.#hands?.pitch || state.beyond !== this.#hands.beyond) this.#movedAt = now;
    this.#hands = state;
    const note = this.#notes[this.index];
    if (!note || now < this.#readyAt) return "attend";
    if (!this.#auto && state.breath === 0) return "attend";
    if (!plays(state, note.midi)) {
      if (this.#tries === "posé") this.#tries = "relevé";
      return "fausse";
    }
    // Les mêmes doigts viennent de jouer la note d'avant : il faut souffler à nouveau.
    const previous = this.#notes[this.index - 1];
    if (!this.#auto && previous && plays(state, previous.midi) && state.breath === this.#usedBreath) return "attend";
    const unsure = !!state.beyond?.includes(note.midi) && previous?.midi !== note.midi;
    if (unsure && !this.#believes(now, !!state.narrow)) return "attend";
    this.#usedBreath = state.breath;
    this.index++;
    this.#arrivedAt = now;
    this.#tries = "aucun";
    // Avec le souffle automatique, une note répétée doit s'entendre avant la suivante.
    this.#readyAt = now + (this.#auto ? Math.min(0.6, Math.max(0.2, note.end - note.start)) : 0.03);
    return unsure && !state.narrow ? "admise" : "juste";
  }

  /** Un orchestre joue avec le joueur. Au souffle automatique, la même note ne se rejoue pas avant cette heure : aucun geste ne la redemande. */
  hold(until: number): void {
    const note = this.#notes[this.index];
    if (this.#auto && note?.midi === this.#notes[this.index - 1]?.midi) this.#readyAt = Math.max(this.#readyAt, until);
  }

  /** Le clavier est plein, et cette note demande une touche de plus : a-t-on assez attendu ? */
  #believes(now: number, narrow: boolean): boolean {
    const settled = now - this.#movedAt >= SETTLED;
    const still = now - Math.max(this.#movedAt, this.#readyAt);
    // On sait qu'il ne dira rien de plus : inutile de faire attendre.
    if (narrow) return this.#movedAt > this.#arrivedAt ? settled : still >= UNSEEN;
    // Sinon il manque peut-être vraiment une touche. Relever ses doigts et les reposer, c'est dire qu'on y est.
    if (this.#tries === "relevé") return settled;
    if (still >= TRY) this.#tries = "posé";
    return still >= LONG;
  }
}
