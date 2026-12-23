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
  readonly colors: RoadColors;
  /** À partir de cette note, pas de schéma : le joueur doigte de mémoire (mode Apprendre). */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Respecter « réduire les animations ». */
  readonly calm: boolean;
}

export interface StaffRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: StaffView): void;
}

/** Couleurs de la piste, choisies pour chaque morceau. */
export interface RoadColors {
  /** Textes et traits posés sur le papier. */
  readonly texte: string;
  readonly piste: string;
  /** Notes sans octave, touches et traits de la piste ; puis leurs lettres. */
  readonly bloc: string;
  readonly surBloc: string;
  /** Notes avec la clé d'octave : la couleur de la barre espace. */
  readonly aigu: string;
  readonly surAigu: string;
}

export interface HighwayView {
  readonly timeline: Timeline;
  /** Instant du morceau, en secondes, sur la ligne de jeu. Négatif pendant le décompte. */
  readonly time: number;
  /** Secondes de musique visibles d'un bout à l'autre de la piste. */
  readonly seconds: number;
  readonly results: ReadonlyMap<number, NoteResult>;
  /** Prochaine note à jouer. */
  readonly next: number;
  readonly pressed: Fingering;
  /** Vrai si les doigts du joueur donnent la note attendue. */
  readonly right: boolean;
  readonly blowing: boolean;
  /** Lettre du clavier de chaque clé. */
  readonly labels: ReadonlyMap<SaxKey, string>;
  readonly showNames: boolean;
  /** À partir de cette note, pas de doigts : le joueur doigte de mémoire (mode Apprendre). */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Passage travaillé, en secondes. */
  readonly loop?: { readonly from: number; readonly to: number } | undefined;
  readonly colors: RoadColors;
  /** Secondes, pour les animations lentes. */
  readonly clock: number;
  /** Le morceau attend le joueur (mode Apprendre) : la note s'arrête juste avant les touches, qui restent visibles. */
  readonly waiting: boolean;
  /** Respecter « réduire les animations ». */
  readonly calm: boolean;
}

export interface HighwayRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: HighwayView): void;
  /** Bord droit de la piste à une profondeur donnée, en pixels : la place du verdict. */
  rightEdge(depth: number): number;
}

export interface SaxView {
  /** Clés enfoncées par le joueur. */
  readonly pressed: Fingering;
  /** Clés à enfoncer pour la prochaine note. */
  readonly expected?: Fingering | undefined;
  /** Lettre du clavier à écrire sur chaque clé ; vide : aucune lettre. */
  readonly labels: ReadonlyMap<SaxKey, string>;
  /** Encre des lettres écrites à côté du sax, sur le papier ; claire sinon. */
  readonly ink?: string | undefined;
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
