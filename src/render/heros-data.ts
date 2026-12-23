/** Planches d'images des personnages : tailles des cases et repères, en pixels de l'image. */
export type HeroAct = "attente" | "joue" | "couac" | "fete";

interface Act { readonly first: number; readonly frames: number; /** Durée d'un tour, en temps. */ readonly beats: number }

export const HERO = {
  file: "heros/fixe.webp",
  width: 1200, height: 1200, columns: 1,
  /** Hauteur du canard dans sa case, des pattes au chapeau, et son bord droit. */
  tall: 860, right: 960,
  /** Milieu des pieds, et centre du pavillon. */
  footX: 560, footY: 1150, bellX: 852, bellY: 792,
  acts: {
    attente: { first: 0, frames: 1, beats: 2 }, joue: { first: 0, frames: 1, beats: 2 },
    couac: { first: 0, frames: 1, beats: 1 }, fete: { first: 0, frames: 1, beats: 2 },
  } as Record<HeroAct, Act>,
} as const;

/** Canetons vus de dos : un modèle par ligne, une image de rebond par colonne. */
export const CROWD = { file: "" as string, width: 160, height: 160, kinds: 3, frames: 4 } as const;

/** Décor de chaque morceau. */
export const DECORS: Readonly<Record<string, string>> = {};
