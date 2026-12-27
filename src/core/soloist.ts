/**
 * Le soliste du souffle automatique. Les doigts choisissent la note ; lui la joue comme un musicien :
 * une attaque par note, sur le temps, sans les hauteurs de passage que font des doigts qui bougent.
 */
import { plays, type PlayerState } from "./judge";
import type { TimedNote } from "./notation";

/** Ce que le sax doit jouer. `breath` 0 = silence ; un nouveau numéro = nouvelle attaque. */
export interface Sounding {
  readonly breath: number;
  readonly pitch: number;
  /** Durée prévue de la note, en secondes, au moment de l'attaque. */
  readonly seconds?: number;
  /** Le mauvais doigté est vraiment posé : c'est un canard. */
  readonly wrong?: boolean;
}

/** Des doigts qui viennent de bouger n'ont pas encore choisi. */
export const SETTLE = 0.07;
/** On attend les doigts en retard, sans rien jouer de faux. */
const WAIT = 0.12;
/** On peut préparer les doigts suivants pendant la fin d'une note, sans la couper. */
const PREPARE = 0.22;
/** Silence avant de répéter la même note. */
const TONGUE = 0.05;
/** En dessous, deux notes qui se suivent sont liées. */
const QUICK = 0.3;
const WRONG = 100_000;

export class Soloist {
  readonly #notes: readonly TimedNote[];
  readonly #patience: number;
  #i = 0;
  /** Rang de la note qui sonne juste, ou -1. */
  #playing = -1;
  #hands: PlayerState = { breath: 0, pitch: -1 };
  #movedAt = -Infinity;
  #wrongs = 0;
  #wrongPitch: number | undefined;
  readonly #breaths: number[] = [];

  /** `patience` : le temps laissé à des doigts encore sur la note d'avant, avant de la faire entendre comme une fausse note. */
  constructor(notes: readonly TimedNote[], patience = WAIT) {
    this.#notes = notes;
    this.#patience = patience;
    notes.forEach((n, i) => {
      const p = notes[i - 1];
      const slurred = p && p.midi !== n.midi && n.start - p.end < 0.01 && n.end - n.start < QUICK && p.end - p.start < QUICK;
      this.#breaths.push(slurred ? this.#breaths[i - 1]! : i + 1);
    });
  }

  /** À appeler à chaque image et à chaque geste, dans l'ordre du temps. `open` : aucun doigt posé. */
  at(t: number, hands: PlayerState, open: boolean): Sounding {
    const { pitch, beyond } = hands;
    if (pitch !== this.#hands.pitch || beyond !== this.#hands.beyond) this.#movedAt = t;
    this.#hands = hands;
    while (this.#i + 1 < this.#notes.length && this.#notes[this.#i + 1]!.start <= t) this.#i++;
    const note = this.#notes[this.#i];
    if (!note || t < note.start || t >= this.#endOf(this.#i)) return this.#silent(pitch);

    if (plays(hands, note.midi)) return this.#right(this.#i);
    const before = this.#notes[this.#i - 1];
    const moving = t - this.#movedAt < SETTLE;
    if (this.#playing === this.#i) {
      if (moving || note.end - t < PREPARE) return this.#right(this.#i);
    } else if (t - note.start < (before && plays(hands, before.midi) ? this.#patience : WAIT) || moving) {
      // La note d'avant se prolonge un peu, comme chez un musicien qui prend son temps.
      const held = before && this.#playing === this.#i - 1 && before.midi !== note.midi && note.start - before.end < 0.01;
      return held && t - note.start < WAIT ? this.#right(this.#i - 1) : { breath: 0, pitch };
    }
    // Les mains levées se taisent : sur un vrai sax aussi, on ne souffle pas sans préparer ses doigts.
    if (open) return this.#silent(pitch);
    this.#playing = -1;
    if (this.#wrongPitch !== pitch) {
      this.#wrongPitch = pitch;
      this.#wrongs++;
    }
    return { breath: WRONG + this.#wrongs, pitch, wrong: true };
  }

  #endOf(i: number): number {
    const n = this.#notes[i]!;
    const next = this.#notes[i + 1];
    const repeated = next && next.midi === n.midi && next.start - n.end < 0.01;
    return n.end - (repeated ? Math.min(TONGUE, (n.end - n.start) / 3) : 0);
  }
  #right(i: number): Sounding {
    this.#playing = i;
    this.#wrongPitch = undefined;
    const n = this.#notes[i]!;
    return { breath: this.#breaths[i]!, pitch: n.midi, seconds: n.end - n.start };
  }
  #silent(pitch: number): Sounding {
    this.#playing = -1;
    this.#wrongPitch = undefined;
    return { breath: 0, pitch };
  }
}
