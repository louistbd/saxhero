/** Le vrai instrument du joueur, branché au jeu : à chaque image, on lit le micro, et chaque note entendue devient un geste daté. */
import type { Microphone } from "../audio/micro";
import type { AudioEngine } from "../audio/types";
import { median, REALS, type Real } from "../core/real";
import { Ears } from "../input/ears";
import type { Hands } from "./run";

/** Le retard des écouteurs se juge sur tant d'images : une lecture seule tremble de quelques millisecondes, et celles du démarrage sont parfois absurdes. */
const STEADY = 200;

export class RealHands {
  readonly real: Real;
  /** Les notes écrites que l'écran attend en ce moment. */
  awaits: () => readonly number[] = () => [];
  readonly #audio: AudioEngine;
  readonly #microphone: Microphone;
  readonly #ears: Ears;
  readonly #onGesture: (performanceMs: number) => void;
  readonly #onLost: () => void;
  #lost = false;
  /** Retard de ce qu'on entend sur l'horloge audio, tel que le navigateur l'a donné aux dernières images. */
  readonly #delays: number[] = [];

  constructor(audio: AudioEngine, microphone: Microphone, real: Real, onGesture: (performanceMs: number) => void, onLost: () => void) {
    this.#audio = audio;
    this.#microphone = microphone;
    this.real = real;
    this.#ears = new Ears(microphone.rate, REALS[real.id], real.cents);
    this.#onGesture = onGesture;
    this.#onLost = onLost;
  }

  /** Ce que joue le joueur en ce moment. */
  get hands(): Hands {
    return this.#ears.hands;
  }

  /** Pour l'accordeur : la note réelle du moment avec ses centièmes, si elle est claire. */
  get tuning(): number | undefined {
    return this.#ears.tuning;
  }

  /** À appeler à chaque image. `now` : `performance.now()`. */
  listen(now: number): void {
    if (this.#lost) return;
    if (!this.#microphone.open) {
      this.#lost = true;
      this.#onLost();
      return;
    }
    const heard = this.#audio.heardAt(now);
    this.#delays.push(this.#audio.clock() - heard);
    if (this.#delays.length > STEADY) this.#delays.shift();
    const sound = this.#microphone.next();
    if (!sound) return;
    this.#ears.await(this.awaits());
    // Ce que le micro entend maintenant, le joueur l'a joué un tour plus tôt.
    const loop = this.real.lag + median(this.#delays);
    for (const { at } of this.#ears.hear(sound)) this.#onGesture(now + (at - loop - heard) * 1000);
  }

  /** Rend le micro, encore ouvert. */
  stop(): Microphone {
    this.#lost = true;
    return this.#microphone;
  }
}
