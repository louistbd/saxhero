/**
 * Doigtés de la trompette en si♭.
 *
 * Sans piston, les lèvres choisissent parmi quelques notes : do, sol, do, mi, sol, do. Chaque piston allonge le tuyau et
 * les baisse toutes d'autant : le deuxième d'un demi-ton, le premier d'un ton, le troisième d'un ton et demi. Toute la
 * tablature en découle. Le si♭ aigu à vide existe, mais il est trop bas pour servir : il n'y est pas.
 */
import { LIPS, type Fingering, type Key, type Lip, type NamedFingering, type Valve } from "./keys";
import { frenchName, midiToPitch } from "./pitch";

/** Le son réel est un ton sous la note écrite. */
export const TRUMPET_TRANSPOSITION = -2;
/** Étendue écrite : du fa♯ grave au do aigu. */
export const LOWEST_TRUMPET = 54;
export const HIGHEST_TRUMPET = 84;

/** Note écrite que donnent les lèvres, sans piston. */
export const OPEN_NOTE: Record<Lip, number> = { levreDoGrave: 60, levreSol: 67, levreDo: 72, levreMi: 76, levreSolAigu: 79, levreDoAigu: 84 };

/** Les pistons qui baissent la note de 0, 1, 2… demi-tons ; le premier de chaque liste est le plus courant. */
const DOWN: readonly (readonly { readonly name: string; readonly valves: readonly Valve[] }[])[] = [
  [{ name: "à vide", valves: [] }],
  [{ name: "2", valves: ["p2"] }],
  [{ name: "1", valves: ["p1"] }],
  [{ name: "1 et 2", valves: ["p1", "p2"] }, { name: "3 seul", valves: ["p3"] }],
  [{ name: "2 et 3", valves: ["p2", "p3"] }],
  [{ name: "1 et 3", valves: ["p1", "p3"] }],
  [{ name: "1, 2 et 3", valves: ["p1", "p2", "p3"] }],
];
const STEP: Record<Valve, number> = { p1: 2, p2: 1, p3: 3 };

/** Demi-tons que retirent les pistons baissés. */
const lowered = (keys: Fingering): number => (Object.keys(STEP) as Valve[]).reduce((sum, v) => sum + (keys.has(v) ? STEP[v] : 0), 0);

/** Note écrite de ces pistons avec ces lèvres. */
export const trumpetPitch = (keys: Fingering, lip: Lip): number => OPEN_NOTE[lip] - lowered(keys);

const NOTES = DOWN.map((_, down) => LIPS.map((lip) => OPEN_NOTE[lip] - down));
/** Toutes les notes de ces pistons, de la plus grave à la plus aiguë. Toujours la même liste pour la même longueur de tuyau. */
export const trumpetNotes = (keys: Fingering): readonly number[] => NOTES[lowered(keys)]!;

/** Des notes possibles, la plus proche de celle qu'on attend. */
export const nearestTo = (notes: readonly number[], midi: number): number =>
  notes.reduce((best, n) => (Math.abs(n - midi) < Math.abs(best - midi) ? n : best));

function buildChart(): ReadonlyMap<number, readonly NamedFingering[]> {
  const chart = new Map<number, NamedFingering[]>();
  // Le tuyau le plus court d'abord : c'est le doigté habituel.
  for (const [down, list] of DOWN.entries())
    for (const lip of LIPS) {
      const midi = OPEN_NOTE[lip] - down;
      const here = list.map(({ name, valves }) => ({ name, keys: new Set<Key>([...valves, lip]) }));
      chart.set(midi, [...(chart.get(midi) ?? []), ...here]);
    }
  return chart;
}
const CHART = buildChart();

/** Le doigté habituel de cette note écrite, puis les autres. */
export function trumpetFingerings(midi: number): readonly NamedFingering[] {
  const list = CHART.get(midi);
  if (!list) throw new Error(`Hors de l'étendue de la trompette : ${frenchName(midiToPitch(midi))} (${midi})`);
  return list;
}
