/** Couleurs du jeu : un dessin animé, aux traits épais. Seule source, à importer partout. */
export const PALETTE = {
  /** Tous les contours et les textes sur le papier. */
  encre: "#1E1138",
  papier: "#FFF6DF",
  /** Notes sans la clé d'octave. */
  grave: "#FF5A3D",
  /** Notes avec la clé d'octave : la barre espace. */
  aigu: "#1698F5",
  or: "#FFC727",
  juste: "#22C46E",
  /** Fausse note : le canard. */
  canard: "#A143F0",
  nacre: "#FFFFFF",
} as const;

export const FONTS = {
  /** Titres, noms de notes, chiffres. */
  titre: '"Titan One"',
  /** Textes courants. */
  texte: '"Baloo 2"',
  /** Dièses et bémols au milieu d'un texte. */
  signes: '"Sax Hero Signes"',
  /** Signes musicaux, fabriquée par tools/police-musique.py. */
  musique: '"Sax Hero Musique"',
} as const;

/** Couleur « #RRGGBB » avec une opacité. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Mélange de deux couleurs « #RRGGBB ». */
export function mix(a: string, b: string, share: number): string {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const c = [16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - share) + ((y >> s) & 255) * share));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
