/** Un saxophone jouable par le studio : ses sons et la façon de les enchaîner. Temps en secondes. */
import { SAX_SOUNDS, type SaxSound } from "./sounds";
import type { RoomShape } from "./synth";

export interface SaxVoice {
  readonly id: string;
  readonly sounds: readonly SaxSound[];
  /** Fichier d'un son, à l'intérieur de `public/sons`. */
  readonly file: (midi: number) => string;
  /** Part envoyée dans la salle. */
  readonly reverb: number;
  /** Salle propre au sax ; sans elle, celle de l'orchestre. */
  readonly room?: RoomShape;
  /** `depth` : part de la vitesse de lecture ; `level` : part du niveau ; `free` : balancement irrégulier. */
  readonly vibrato: { readonly after: number; readonly enter: number; readonly hertz: number; readonly depth: number; readonly level: number; readonly free: boolean };
  /** Durée du passage d'une note liée à l'autre, et du glissement de hauteur (0 : aucun). */
  readonly slur: number;
  /** Temps pendant lequel la note quittée tient encore, pour que le passage ne se creuse pas. */
  readonly slurHold: number;
  readonly glide: number;
  /** Où une note liée entre dans le son ; sans lui, au début de la boucle. */
  readonly slurFrom?: number;
  /** Chute de la note coupée par la langue, puis de celle qu'on relâche. */
  readonly tongue: number;
  readonly release: number;
  /** Petites différences d'une attaque à la suivante, et balancement du niveau. */
  readonly varied: boolean;
}

/** Le saxophone du jeu. */
export const GAME_SAX: SaxVoice = {
  id: "jeu",
  sounds: SAX_SOUNDS,
  file: (midi) => `sax-${midi}.mp3`,
  reverb: 0.11,
  vibrato: { after: 0.4, enter: 0.35, hertz: 5.1, depth: 0.0062, level: 0, free: false },
  slur: 0.014,
  slurHold: 0,
  glide: 0,
  tongue: 0.006,
  release: 0.045,
  varied: false,
};
