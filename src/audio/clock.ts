/** Heure du contexte audio qu'on entend à un instant donné. Sans navigateur, donc testable. */

export interface ClockReading {
  /** `ctx.currentTime`. */
  readonly currentTime: number;
  /** Latence de sortie, en secondes. */
  readonly latency: number;
  /** `performance.now()` au moment de la lecture. */
  readonly now: number;
  /** `ctx.getOutputTimestamp()`, s'il existe. */
  readonly stamp: AudioTimestamp | undefined;
}

export function heardTime({ currentTime, latency, now, stamp }: ClockReading, ms: number): number {
  const estimate = currentTime - latency + (ms - now) / 1000;
  if (!stamp?.contextTime || !stamp.performanceTime) return estimate;
  const measured = stamp.contextTime + (ms - stamp.performanceTime) / 1000;
  // Firefox oublie la latence de sortie dans ce repère : il est alors en avance d'autant.
  if (measured - estimate > latency / 2) return estimate;
  // Certains navigateurs renvoient un repère périmé juste après une reprise.
  return Math.abs(measured - estimate) < 0.5 ? measured : estimate;
}

/** Au-delà de cet écart, en secondes, ce n'est plus un à-coup : le son s'est arrêté ou a repris. */
const BREAK = 0.06;
/** Temps pour absorber un écart, en secondes. */
const EASE = 0.5;

/**
 * L'heure entendue, telle qu'on la montre. Le son avance par paquets de quelques millisecondes et le navigateur le date
 * à peu près, alors que l'écran avance régulièrement : sans cela, la partition tremblerait en défilant.
 * On retient l'écart entre les deux et on ne le corrige que doucement.
 */
export class SteadyClock {
  #offset = NaN;
  #before = 0;

  /** `frameMs` : l'heure de l'image, celle que donne `requestAnimationFrame`. */
  at(heard: number, frameMs: number): number {
    const offset = heard - frameMs / 1000;
    const elapsed = Math.max(0, frameMs - this.#before) / 1000;
    this.#before = frameMs;
    if (Math.abs(offset - this.#offset) < BREAK) this.#offset += (offset - this.#offset) * (1 - Math.exp(-elapsed / EASE));
    else this.#offset = offset;
    return frameMs / 1000 + this.#offset;
  }
}
