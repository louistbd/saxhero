/** Couleurs du jeu : une scène dans l'ombre, du noir, du blanc, et l'encre du morceau (inks.ts). Seule source, à importer partout. */
export const PALETTE = {
  /** Les textes sur le papier, les panneaux sombres. */
  encre: "#110D1F",
  papier: "#FFFFFF",
  /** Notes sans la clé d'octave. */
  grave: "#FF5A36",
  /** Notes avec la clé d'octave : la barre espace. */
  aigu: "#2BA8FF",
  or: "#FFD02E",
  juste: "#2BD67F",
  /** Fausse note : le canard. */
  canard: "#B35CFF",
  nacre: "#FFFFFF",
} as const;

export const FONTS = {
  /** Titres, noms de notes. */
  titre: '"Sax Hero Titre"',
  /** Les scores, le nom du jeu, une ligne sur deux des pochettes. */
  large: '"Sax Hero Large"',
  /** Les longs titres, l'autre ligne des pochettes. */
  serre: '"Sax Hero Serre"',
  /** Textes courants. */
  texte: '"Archivo Variable"',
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
