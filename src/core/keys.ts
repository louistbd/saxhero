/** Les clés du saxophone alto, nommées par doigt. */
export const SAX_KEYS = [
  "octave",
  "g1", "bis", "g2", "g3",
  "solDiese", "doDieseGrave", "siGrave", "siBemolGrave",
  "paumeRe", "paumeMib", "paumeFa", "faFourche",
  "d1", "d2", "d3",
  "cleMib", "cleDo",
  "coteSib", "coteDo", "coteMi",
  "faDieseAigu", "faDieseTrille",
] as const;

export type SaxKey = (typeof SAX_KEYS)[number];

export type Hand = "gauche" | "droite";
export type Finger = "pouce" | "index" | "majeur" | "annulaire" | "auriculaire" | "paume" | "côté";

export interface KeyInfo {
  /** Nom court, pour un schéma. */
  readonly short: string;
  /** Nom complet, pour une phrase ou une infobulle. */
  readonly label: string;
  readonly hand: Hand;
  readonly finger: Finger;
}

export const KEY_INFO: Record<SaxKey, KeyInfo> = {
  octave: { short: "8ve", label: "clé d'octave", hand: "gauche", finger: "pouce" },
  g1: { short: "G1", label: "index gauche", hand: "gauche", finger: "index" },
  bis: { short: "bis", label: "clé bis (si♭)", hand: "gauche", finger: "index" },
  g2: { short: "G2", label: "majeur gauche", hand: "gauche", finger: "majeur" },
  g3: { short: "G3", label: "annulaire gauche", hand: "gauche", finger: "annulaire" },
  solDiese: { short: "sol♯", label: "clé de sol♯", hand: "gauche", finger: "auriculaire" },
  doDieseGrave: { short: "do♯", label: "clé de do♯ grave", hand: "gauche", finger: "auriculaire" },
  siGrave: { short: "si", label: "clé de si grave", hand: "gauche", finger: "auriculaire" },
  siBemolGrave: { short: "si♭", label: "clé de si♭ grave", hand: "gauche", finger: "auriculaire" },
  paumeRe: { short: "ré", label: "clé de paume ré", hand: "gauche", finger: "paume" },
  paumeMib: { short: "mi♭", label: "clé de paume mi♭", hand: "gauche", finger: "paume" },
  paumeFa: { short: "fa", label: "clé de paume fa", hand: "gauche", finger: "paume" },
  faFourche: { short: "fa 4", label: "clé de fa fourche", hand: "gauche", finger: "index" },
  d1: { short: "D1", label: "index droit", hand: "droite", finger: "index" },
  d2: { short: "D2", label: "majeur droit", hand: "droite", finger: "majeur" },
  d3: { short: "D3", label: "annulaire droit", hand: "droite", finger: "annulaire" },
  cleMib: { short: "mi♭", label: "clé de mi♭", hand: "droite", finger: "auriculaire" },
  cleDo: { short: "do", label: "clé de do grave", hand: "droite", finger: "auriculaire" },
  coteSib: { short: "si♭", label: "clé de côté si♭", hand: "droite", finger: "côté" },
  coteDo: { short: "do", label: "clé de côté do", hand: "droite", finger: "côté" },
  coteMi: { short: "mi", label: "clé de côté mi aigu", hand: "droite", finger: "côté" },
  faDieseAigu: { short: "fa♯", label: "clé de fa♯ aigu", hand: "droite", finger: "annulaire" },
  faDieseTrille: { short: "tr", label: "clé de fa♯ de trille", hand: "droite", finger: "annulaire" },
};

export type Fingering = ReadonlySet<SaxKey>;
export const fingering = (...keys: SaxKey[]): Fingering => new Set(keys);
