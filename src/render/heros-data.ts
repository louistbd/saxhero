/** Planches d'images des personnages : tailles des cases et repères, en pixels de l'image.
 *  Écrit par tools/heros-3d.py : ne pas modifier à la main. */
export type HeroAct = "attente" | "joue" | "couac" | "fete";

interface Act { readonly first: number; readonly frames: number; /** Durée d'un tour, en temps. */ readonly beats: number }

export const HERO = {
  file: "heros/planche.webp",
  width: 800, height: 800, columns: 6,
  /** Hauteur du canard dans sa case, des pattes au haut du chapeau rose, et son bord droit quand il joue. */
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
  joie: "decors/concert.webp",
  aurevoir: "decors/minuit.webp",
  grace: "decors/chapelle.webp",
  glory: "decors/fleuve.webp",
  hongroise: "decors/auberge.webp",
  yeuxnoirs: "decors/auberge.webp",
  motherless: "decors/fleuve.webp",
  bailey: "decors/saloon.webp",
  minuitbleu: "decors/club.webp",
  riverside: "decors/rue.webp",
  chariot: "decors/chapelle.webp",
  sable: "decors/toit.webp",
  zigzag: "decors/club.webp",
  mapleleaf: "decors/saloon.webp",
  frankie: "decors/saloon.webp",
  valse: "decors/concert.webp",
  brume: "decors/toit.webp",
  mybaby: "decors/cabaret.webp",
  georgia: "decors/fleuve.webp",
  sweetgeorgia: "decors/cave.webp",
  sunnyside: "decors/rue.webp",
  rhythm: "decors/concert.webp",
  embraceable: "decors/minuit.webp",
  ladybegood: "decors/club.webp",
  indiana: "decors/terrasse.webp",
  blackbird: "decors/toit.webp",
  honeysuckle: "decors/cabaret.webp",
  softly: "decors/cave.webp",
  whoopee: "decors/saloon.webp",
  misbehavin: "decors/salon.webp",
  loveme: "decors/club.webp",
  stardust: "decors/toit.webp",
  charleston: "decors/parade.webp",
  stlouis: "decors/fleuve.webp",
  afteryouvegone: "decors/cave.webp",
  loveforsale: "decors/minuit.webp",
  blueskies: "decors/terrasse.webp",
  quartdetour: "decors/club.webp",
  anatole: "decors/cave.webp",
  greensleeves: "decors/village.webp",
  butnotforme: "decors/terrasse.webp",
  russianlullaby: "decors/salon.webp",
  cucaracha: "decors/place.webp",
  "partition-swing": "decors/cave.webp",
  "partition-bossa": "decors/terrasse.webp",
  "partition-manouche": "decors/auberge.webp",
  "partition-nouvelle-orleans": "decors/parade.webp",
  "partition-ragtime": "decors/saloon.webp",
  "partition-soul": "decors/salon.webp",
  "partition-funk": "decors/club.webp",
  "partition-house": "decors/disco.webp",
};

/** Chapeaux du canard, par identifiant : mêmes images et même ordre que la planche du héros, 6 par ligne.
 *  x, y : coin haut gauche par rapport à la case de 800 (y peut être négatif : le chapeau dépasse) ; width, height : case du chapeau. Écrit par tools/chapeaux-3d.py. */
export const HATS: Readonly<Record<string, { readonly file: string; readonly x: number; readonly y: number; readonly width: number; readonly height: number }>> = {
  rose: { file: "heros/chapeaux/rose.webp", x: 84, y: 36, width: 370, height: 292 },
  jingle: { file: "heros/chapeaux/jingle.webp", x: 82, y: 11, width: 389, height: 318 },
  lumiere: { file: "heros/chapeaux/lumiere.webp", x: 66, y: 16, width: 407, height: 300 },
  trottoir: { file: "heros/chapeaux/trottoir.webp", x: 102, y: 23, width: 359, height: 342 },
  saints: { file: "heros/chapeaux/saints.webp", x: 90, y: -45, width: 371, height: 362 },
  velours: { file: "heros/chapeaux/velours.webp", x: 83, y: 13, width: 408, height: 309 },
  lac: { file: "heros/chapeaux/lac.webp", x: 80, y: -45, width: 349, height: 339 },
  carmen: { file: "heros/chapeaux/carmen.webp", x: 85, y: 27, width: 411, height: 307 },
  montagne: { file: "heros/chapeaux/montagne.webp", x: 71, y: -23, width: 397, height: 343 },
  entertainer: { file: "heros/chapeaux/entertainer.webp", x: 87, y: 26, width: 405, height: 307 },
  cancan: { file: "heros/chapeaux/cancan.webp", x: 44, y: -14, width: 437, height: 337 },
  facettes: { file: "heros/chapeaux/facettes.webp", x: 92, y: 29, width: 404, height: 349 },
  aurevoir: { file: "heros/chapeaux/aurevoir.webp", x: 105, y: -19, width: 342, height: 328 },
  joie: { file: "heros/chapeaux/joie.webp", x: 30, y: -18, width: 494, height: 494 },
  hongroise: { file: "heros/chapeaux/hongroise.webp", x: 46, y: -40, width: 419, height: 364 },
  glory: { file: "heros/chapeaux/glory.webp", x: 90, y: -13, width: 389, height: 354 },
  grace: { file: "heros/chapeaux/grace.webp", x: 94, y: -5, width: 355, height: 288 },
};
