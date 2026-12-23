/** La voix du sax : ses sons et la façon de les jouer. Temps en secondes. Tous les réglages de couleur sont ici. */
import { SAX_SOUNDS } from "./sax";
import type { SaxSound } from "./sounds";
import type { RoomShape } from "./synth";
import type { SaxVoiceInfo } from "./types";

export interface SaxVoice extends SaxVoiceInfo {
  readonly sounds: readonly SaxSound[];
  /** Début du nom des fichiers : `<file>-<hauteur>.mp3`. */
  readonly file: string;
  readonly level: number;
  readonly reverb: number;
  readonly room: RoomShape;
  readonly vibrato: { readonly after: number; readonly enter: number; readonly hertz: number; readonly depth: number; readonly level: number };
  readonly slur: number;
  readonly slurHold: number;
  readonly glide: number;
  readonly slurFrom: number;
  readonly tongue: number;
  readonly release: number;
  readonly breath: number;
  /** Ouverture du filtre : bornes en hertz, et nombre d'harmoniques laissées entre les deux. */
  readonly bright: { readonly low: number; readonly high: number; readonly partials: number };
}

const TENOR: SaxVoice = {
  id: "tenor",
  name: "Ténor feutré",
  what: "doux et grave, pour la fin de soirée",
  sounds: SAX_SOUNDS,
  file: "sax",
  level: 1,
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
  bright: { low: 2200, high: 4200, partials: 7 },
};

/** Les voix au choix ; la première est celle du départ. */
export const SAX_VOICES: readonly SaxVoice[] = [TENOR];

/** Où s'ouvre le filtre d'une note : le grave garde son grain, l'aigu ne perce pas. */
export function brightness(voice: SaxVoice, concert: number): number {
  const { low, high, partials } = voice.bright;
  return Math.max(low, Math.min(high, 440 * 2 ** ((concert - 69) / 12) * partials));
}

/**
 * Dessin d'une note selon sa durée prévue : quand elle culmine, quand elle commence à finir, et le vibrato, qui n'arrive
 * que sur les notes assez longues pour le porter.
 */
export function drawing(voice: SaxVoice, seconds: number | undefined): { rise: number; fall: number | undefined; vibrato: number; enter: number } {
  const { after, enter } = voice.vibrato;
  if (seconds === undefined) return { rise: 0.5, fall: undefined, vibrato: after, enter };
  return {
    rise: Math.max(0.06, Math.min(0.5, seconds * 0.22)),
    fall: seconds > 0.45 ? seconds * 0.78 : undefined,
    vibrato: seconds < 0.55 ? Infinity : Math.min(after, seconds * 0.35),
    enter: Math.min(enter, seconds * 0.35),
  };
}

/** Nuance de la phrase : elle monte pendant deux secondes, et l'aigu se joue un peu moins fort. */
export function nuance(concert: number, sincePhrase: number): number {
  const rise = 0.9 + 0.14 * Math.min(1, Math.max(0, sincePhrase) / 2);
  return rise * 10 ** (-Math.max(0, concert - 70) * 0.22 / 20);
}
