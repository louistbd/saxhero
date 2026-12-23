/** Fabriqué par tools/fabriquer-sons.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */

export interface Sound {
  readonly midi: number;
  /** Premier échantillon au-dessus de 10 % de la crête, avant encodage. */
  readonly onset: number;
}
export interface SaxSound extends Sound {
  readonly loopStart: number;
  readonly loopEnd: number;
  /** Vibrato déjà dans le son : le jeu n'en ajoute pas. */
  readonly alive?: boolean;
}

export const SAX_SOUNDS: readonly SaxSound[] = [
  { midi: 49, onset: 0.0261, loopStart: 0.95, loopEnd: 3.20839 },
  { midi: 50, onset: 0.0373, loopStart: 0.95, loopEnd: 3.074921 },
  { midi: 51, onset: 0.0248, loopStart: 0.95, loopEnd: 3.328345 },
  { midi: 52, onset: 0.0229, loopStart: 0.95, loopEnd: 3.055465 },
  { midi: 53, onset: 0.0236, loopStart: 0.95, loopEnd: 3.321134 },
  { midi: 54, onset: 0.0256, loopStart: 0.95, loopEnd: 3.301315 },
  { midi: 55, onset: 0.0373, loopStart: 0.95, loopEnd: 3.342993 },
  { midi: 56, onset: 0.0385, loopStart: 0.95, loopEnd: 3.035329 },
  { midi: 57, onset: 0.03, loopStart: 0.95, loopEnd: 3.340952 },
  { midi: 58, onset: 0.03, loopStart: 0.95, loopEnd: 3.198095 },
  { midi: 59, onset: 0.0453, loopStart: 0.95, loopEnd: 3.314921 },
  { midi: 60, onset: 0.0371, loopStart: 0.95, loopEnd: 3.044671 },
  { midi: 61, onset: 0.0379, loopStart: 0.95, loopEnd: 3.183311 },
  { midi: 62, onset: 0.0315, loopStart: 0.95, loopEnd: 3.010385 },
  { midi: 63, onset: 0.0337, loopStart: 0.95, loopEnd: 3.200317 },
  { midi: 64, onset: 0.0322, loopStart: 0.95, loopEnd: 3.346667 },
  { midi: 65, onset: 0.0278, loopStart: 0.95, loopEnd: 3.338186 },
  { midi: 66, onset: 0.0339, loopStart: 0.95, loopEnd: 3.331338 },
  { midi: 67, onset: 0.038, loopStart: 0.95, loopEnd: 3.325624 },
  { midi: 68, onset: 0.0354, loopStart: 0.95, loopEnd: 3.343356 },
  { midi: 69, onset: 0.0366, loopStart: 0.95, loopEnd: 3.045714 },
  { midi: 70, onset: 0.0302, loopStart: 0.95, loopEnd: 3.235011 },
  { midi: 71, onset: 0.0325, loopStart: 0.95, loopEnd: 3.072245 },
  { midi: 72, onset: 0.0347, loopStart: 0.95, loopEnd: 3.343084 },
  { midi: 73, onset: 0.0317, loopStart: 0.95, loopEnd: 3.262766 },
  { midi: 74, onset: 0.0322, loopStart: 0.95, loopEnd: 3.1278 },
  { midi: 75, onset: 0.0351, loopStart: 0.95, loopEnd: 3.037914 },
  { midi: 76, onset: 0.0285, loopStart: 0.95, loopEnd: 3.196327 },
  { midi: 77, onset: 0.0328, loopStart: 0.95, loopEnd: 3.341224 },
  { midi: 78, onset: 0.0323, loopStart: 0.95, loopEnd: 3.016689 },
  { midi: 79, onset: 0.0274, loopStart: 0.95, loopEnd: 3.133651 },
  { midi: 80, onset: 0.0282, loopStart: 0.95, loopEnd: 3.178594 },
  { midi: 81, onset: 0.0233, loopStart: 0.95, loopEnd: 3.066485 },
];

export const PIANO_SOUNDS: readonly Sound[] = [
  { midi: 29, onset: 0.0272 },
  { midi: 33, onset: 0.0266 },
  { midi: 37, onset: 0.0289 },
  { midi: 41, onset: 0.0262 },
  { midi: 45, onset: 0.0249 },
  { midi: 49, onset: 0.0244 },
  { midi: 53, onset: 0.0247 },
  { midi: 57, onset: 0.0241 },
  { midi: 61, onset: 0.0249 },
  { midi: 65, onset: 0.0249 },
  { midi: 69, onset: 0.0244 },
  { midi: 73, onset: 0.0246 },
  { midi: 77, onset: 0.0247 },
  { midi: 81, onset: 0.0251 },
  { midi: 85, onset: 0.0246 },
];
