/**
 * La tournée : huit villes à conquérir, sur la route du jazz.
 * Trois morceaux réussis sur quatre, et le public demande un rappel. Le rappel réussi, la ville est gagnée et la suivante s'ouvre.
 * Rien d'autre n'est enregistré que les rangs des morceaux : ce qui est déjà gagné compte, et rien ne se perd.
 */
export interface Stop {
  readonly id: string;
  readonly name: string;
  /** Ce qui y amène depuis la ville d'avant. */
  readonly by: "vapeur" | "train" | "paquebot";
  /** Ce que la ville a donné au jazz. Sources : docs/sources.md. */
  readonly story: string;
  readonly songs: readonly string[];
  readonly encore: string;
}

export const STOPS: readonly Stop[] = [
  { id: "nouvelle-orleans", name: "La Nouvelle-Orléans", by: "vapeur", story: "Le jazz est né ici, dans la rue : les défilés, les fêtes et les bals.",
    songs: ["saints", "aintshesweet", "carelesslove", "waydown"], encore: "tigerrag" },
  { id: "memphis", name: "Memphis", by: "vapeur", story: "La ville du blues. W. C. Handy y publie le sien en 1912.",
    songs: ["georgia", "chariot", "olmanriver", "nobodyknows"], encore: "birthblues" },
  { id: "saint-louis", name: "Saint-Louis", by: "vapeur", story: "La ville du ragtime. Scott Joplin y habite quand paraît « The Entertainer », en 1902.",
    songs: ["blackbird", "frankie", "virginia", "entertainer"], encore: "stlouis" },
  { id: "kansas-city", name: "Kansas City", by: "train", story: "Charlie Parker a grandi ici. Il a enregistré tous les airs de ce programme.",
    songs: ["embraceable", "loveforsale", "melancholybaby", "indiana"], encore: "ladybegood" },
  { id: "chicago", name: "Chicago", by: "train", story: "Louis Armstrong y arrive par le train en 1922, pour jouer avec King Oliver.",
    songs: ["someofthesedays", "royalgarden", "muskrat", "sweetgeorgia"], encore: "chicago" },
  { id: "harlem", name: "Harlem", by: "train", story: "Duke Ellington mène la danse au Cotton Club, Fats Waller au Connie's Inn.",
    songs: ["misbehavin", "charleston", "blackandtan", "squeezeme"], encore: "honeysuckle" },
  { id: "broadway", name: "Broadway", by: "train", story: "Avant d'être du jazz, ces airs se chantaient au théâtre. « I Got Rhythm » y est né en 1930.",
    songs: ["teafortwo", "sunnyside", "ritz", "fascinating"], encore: "rhythm" },
  { id: "paris", name: "Paris", by: "paquebot", story: "Le jazz a traversé l'océan. Django Reinhardt et Stéphane Grappelli y enregistrent « Dinah » en 1934.",
    songs: ["dinah", "yeuxnoirs", "nagasaki", "afteryouvegone"], encore: "cancan" },
];

/** Morceaux à réussir avant le rappel. */
export const TO_ENCORE = 3;
/** Rangs, de 0 (E) à 5 (S) : C réussit un morceau, B partout remplit la salle. */
export const PASSED = 2;
const FULL = 3;

type RankOf = (songId: string) => number | undefined;

export interface StopState {
  readonly stop: Stop;
  /** La ville d'avant est gagnée : on peut jouer ici. */
  readonly open: boolean;
  /** Morceaux réussis, sans compter le rappel. */
  readonly passed: number;
  /** Le public demande le rappel. */
  readonly encore: boolean;
  readonly won: boolean;
  /** Morceaux encore sous le rang B, rappel compris. À zéro, la salle est complète. */
  readonly toFull: number;
  readonly full: boolean;
}

export function tourState(rankOf: RankOf): readonly StopState[] {
  const reaches = (rank: number) => (id: string): boolean => (rankOf(id) ?? -1) >= rank;
  let open = true;
  return STOPS.map((stop) => {
    const passed = stop.songs.filter(reaches(PASSED)).length;
    const encore = open && passed >= TO_ENCORE;
    const won = encore && reaches(PASSED)(stop.encore);
    const toFull = [...stop.songs, stop.encore].filter((id) => !reaches(FULL)(id)).length;
    const state: StopState = { stop, open, passed, encore, won, toFull, full: won && toFull === 0 };
    open = won;
    return state;
  });
}

export interface TourNews {
  /** Ce qui vient d'arriver, s'il y a de quoi l'annoncer. */
  readonly what: "rappel" | "ville" | "tournée" | "complet" | undefined;
  /** La ville où l'on vient de jouer, après cette partie. */
  readonly state: StopState;
  readonly next: Stop | undefined;
}
/** Ce qu'une partie vient de changer, d'après les rangs d'avant et d'après. Rien si le morceau n'est pas dans une ville ouverte. */
export function newsFrom(songId: string, before: RankOf, after: RankOf): TourNews | undefined {
  const at = STOPS.findIndex(({ songs, encore }) => encore === songId || songs.includes(songId));
  const state = tourState(after)[at];
  if (!state?.open) return undefined;
  const old = tourState(before)[at]!;
  const next = STOPS[at + 1];
  const what = state.won && !old.won ? (next ? "ville" : "tournée") : state.encore && !old.encore ? "rappel" : state.full && !old.full ? "complet" : undefined;
  return { what, state, next };
}

/** Le chapeau de la tournée se gagne comme un morceau : rang B quand toutes les villes sont gagnées, rang S quand elles affichent toutes complet. */
export function tourRank(rankOf: RankOf): number | undefined {
  const state = tourState(rankOf);
  return state.every((s) => s.full) ? 5 : state.every((s) => s.won) ? 3 : undefined;
}

const COUNT = ["zéro", "un", "deux", "trois", "quatre", "cinq"] as const;
const songsLeft = (n: number): string => `${COUNT[n]} morceau${n > 1 ? "x" : ""}`;

/** Ce qu'il reste à faire dans une ville, en une phrase. */
export function stopGoal({ stop, open, passed, encore, won, full, toFull }: StopState): string {
  if (!open) return `Gagne d'abord ${STOPS[STOPS.indexOf(stop) - 1]!.name}.`;
  if (full) return `${stop.name} est à toi, et la salle est comble.`;
  if (won) return `${stop.name} est à toi. Rang B partout pour afficher complet : encore ${songsLeft(toFull)}.`;
  if (encore) return `Le public en redemande ! Rang C au rappel, et ${stop.name} est à toi.`;
  return `${passed === 0 ? `Rang C ou mieux sur ${songsLeft(TO_ENCORE)}` : `Encore ${songsLeft(TO_ENCORE - passed)} au rang C ou mieux`}, et le public demande un rappel.`;
}

/** Le morceau à proposer dans une ville. `last` : celui qu'on y jouait, gardé tant qu'il n'est pas réussi. */
export function nextSong({ stop, encore, won }: StopState, rankOf: RankOf, last?: string): string {
  const playable = encore ? [...stop.songs, stop.encore] : stop.songs;
  const left = playable.filter((id) => (rankOf(id) ?? -1) < (won ? FULL : PASSED));
  if (last !== undefined && left.includes(last)) return last;
  return (encore && !won ? stop.encore : left[0]) ?? stop.songs[0]!;
}
