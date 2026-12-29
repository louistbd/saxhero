/** Contrat entre le son et le reste du jeu. Implémenté par `createAudioEngine()` dans `engine.ts`. */
import type { PlayerState } from "../core/judge";
import type { BandEvent } from "./band";
import type { Microphone } from "./micro";
import type { Timeline } from "../core/notation";
import type { TakeSound } from "../core/take";

export interface BandRequest {
  readonly timeline: Timeline;
  /** Portion jouée, en tics. */
  readonly fromTick: number;
  readonly toTick: number;
  /** Heure du contexte audio à laquelle `fromTick` doit s'entendre. Le décompte se place avant. */
  readonly startAt: number;
  /** Clics de décompte, un par temps, avant `startAt`. */
  readonly countInBeats: number;
  /** Joue aussi la mélodie, avec la voix du joueur, pour écouter le modèle. */
  readonly melody: boolean;
  /** Ajoute un clic sur chaque temps. */
  readonly metronome: boolean;
  /** Un seul instrument de l'orchestre, au lieu de tous. */
  readonly part?: BandEvent["part"];
}

/** Ce que quelqu'un joue. `zero` : heure du contexte, ou du fichier, où tombe l'instant 0. */
export interface TakeRequest {
  readonly sounds: readonly TakeSound[];
  readonly zero: number;
  /** Un autre musicien, avec une voix déjà chargée (`loadVoice`) : il joue les notes écrites du joueur, à la même hauteur que lui. */
  readonly voice?: string;
  /** Il joue à côté du joueur, à la place de l'autre musicien d'un duo. */
  readonly beside?: boolean;
  /** Il joue derrière le joueur, plus bas, de gauche (−1) à droite (1). */
  readonly behind?: number;
}

/** Un son à calculer sans le faire entendre. Toutes les heures sont en secondes du fichier : `startAt` des orchestres, `zero` des prises. */
export interface Recording {
  readonly bands: readonly BandRequest[];
  readonly takes: readonly TakeRequest[];
  /** La salle, qui applaudit. */
  readonly effects?: readonly { readonly name: EffectName; readonly at: number }[];
  readonly seconds: number;
}

export interface BandHandle {
  /** Arrête tout de suite, sans claquement. */
  stop(): void;
}

/** Un orchestre qui joue avec le joueur, et qui l'attend. Les instants sont en secondes du morceau. */
export interface WaitingHandle {
  /** Le joueur vient de jouer la note écrite à `from` : l'orchestre joue avec elle, va jusqu'à `to`, et attend. `pace` : secondes réelles pour une seconde du morceau. */
  go(from: number, to: number, pace: number): void;
  /** Arrête tout de suite, ou en laissant sonner la dernière note. */
  stop(ringing?: boolean): void;
}

export interface Volumes {
  readonly sax: number;
  readonly band: number;
  readonly clicks: number;
}

/** Ce que le joueur demande au sax. */
export interface SaxGesture extends PlayerState {
  /** Durée prévue de la note : l'attaque, le gonflement, le vibrato et la fin se dessinent dessus. */
  readonly seconds?: number;
  /** Fausse note : un couac de canard, bref, à la hauteur jouée. */
  readonly wrong?: boolean;
}

/** Une voix au choix. `what` la décrit en quelques mots. */
export interface SaxVoiceInfo {
  readonly id: string;
  readonly name: string;
  readonly what: string;
}

/** Sons de l'interface. « serie » : palier de série ; « politesse », « foule » et « ovation » : la salle, de la plus froide à la plus chaude. */
export const EFFECTS = ["choix", "valider", "retour", "serie", "couac", "politesse", "foule", "ovation", "record"] as const;
export type EffectName = (typeof EFFECTS)[number];

