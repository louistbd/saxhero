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
