/** Les chapeaux du canard : un par morceau, à gagner en le jouant bien, un au bout de la tournée, et un pour l'oreille. */
export interface Hat {
  /** Identifiant du morceau qui le fait gagner, sauf pour celui de départ, celui de la tournée et celui de « L'écho ». */
  readonly id: string;
  /** Avec son article, pour les phrases. */
  readonly name: string;
}

export const FIRST_HAT = "rose";
/** Il se gagne avec le rang de la tournée entière : tourRank, dans tour.ts. */
export const TOUR_HAT = "tournee";
/** Il se gagne avec le rang d'une partie de « L'écho » : echoRank, dans echo.ts. */
export const ECHO_HAT = "echo";
/** Dans l'ordre des morceaux. */
export const HATS: readonly Hat[] = [
  { id: FIRST_HAT, name: "le chapeau rose" },
  { id: "lumiere", name: "le béret" },
  { id: "jingle", name: "le bonnet de Noël" },
  { id: "trottoir", name: "le chapeau de pluie" },
  { id: "saints", name: "la casquette de fanfare" },
  { id: "joie", name: "la perruque en bataille" },
  { id: "aurevoir", name: "le cône de fête" },
  { id: "facettes", name: "le casque à facettes" },
  { id: "velours", name: "le feutre bleu nuit" },
  { id: "lac", name: "le cygne couronné" },
  { id: "carmen", name: "le chapeau andalou" },
  { id: "grace", name: "la petite auréole" },
  { id: "glory", name: "le bob du pêcheur" },
  { id: "entertainer", name: "le canotier" },
  { id: "montagne", name: "la couronne de cristaux" },
  { id: "cancan", name: "le haut-de-forme" },
  { id: "hongroise", name: "la toque à plumes" },
  { id: TOUR_HAT, name: "la tour Eiffel de poche" },
  { id: ECHO_HAT, name: "le casque de studio" },
];

/** Rang de 0 (E) à 5 (S). */
type Rank = number | undefined;
/** Le rang B donne le chapeau, le rang S le fait briller. */
const TO_WIN = 3;
const TO_SHINE = 5;

export const ownsHat = (id: string, rank: Rank): boolean => id === FIRST_HAT || (rank ?? -1) >= TO_WIN;
export const shines = (rank: Rank): boolean => (rank ?? -1) >= TO_SHINE;

export type Reward = "chapeau" | "éclat";
/** Ce qu'une partie vient de faire gagner, d'après le meilleur rang d'avant et celui d'aujourd'hui. */
export function rewardFor(hatId: string, before: Rank, now: Rank): Reward | undefined {
  if (!HATS.some((h) => h.id === hatId)) return undefined;
  if (!ownsHat(hatId, before)) return ownsHat(hatId, now) ? "chapeau" : undefined;
  return !shines(before) && shines(now) ? "éclat" : undefined;
}

export interface Goal { readonly rank: "B" | "S"; readonly text: string }
/** Ce qu'il reste à gagner sur un morceau. */
export function goalOf(songId: string, rank: Rank): Goal | undefined {
  const hat = HATS.find((h) => h.id === songId);
  if (!hat || shines(rank)) return undefined;
  return ownsHat(songId, rank) ? { rank: "S", text: `faire briller ${hat.name}` } : { rank: "B", text: `gagner ${hat.name}` };
}
