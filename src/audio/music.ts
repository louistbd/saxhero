/** La musique du joueur : à quel moment du fichier elle part, à quelle vitesse, et comment elle entre et sort. */
import { TICKS, type Timeline } from "../core/notation";
import { RATE } from "../core/pulse";
import { fileTime, rateOf } from "../core/recording";
import type { Reading } from "./stretch";
import type { BandRequest } from "./types";

export interface Cue extends Reading {
  /** Heure du contexte où elle part, de l'instant `from` du fichier. */
  readonly at: number;
  /** Heure où elle est à plein volume, heure où elle commence à baisser, heure où elle se tait. */
  readonly full: number;
  readonly fade: number;
  readonly end: number;
}

/** Sans décompte, elle entre juste avant le premier temps, pour ne pas en manger l'attaque. */
const JUST_BEFORE = 0.04;
/** Montée la plus courte, et sortie au milieu d'un morceau : ni claquement, ni trou. */
const [RISE, FALL] = [0.005, 0.12];
/** À la fin du morceau, elle s'éteint sur ce temps, un peu après la dernière mesure. */
const [FADE, BEYOND] = [2, 0.6];

/** Elle part pendant le décompte, et monte : on entre dans le morceau au lieu de tomber dedans. */
export function cueOf(timeline: Timeline, { fromTick, toTick, startAt, countInBeats }: Pick<BandRequest, "fromTick" | "toTick" | "startAt" | "countInBeats">): Cue {
  const { score, speed } = timeline;
  const recording = score.song.recording!;
  const beat = (TICKS * 4) / score.song.beatUnit;
  const zero = startAt - timeline.seconds(fromTick);
  const pitch = rateOf(recording);
  const pace = speed * pitch;
  // Le fichier peut commencer après la partition.
  const early = countInBeats > 0 ? zero + timeline.seconds(fromTick - countInBeats * beat) : startAt - JUST_BEFORE;
  const at = Math.max(early, zero - recording.beats[0]! / pace);
  const over = toTick >= score.ticks;
  const end = zero + timeline.seconds(toTick) + (over ? BEYOND : 0);
  return {
    at, from: Math.max(0, fileTime(recording, speed, at - zero)), pace, pitch,
    full: Math.max(at + RISE, startAt), end, fade: end - (over ? FADE : FALL),
  };
}

/** Décode un fichier pour l'oreille du jeu : gauche et droite, à la cadence où elle écoute. `bytes` est vidé. */
export async function hear(bytes: ArrayBuffer): Promise<{ readonly left: Float32Array; readonly right: Float32Array }> {
  const sound = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(bytes);
  const left = sound.getChannelData(0);
  return { left, right: sound.numberOfChannels > 1 ? sound.getChannelData(1) : left };
}
