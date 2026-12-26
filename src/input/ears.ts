/** Le vrai instrument du joueur, au micro : ce qu'on entend, rendu comme des mains. Le reste du jeu ne voit pas la différence avec le clavier. */
import type { MicroSound } from "../audio/micro";
import { usualFingering } from "../core/instruments";
import type { Fingering } from "../core/keys";
import { LiveEar } from "../core/live";
import { TUNING_NOTE, type RealInstrument } from "../core/real";
import type { TakeHands } from "../core/take";

const NONE: Fingering = new Set();

export class Ears {
  /** Ce que joue le joueur en ce moment : la note écrite, et son doigté habituel. Avant sa première note, celle qui l'a accordé. */
  hands: Omit<TakeHands, "at"> = { state: { breath: 0, pitch: TUNING_NOTE }, keys: NONE };
  readonly real: RealInstrument;
  readonly #rate: number;
  readonly #cents: number;
  #ear: LiveEar;
  /** Échantillons donnés à l'oreille. */
  #given = 0;
  /** Souffles comptés avant que du son se perde : deux souffles n'ont jamais le même numéro. */
  #breaths = 0;
  #last = 0;

  /** `cents` : l'accord de son instrument, en centièmes de demi-ton. */
  constructor(rate: number, real: RealInstrument, cents = 0) {
    this.#rate = rate;
    this.real = real;
    this.#cents = cents;
    this.#ear = this.#fresh();
  }

  /** Les notes écrites que le jeu attend en ce moment. Elles aident dans le doute, rien de plus. */
  await(notes: readonly number[]): void {
    this.#ear.hopes = notes.map((midi) => midi + this.real.player.transposition);
  }

  /** Pour l'accordeur : la note réelle du moment avec ses centièmes, si elle est claire. */
  get tuning(): number | undefined {
    return this.#ear.now.midi;
  }

  /** La suite du son. Rend les gestes dans l'ordre, chacun avec l'heure du contexte audio où le micro l'a entendu. */
  hear({ samples, at, cut }: MicroSound): TakeHands[] {
    if (cut) {
      const { hopes } = this.#ear;
      this.#ear = this.#fresh();
      this.#ear.hopes = hopes;
      this.#given = 0;
      this.#breaths = this.#last;
      return this.hands.state.breath ? [this.#gesture(at, 0, this.hands.state.pitch)] : [];
    }
    const start = at - this.#given / this.#rate;
    this.#given += samples.length;
    return this.#ear.hear(samples).map((h) => this.#gesture(start + h.at, h.breath && this.#breaths + h.breath, h.pitch - this.real.player.transposition));
  }

  #fresh(): LiveEar {
    const { lowest, highest, transposition } = this.real.player;
    return new LiveEar(this.#rate, { lowest: lowest + transposition, highest: highest + transposition }, { cents: this.#cents });
  }

  #gesture(at: number, breath: number, pitch: number): TakeHands {
    this.#last = Math.max(this.#last, breath);
    const { player } = this.real;
    // Un vrai saxophone monte plus haut que nos doigtés.
    const known = pitch >= player.lowest && pitch <= player.highest;
    this.hands = { state: { breath, pitch }, keys: breath && known ? usualFingering(player, pitch) : NONE };
    return { at, ...this.hands };
  }
}
