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
  /** Tout le texte : large et courant, ou étroit et gras pour les titres. */
  texte: '"Mona Sans"',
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
