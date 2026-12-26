/** Le réglage au micro : on joue un sol, et on le tient. Sa hauteur dit quel instrument c'est, et comment il est accordé. */
import type { InstrumentId } from "./instruments";
import { median, MOST_CENTS, tunedBy, TUNING_NOTE, type RealInstrument } from "./real";

/** Il faut entendre la note, pas seulement passer dessus. En secondes. */
const HOLD = 0.6;
/** Au-delà, les hauteurs plus anciennes ne comptent plus. */
const WINDOW = 0.9;
/** Un trou plus court que ça n'arrête pas la note. */
const GAP = 0.12;
/** Écart d'une même note, en demi-tons : le vibrato. */
const SAME = 0.45;

export class Tuner {
  readonly #family: InstrumentId;
  #heard: { readonly midi: number; readonly at: number }[] = [];
  /** Une note tenue, mais ce n'est pas un sol : sa hauteur réelle, avec ses centièmes. */
  other: number | undefined;

  constructor(family: InstrumentId) {
    this.#family = family;
  }

  /** Ce qu'on entend à l'instant `at`. Rend l'instrument dès que son sol tient. */
  hear(midi: number | undefined, at: number): { readonly real: RealInstrument; readonly cents: number } | undefined {
    const last = this.#heard.at(-1);
    if (last && at - last.at > GAP) this.#restart();
    if (midi === undefined) return undefined;
    if (last && Math.abs(midi - median(this.#heard.map((h) => h.midi))) > SAME) this.#restart();
    this.#heard.push({ midi, at });
    while (at - this.#heard[0]!.at > WINDOW) this.#heard.shift();
    if (at - this.#heard[0]!.at < HOLD) return undefined;
    const steady = median(this.#heard.map((h) => h.midi));
    const real = tunedBy(this.#family, steady);
    this.other = real ? undefined : steady;
    return real && { real, cents: Math.max(-MOST_CENTS, Math.min(MOST_CENTS, Math.round((steady - TUNING_NOTE - real.player.transposition) * 100))) };
  }

  #restart(): void {
    this.#heard = [];
    this.other = undefined;
  }
}
