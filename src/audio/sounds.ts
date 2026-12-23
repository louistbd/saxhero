/** Fabriqué par tools/fabriquer-sons.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */

export interface Sound {
  readonly midi: number;
  /** Premier échantillon au-dessus de 10 % de la crête, avant encodage. */
  readonly onset: number;
}
export interface SaxSound extends Sound {
  readonly loopStart: number;
  readonly loopEnd: number;
}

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
