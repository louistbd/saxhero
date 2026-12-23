/**
 * Contrat entre le dessin et le reste du jeu.
 * Les dessins reçoivent tout en paramètre : ils ne lisent ni l'horloge ni le clavier.
 * Le contexte est déjà à l'échelle de l'écran : toutes les tailles sont en pixels CSS.
 */
import type { Grade } from "../core/judge";
import type { Fingering, SaxKey } from "../core/keys";
import type { Timeline } from "../core/notation";

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface NoteResult {
  readonly outcome: Grade | "raté";
  /** Instant du morceau où la note a été jugée, pour animer. */
  readonly at: number;
}

export interface StaffView {
  readonly timeline: Timeline;
  /** Instant du morceau, en secondes, sous la barre de jeu. Négatif pendant le décompte. */
  readonly time: number;
  readonly pixelsPerSecond: number;
  readonly results: ReadonlyMap<number, NoteResult>;
  /** Prochaine note à jouer. */
  readonly next: number;
  /** Ce que donnent les doigts : le repère « note que je joue ». */
  readonly player: { readonly midi: number; readonly blowing: boolean };
  /** Instants des couacs récents. */
  readonly couacs: readonly number[];
  /** Passage en boucle, en secondes. */
  readonly loop?: { readonly from: number; readonly to: number } | undefined;
  readonly showNames: boolean;
  readonly showFingerings: boolean;
  /** À partir de cette note, pas de schéma : le joueur doigte de mémoire (mode Apprendre). */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Respecter « réduire les animations ». */
  readonly calm: boolean;
}

export interface StaffRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: StaffView): void;
}

export interface SaxView {
  /** Clés enfoncées par le joueur. */
  readonly pressed: Fingering;
  /** Clés à enfoncer pour la prochaine note. */
  readonly expected?: Fingering | undefined;
  /** Lettre du clavier à écrire sur chaque clé. */
  readonly labels: ReadonlyMap<SaxKey, string>;
  readonly blowing: boolean;
  /** Secondes, pour les animations lentes. */
  readonly clock: number;
  readonly calm: boolean;
}

export interface SaxRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: SaxView): void;
  /** Clé sous le pointeur, pour l'infobulle. */
  keyAt(x: number, y: number, box: Box): SaxKey | undefined;
}
