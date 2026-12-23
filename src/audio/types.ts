/** Contrat entre le son et le reste du jeu. Implémenté par `createAudioEngine()` dans `engine.ts`. */
import type { PlayerState } from "../core/judge";
import type { Timeline } from "../core/notation";

export interface BandRequest {
  readonly timeline: Timeline;
  /** Portion jouée, en tics. */
  readonly fromTick: number;
  readonly toTick: number;
  /** Heure du contexte audio à laquelle `fromTick` doit s'entendre. Le décompte se place avant. */
  readonly startAt: number;
  /** Clics de décompte, un par temps, avant `startAt`. */
  readonly countInBeats: number;
  /** Joue aussi la mélodie au sax, pour écouter le modèle. */
  readonly melody: boolean;
  /** Ajoute un clic sur chaque temps. */
  readonly metronome: boolean;
}

export interface BandHandle {
  /** Arrête tout de suite, sans claquement. */
  stop(): void;
}

export interface Volumes {
  readonly sax: number;
  readonly band: number;
  readonly clicks: number;
}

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
  /**
   * Le sax du joueur, tout de suite. `breath` 0 = silence ; un nouveau numéro = nouvelle attaque ;
   * même numéro et autre note = note liée. Appelable à chaque image : sans changement, ne fait rien.
   */
  play(state: PlayerState): void;
  startBand(request: BandRequest): BandHandle;
  /** Un clic isolé, pour régler la latence. */
  click(at: number, accent: boolean): void;
  setVolumes(volumes: Volumes): void;
}
