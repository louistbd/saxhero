/** Fabriqué par tools/fabriquer-orchestre.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */
import type { Sound } from "./sounds";

/** Fichiers `<instrument>-<hauteur>.mp3`. */
export const INSTRUMENTS = {
  bass: [
    { midi: 27, onset: 0.0212 },
    { midi: 30, onset: 0.0231 },
    { midi: 33, onset: 0.0225 },
    { midi: 36, onset: 0.0224 },
    { midi: 39, onset: 0.0219 },
    { midi: 42, onset: 0.0218 },
    { midi: 45, onset: 0.0214 },
    { midi: 48, onset: 0.0212 },
    { midi: 51, onset: 0.021 },
  ],
  ebass: [
    { midi: 28, onset: 0.0245 },
    { midi: 32, onset: 0.0263 },
    { midi: 36, onset: 0.0243 },
    { midi: 39, onset: 0.0233 },
    { midi: 43, onset: 0.0246 },
    { midi: 48, onset: 0.0229 },
  ],
  keys: [
    { midi: 40, onset: 0.0205 },
    { midi: 45, onset: 0.0208 },
    { midi: 50, onset: 0.0207 },
    { midi: 55, onset: 0.0206 },
    { midi: 59, onset: 0.0205 },
    { midi: 62, onset: 0.0204 },
    { midi: 65, onset: 0.0204 },
    { midi: 71, onset: 0.0204 },
    { midi: 76, onset: 0.0203 },
    { midi: 81, onset: 0.0204 },
    { midi: 86, onset: 0.0203 },
  ],
  guitar: [
    { midi: 50, onset: 0.0225 },
    { midi: 55, onset: 0.0226 },
    { midi: 59, onset: 0.0225 },
    { midi: 64, onset: 0.0221 },
    { midi: 69, onset: 0.022 },
    { midi: 71, onset: 0.0221 },
    { midi: 76, onset: 0.0222 },
  ],
  banjo: [
    { midi: 55, onset: 0.0273 },
    { midi: 59, onset: 0.0232 },
    { midi: 66, onset: 0.0222 },
    { midi: 74, onset: 0.0212 },
  ],
  strings: [
    { midi: 49, onset: 0.0309 },
    { midi: 56, onset: 0.0644 },
    { midi: 62, onset: 0.0388 },
    { midi: 67, onset: 0.0352 },
    { midi: 72, onset: 0.1842 },
    { midi: 77, onset: 0.071 },
    { midi: 83, onset: 0.0776 },
  ],
} as const satisfies Record<string, readonly Sound[]>;

/** Batterie : repère d'attaque de chaque prise, fichiers `kit-<nom>-<rang>.mp3`. */
export const KIT = {
  kick: [0.0229, 0.023, 0.0229],
  snare: [0.0221, 0.0221, 0.022],
  brush: [0.022, 0.022, 0.0221],
  rim: [0.0224, 0.0226, 0.0226],
  press: [0.022, 0.022],
  sweep: [0.0266, 0.0372, 0.0226],
  shaker: [0.0341, 0.0225, 0.0363, 0.0226],
  ride: [0.0221, 0.022, 0.022, 0.022],
  bell: [0.0223],
  hat: [0.022, 0.022, 0.022, 0.022],
  open: [0.0222, 0.0221],
  foot: [0.0223, 0.0221],
  crash: [0.0223],
  choke: [0.0222],
  wood: [0.022, 0.0223],
  tom: [0.0221, 0.0221],
} as const satisfies Record<string, readonly number[]>;
export type Drum = keyof typeof KIT;
