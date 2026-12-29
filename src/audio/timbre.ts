/** Les voix du joueur : leurs sons et la façon de les jouer. Temps en secondes. Tous les réglages de couleur sont ici. */
import type { InstrumentId } from "../core/instruments";
import { ALTO_SOUNDS, CANARD_SOUNDS, SAX_SOUNDS, SOPRANO_SOUNDS } from "./sax";
import type { SaxSound } from "./sounds";
import type { RoomShape } from "./synth";
import { BUGLE_SOUNDS, FANFARE_SOUNDS, SOURDINE_SOUNDS, TROMPETTE_SOUNDS } from "./trompette";
import type { SaxVoiceInfo } from "./types";

export interface SaxVoice extends SaxVoiceInfo {
  readonly instrument: InstrumentId;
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
  /** Montée de l'attaque, et chute de la note qu'un coup de langue remplace. */
  readonly attack: number;
  readonly tongue: number;
  readonly release: number;
  readonly breath: number;
  /** Ouverture du filtre : bornes en hertz, et nombre d'harmoniques laissées entre les deux. */
  readonly bright: { readonly low: number; readonly high: number; readonly partials: number };
}

const TENOR: SaxVoice = {
  instrument: "sax",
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
  attack: 0.003,
  tongue: 0.006,
  release: 0.075,
  /** Souffle entendu au début d'une note attaquée. */
  breath: 0.05,
  bright: { low: 2200, high: 4200, partials: 7 },
};

const ALTO: SaxVoice = {
  ...TENOR,
  id: "alto", name: "Alto chantant", what: "brillant, avec du vibrato", sounds: ALTO_SOUNDS, file: "alto",
  reverb: 0.16,
  vibrato: { after: 0.28, enter: 0.45, hertz: 5.4, depth: 0.0085, level: 0.12 },
  breath: 0.03,
  bright: { low: 4500, high: 9000, partials: 14 },
};

/** Le vibrato est celui du musicien : le jeu n'en ajoute pas. */
const SOPRANO: SaxVoice = {
  ...TENOR,
  id: "soprano", name: "Soprano rêveur", what: "clair et léger, dans une grande salle", sounds: SOPRANO_SOUNDS, file: "soprano",
  level: 0.9,
  attack: 0.05,
  tongue: 0.003,
  release: 0.06,
  reverb: 0.28,
  room: { decay: 0.6, clear: 0.02 },
  vibrato: { ...TENOR.vibrato, depth: 0, level: 0 },
  bright: { low: 3200, high: 7000, partials: 8 },
};

const CANARD: SaxVoice = {
  ...TENOR,
  id: "canard", name: "Canard", what: "pour rire", sounds: CANARD_SOUNDS, file: "canard",
  level: 1.25,
  attack: 0.02,
  tongue: 0.003,
  reverb: 0.06,
  vibrato: { ...TENOR.vibrato, depth: 0, level: 0 },
  breath: 0,
  bright: { low: 6000, high: 6000, partials: 1 },
};

/** Jouée sans vibrato : c'est le jeu qui l'ajoute, léger, sur les longues notes. */
const TROMPETTE: SaxVoice = {
  ...ALTO,
  instrument: "trompette",
  id: "trompette", name: "Trompette chantante", what: "ronde et claire, avec du vibrato", sounds: TROMPETTE_SOUNDS, file: "trompette",
  reverb: 0.12,
  /** Un coup de langue de trompette laisse un petit vide avant la note. */
  attack: 0.016,
  tongue: 0.0025,
  vibrato: { after: 0.34, enter: 0.5, hertz: 5.3, depth: 0.0062, level: 0.07 },
  release: 0.065,
  breath: 0.012,
  bright: { low: 5000, high: 10000, partials: 14 },
};

const BUGLE: SaxVoice = {
  ...TROMPETTE,
  id: "bugle", name: "Trompette de velours", what: "douce, pour les ballades", sounds: BUGLE_SOUNDS, file: "bugle",
  reverb: 0.13,
  vibrato: { after: 0.42, enter: 0.6, hertz: 4.9, depth: 0.0055, level: 0.08 },
  breath: 0.03,
  bright: { low: 2400, high: 5200, partials: 7 },
};

const FANFARE: SaxVoice = {
  ...TROMPETTE,
  id: "fanfare", name: "Trompette de fanfare", what: "éclatante, pour les fins de concert", sounds: FANFARE_SOUNDS, file: "fanfare",
  reverb: 0.14,
  vibrato: { after: 0.4, enter: 0.4, hertz: 5.6, depth: 0.0045, level: 0.05 },
  breath: 0,
  bright: { low: 7000, high: 14000, partials: 20 },
};

const SOURDINE: SaxVoice = {
  ...TROMPETTE,
  id: "sourdine", name: "Trompette bouchée", what: "avec une sourdine, comme au club", sounds: SOURDINE_SOUNDS, file: "sourdine",
  /** Perçante : à niveau égal, l'oreille l'entend plus fort que les autres. */
  level: 0.95,
  reverb: 0.13,
  vibrato: { ...TROMPETTE.vibrato, after: 0.6, depth: 0.003, level: 0.04 },
  bright: { low: 7000, high: 14000, partials: 20 },
};

/** Les voix au choix pour chaque instrument ; la première est celle du départ. */
export const VOICES: Readonly<Record<InstrumentId, readonly SaxVoice[]>> = {
  sax: [ALTO, TENOR, SOPRANO, CANARD],
  trompette: [TROMPETTE, BUGLE, FANFARE, SOURDINE, { ...CANARD, instrument: "trompette", id: "canard-trompette" }],
};

export const voiceOf = (id: string | undefined): SaxVoice | undefined => Object.values(VOICES).flat().find((v) => v.id === id);

/** Un son enregistré se joue bien jusqu'à trois demi-tons plus bas ou plus haut. */
const STRETCH = 3;
/** La note la plus grave et la plus aiguë que cette voix joue bien, en notes réelles. */
export function reachOf({ sounds }: SaxVoice): readonly [number, number] {
  const midis = sounds.map((s) => s.midi);
  return [Math.min(...midis) - STRETCH, Math.max(...midis) + STRETCH];
}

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
