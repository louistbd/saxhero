/** Couleurs du jeu : l'intérieur d'un étui de saxophone. Seule source, à importer partout. */
export const PALETTE = {
  velours: "#1B2F86",
  nuit: "#0C1440",
  laiton: "#D9A441",
  reflet: "#F6D98A",
  nacre: "#F3EEE6",
  /** Réussi. */
  vertDeGris: "#58C2A4",
  /** Raté. */
  feutre: "#E4574B",
  /** Bordure de l'étui. */
  cuir: "#3A2118",
  /** Lettres sur la nacre et le laiton. */
  encre: "#1A1230",
} as const;

export const FONTS = {
  /** Titres. */
  titre: '"Sansita Swashed"',
  /** Tout le reste. */
  texte: '"Alegreya Sans"',
  /** Signes musicaux, fabriquée par tools/police-musique.py. */
  musique: '"Sax Hero Musique"',
} as const;

/** Couleur « #RRGGBB » avec une opacité. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
