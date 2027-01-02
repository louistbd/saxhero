/** Les chapeaux du canard : un par morceau, à gagner en le jouant bien, puis ceux de la tournée, de l'oreille, du duo, des solos et du concert. */
import { COUNT } from "./text";

export interface Hat {
  /** Identifiant du morceau qui le fait gagner, sauf pour celui de départ et ceux qui se gagnent autrement. */
  readonly id: string;
  /** Avec son article, pour les phrases. */
  readonly name: string;
}

export const FIRST_HAT = "rose";
/** Il se gagne avec le rang de la tournée entière : tourRank, dans tour.ts. */
export const TOUR_HAT = "tournee";
/** Il se gagne avec le rang d'une partie de « L'écho » : echoRank, dans echo.ts. */
export const ECHO_HAT = "echo";
/** Il se gagne en duo, sur plusieurs morceaux : duoProgress. */
export const DUO_HAT = "duo";
/** Il se gagne en improvisant : soloProgress. */
export const SOLO_HAT = "idee";
/** Il se gagne avec le rang d'un concert entier, rappel compris : concertRank, dans concert.ts. */
export const CONCERT_HAT = "concert";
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
  { id: DUO_HAT, name: "la casquette à deux visières" },
  { id: SOLO_HAT, name: "l'ampoule des bonnes idées" },
  { id: CONCERT_HAT, name: "le gramophone" },
];

/** Rang de 0 (E) à 5 (S). */
type Rank = number | undefined;
/** Le rang B donne le chapeau, le rang S le fait briller. */
export const TO_WIN = 3;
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

/** Où en est un chapeau qui demande plusieurs morceaux. `rank` se lit comme le rang d'un morceau ; `text` dit ce qu'il reste à faire. */
export interface Progress { readonly rank: Rank; readonly text: string }
const nameOf = (id: string): string => HATS.find((h) => h.id === id)!.name;
const stillToDo = (done: number, all: number): string => (done === 0 ? "" : ` Encore ${COUNT[all - done]}.`);

const DUOS = 3;
/** `ranks` : le meilleur rang de chaque morceau joué en duo. Le troisième meilleur donne le chapeau. */
export function duoProgress(ranks: readonly number[]): Progress {
  const rank = [...ranks].sort((a, b) => b - a)[DUOS - 1];
  const hat = nameOf(DUO_HAT);
  if (shines(rank)) return { rank, text: `Rang S en duo sur ${COUNT[DUOS]} morceaux : ${hat} brille de mille feux.` };
  const [letter, to, goal] = ownsHat(DUO_HAT, rank) ? ["S", TO_SHINE, "faire briller"] as const : ["B", TO_WIN, "gagner"] as const;
  return { rank, text: `En duo, rang ${letter} sur ${COUNT[DUOS]} morceaux pour ${goal} ${hat}.${stillToDo(ranks.filter((r) => r >= to).length, DUOS)}` };
}

/** Sous quel nom garder qu'on a inventé un solo sur ce morceau. */
export const soloKey = (songId: string): string => `${songId}/solo`;
/** Un solo compte à partir de seize notes. Lesquelles, peu importe : ici, rien n'est faux. */
export const SOLO_NOTES = 16;
const SOLOS = 5;
/** `songs` : sur combien de morceaux on a inventé un solo assez long. Le premier donne le chapeau, le cinquième le fait briller. */
export function soloProgress(songs: number): Progress {
  const hat = nameOf(SOLO_HAT);
  if (songs >= SOLOS) return { rank: TO_SHINE, text: `Un solo sur ${COUNT[SOLOS]} morceaux : ${hat} brille de mille feux.` };
  if (songs === 0) return { rank: undefined, text: `Improvise un solo de seize notes pour gagner ${hat}.` };
  return { rank: TO_WIN, text: `Improvise un solo de seize notes sur ${COUNT[SOLOS]} morceaux pour faire briller ${hat}.${stillToDo(songs, SOLOS)}` };
}