export interface AudioEngine {
  /** Charge et prépare tous les sons. Peut être appelé plusieurs fois. */
  load(onProgress?: (ratio: number) => void): Promise<void>;
  /** À appeler depuis un geste du joueur : les navigateurs bloquent le son avant. */
  unlock(): Promise<void>;
  /** Heure du contexte, pour programmer un son à venir. */
  clock(): number;
  /**
   * Heure du contexte de ce qu'on ENTEND maintenant (latence de sortie retirée).
   * Un son programmé à l'heure T s'entend quand `heard()` vaut T. Seule référence du jeu.
   */
  heard(): number;
  /** Même chose pour un instant de `event.timeStamp` ou `performance.now()`. */
  heardAt(performanceMs: number): number;
  /** La même heure pour une image, sans les à-coups du son : pour dessiner, jamais pour juger. `frameMs` vient de `requestAnimationFrame`. */
  shownAt(frameMs: number): number;
  /**
   * Le sax du joueur, tout de suite. `breath` 0 = silence ; un nouveau numéro = nouvelle attaque ;
   * même numéro et autre note = note liée. Appelable à chaque image : sans changement, ne fait rien.
   */
  play(state: SaxGesture): void;
  /**
   * Change de voix, donc parfois d'instrument, même pendant un morceau. Avant `load()`, choisit celle qui sera chargée. Se résout quand elle joue ;
   * d'ici là l'ancienne continue. Un nom inconnu ne change rien. Les voix sont dans `VOICES` (`timbre.ts`).
   */
  setVoice(id: string): Promise<void>;
  /** Charge une voix de plus, pour un autre musicien. */
  loadVoice(id: string): Promise<void>;
  /** Joue tout de suite un petit son de l'interface. Rien à charger. */
  effect(name: EffectName): void;
  /**
   * Joue l'orchestre du morceau ou, si le morceau est posé sur la musique du joueur, cette musique. Pas encore ouverte, elle se tait.
   * En duo (`song.lead`), l'autre musicien joue l'air avec l'orchestre ; sa voix doit être chargée (`loadVoice`).
   */
  startBand(request: BandRequest): BandHandle;
  /** Pour Apprendre : le piano et la basse du morceau, qui avancent avec le joueur et l'attendent. En duo, l'autre musicien aussi. */
  waitingBand(timeline: Timeline): WaitingHandle;
  /** L'empreinte de la musique du joueur qui est ouverte. */
  readonly music: string | undefined;
  /** Ouvre la musique du joueur, à la place de la précédente. `bytes` est vidé. Échoue si le navigateur ne sait pas lire ce fichier. */
  openMusic(id: string, bytes: ArrayBuffer): Promise<void>;
  /** Rejoue ce qu'a joué le joueur, avec sa voix du moment, ou ce que joue un autre musicien. */
  startTake(take: TakeRequest): BandHandle;
  /** Calcule un son sans rien faire entendre, avec les volumes du joueur : la voie de gauche, puis celle de droite. */
  render(o: Recording, rate: number, onProgress?: (ratio: number) => void): Promise<readonly Float32Array<ArrayBuffer>[]>;
  /** La même chose, dans un fichier WAV. */
  recordTake(o: Recording, onProgress?: (ratio: number) => void): Promise<Blob>;
  /** Ouvre un micro : celui de l'ordinateur, ou celui qu'on nomme. Dans un geste du joueur, à qui le navigateur demande son accord. Échoue avec une `MicroError`. */
  openMicrophone(id?: string): Promise<Microphone>;
  /** Les micros de l'ordinateur, une fois l'accord donné. */
  microphones(): Promise<readonly { readonly id: string; readonly name: string }[]>;
  /**
   * Le joueur joue de son vrai instrument. Celui du jeu ne double pas : `play` se tait. Ce que le jeu rejoue sonne à la hauteur
   * du vrai. `transposition` : de la note écrite à la note entendue ; sans elle, l'instrument du jeu revient.
   */
  setReal(transposition: number | undefined): void;
  /** Un clic isolé, pour régler la latence. */
  click(at: number, accent: boolean): void;
  setVolumes(volumes: Volumes): void;
}
