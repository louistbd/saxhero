/** La voix du sax : ses sons et la façon de les jouer. Temps en secondes. Tous les réglages de couleur sont ici. */
import { SAX_SOUNDS } from "./sax";

export const SAX = {
  sounds: SAX_SOUNDS,
  file: (midi: number): string => `sax-${midi}.mp3`,
  /** Part envoyée dans la salle, longue et sombre. */
  reverb: 0.2,
  room: { decay: 0.36, clear: 0.03 },
  /** Vient tard, puis vit. `depth` : part de la vitesse de lecture ; `level` : part du niveau. */
  vibrato: { after: 0.5, enter: 0.7, hertz: 4.8, depth: 0.0048, level: 0.08 },
  /** Passage lié : durée, temps où la note quittée tient encore, glissement de hauteur, entrée dans le son. */
  slur: 0.032,
  slurHold: 0.016,
  glide: 0.055,
  slurFrom: 0.42,
  /** Chute de la note coupée par la langue, puis de celle qu'on relâche. */
  tongue: 0.006,
  release: 0.075,
  /** Souffle entendu au début d'une note attaquée. */
  breath: 0.05,
  /** Fausse note : niveau gardé. Le son devient sourd, il ne crie pas. */
  dull: 0.5,
} as const;

/** Où s'ouvre le filtre d'une note : le grave garde son grain, l'aigu ne perce pas. */
export function brightness(concert: number, dull: boolean): number {
  const f0 = 440 * 2 ** ((concert - 69) / 12);
  return dull ? Math.max(520, f0 * 1.15) : Math.max(2200, Math.min(4200, f0 * 7));
}

/** Nuance de la phrase : elle monte pendant deux secondes, et l'aigu se joue un peu moins fort. */
export function nuance(concert: number, sincePhrase: number): number {
  const rise = 0.9 + 0.14 * Math.min(1, Math.max(0, sincePhrase) / 2);
  return rise * 10 ** (-Math.max(0, concert - 70) * 0.22 / 20);
}
