/** Salles calculées. Fonctions pures : mêmes paramètres, mêmes échantillons. */

/** Hasard reproductible entre 0 et 1 (mulberry32). */
export function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Une salle : durée de la traîne en secondes, et clarté de ce qui reste à la fin (0 à 1). */
export interface RoomShape {
  readonly decay: number;
  readonly clear: number;
}

/** Réponse d'une petite salle de club : premières réflexions puis traîne qui s'assombrit. */
export function roomImpulse(rate: number, side: 0 | 1, shape: RoomShape = { decay: 0.2, clear: 0.12 }): Float32Array<ArrayBuffer> {
  const seconds = shape.decay * 5.5;
  const out = new Float32Array(Math.round(seconds * rate));
  const random = randomFrom(101 + side);
  let dark = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    if (t < 0.014) continue;
    const keep = Math.exp(-t * 9);
    dark += (random() * 2 - 1 - dark) * (shape.clear + 0.6 * keep);
    out[i] = dark * Math.exp(-t / shape.decay);
  }
  for (let k = 0; k < 7; k++) out[Math.round((0.008 + 0.045 * random()) * rate)]! += (random() < 0.5 ? -1 : 1) * 1.2 * (1 - k * 0.1);
  // Énergie 1 : le réglage d'envoi garde le même sens quelle que soit la fréquence du contexte.
  let energy = 0;
  for (const v of out) energy += v * v;
  const g = 1 / Math.sqrt(energy);
  for (let i = 0; i < out.length; i++) out[i]! *= g * Math.min(1, (out.length - i) / (0.05 * rate));
  return out;
}
