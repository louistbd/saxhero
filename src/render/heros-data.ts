/** Planches d'images des personnages : tailles des cases et repères, en pixels de l'image.
 *  Écrit par tools/heros-3d.py : ne pas modifier à la main. */
export type HeroAct = "attente" | "joue" | "couac" | "fete";

interface Act { readonly first: number; readonly frames: number; /** Durée d'un tour, en temps. */ readonly beats: number }

export const HERO = {
  file: "heros/planche.webp",
  width: 800, height: 800, columns: 6,
  /** Hauteur du canard dans sa case, des pattes au chapeau, et son bord droit quand il joue. */
  tall: 584, right: 641,
  /** Milieu des pieds, et centre du pavillon quand il joue. */
  footX: 344, footY: 757, bellX: 567, bellY: 496,
  /** L'image 0 de chaque boucle tombe sur le temps. */
  acts: {
    attente: { first: 0, frames: 6, beats: 1 },
    joue: { first: 6, frames: 8, beats: 2 },
    couac: { first: 14, frames: 3, beats: 1 },
    fete: { first: 17, frames: 6, beats: 1 },
  } as Record<HeroAct, Act>,
} as const;

/** Canetons vus de dos : un modèle par ligne, une image de rebond par colonne ; l'image 0 tombe sur le temps. */
export const CROWD = { file: "heros/canetons.webp" as string, width: 230, height: 300, kinds: 3, frames: 4 } as const;

/** Décor de chaque morceau, par identifiant. */
export const DECORS: Readonly<Record<string, string>> = {
  lumiere: "decors/toit.webp",
  trottoir: "decors/rue.webp",
  facettes: "decors/disco.webp",
  saints: "decors/parade.webp",
  velours: "decors/club.webp",
  entertainer: "decors/saloon.webp",
  jingle: "decors/village.webp",
  lac: "decors/lac.webp",
  carmen: "decors/place.webp",
  montagne: "decors/grotte.webp",
  cancan: "decors/cabaret.webp",
};

/** Chapeaux, par identifiant : mêmes images et mêmes colonnes que le canard, recadrées à partir de (x, y). */
export const HATS: Readonly<Record<string, { readonly file: string; readonly x: number; readonly y: number; readonly width: number; readonly height: number }>> = {};
