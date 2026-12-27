/**
 * Contrat entre le dessin et le reste du jeu.
 * Les dessins reçoivent tout en paramètre : ils ne lisent ni l'horloge ni le clavier.
 * Le contexte est déjà à l'échelle de l'écran : toutes les tailles sont en pixels CSS.
 */
import type { Harmony } from "../core/chorus";
import type { Grade } from "../core/judge";
import type { Instrument } from "../core/instruments";
import type { Fingering, Key, SaxKey } from "../core/keys";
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
  /** Instant du morceau, en secondes, sur la ligne de jeu. Négatif pendant le décompte. */
  readonly time: number;
  readonly results: ReadonlyMap<number, NoteResult>;
  /** Prochaine note à jouer. */
  readonly next: number;
  /** Ce qu'on entend du joueur : le repère qui monte et descend. */
  readonly player: { readonly midi: number; readonly blowing: boolean; readonly right: boolean };
  /** Passage en boucle, en secondes. */
  readonly loop?: { readonly from: number; readonly to: number } | undefined;
  /** Partition fixe : les notes ne bougent pas, la barre avance. Sinon, les notes défilent vers la barre. */
  readonly fixed: boolean;
  /** Place de la barre quand les notes défilent, de 0 à 1 dans la largeur. Absent : près de l'armure. */
  readonly playAt?: number | undefined;
  /**
   * Partition qui s'écrit en jouant : rien à droite de la barre, et ni la taille ni la vitesse ne changent quand une note s'ajoute.
   * Un passage, en secondes, est écrit d'avance s'il est donné.
   */
  readonly writing?: boolean | { readonly from: number; readonly to: number } | undefined;
  /** Notes à retrouver : on ne montre que leur rythme, en barres obliques, comme sur une grille de jazz. */
  readonly hidden?: ReadonlySet<number> | undefined;
  /** C'est à quelqu'un d'autre de jouer : la ligne de jeu pâlit, et le repère du joueur s'efface tant qu'il se tait. */
  readonly listening?: boolean | undefined;
  /**
   * « Improviser » : le nom de chaque accord en haut de la page. Tant qu'elle s'écrit, on voit aussi les notes qui vont avec, en gris :
   * celles de l'accord du moment restent sur la ligne de jeu. `up` : de combien les monter, pour qu'elles soient là où joue le joueur.
   */
  readonly chords?: { readonly list: readonly Harmony[]; readonly up: 0 | 12 } | undefined;
  /** La touche qui fait sonner la note sans aucun doigt, au souffle automatique : à montrer sous le do♯. */
  readonly breathKey?: string | undefined;
  readonly showNames: boolean;
  readonly showFingerings: boolean;
  /** L'instrument, avec les doigtés à montrer. */
  readonly instrument: Instrument;
  /** Lettre du clavier de chaque clé. */
  readonly labels: ReadonlyMap<Key, string>;
  /** À partir de cette note, pas de doigts : le joueur doigte de mémoire (mode Apprendre). */
  readonly fingeringsHiddenFrom?: number | undefined;
}

/** Où tombent les choses, pour ce qui se dessine autour de la partition. */
export interface StaffPlaces {
  /** Abscisse de la ligne de jeu quand les notes défilent : les textes s'y alignent. */
  readonly playX: number;
  readonly pixelsPerSecond: number;
  readonly gap: number;
  /** Là où une note du morceau se joue. */
  readonly noteX: (index: number) => number;
  readonly noteY: (index: number) => number;
}

export interface StaffRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: StaffView): StaffPlaces;
}

export interface SaxView {
  /** Clés enfoncées par le joueur. */
  readonly pressed: Fingering;
  /** Clés à enfoncer pour la prochaine note. */
  readonly expected?: Fingering | undefined;
  /** Lettre du clavier à écrire sur chaque clé ; vide : aucune lettre. */
  readonly labels: ReadonlyMap<Key, string>;
  /** Encre des lettres écrites à côté du sax, sur le papier ; claire sinon. */
  readonly ink?: string | undefined;
  readonly blowing: boolean;
  /** Secondes, pour les animations lentes. */
  readonly clock: number;
  readonly calm: boolean;
}

export interface SaxRenderer {
  draw(ctx: CanvasRenderingContext2D, box: Box, view: SaxView): void;
  /** Les images de l'instrument sont là. */
  readonly ready: boolean;
  /** Clé sous le pointeur, pour l'infobulle. */
  keyAt(x: number, y: number, box: Box): SaxKey | undefined;
}
