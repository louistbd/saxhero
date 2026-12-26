/** Le vrai instrument du joueur, entendu au micro : lequel c'est, et combien de temps le son met à faire le tour. */
import { INSTRUMENTS, VALVES_ONLY, type Instrument, type InstrumentId } from "./instruments";

export type RealId = "soprano" | "alto" | "tenor" | "baryton" | "trompette";
export interface RealInstrument {
  readonly id: RealId;
  /** Son nom dans une phrase : « C'est ton saxophone alto. » */
  readonly name: string;
  /** Ce qu'il lit et comment il le doigte, comme l'instrument du jeu, mais à sa vraie hauteur. */
  readonly player: Instrument;
}

/** Tous les saxophones lisent les mêmes notes avec les mêmes doigts. Seule la hauteur du son change. */
const saxophone = (id: RealId, name: string, transposition: number): RealInstrument => ({ id, name: `saxophone ${name}`, player: { ...INSTRUMENTS.sax, transposition } });
export const REALS: Readonly<Record<RealId, RealInstrument>> = {
  soprano: saxophone("soprano", "soprano", -2),
  alto: saxophone("alto", "alto", INSTRUMENTS.sax.transposition),
  tenor: saxophone("tenor", "ténor", -14),
  baryton: saxophone("baryton", "baryton", -21),
  trompette: { id: "trompette", name: "trompette", player: VALVES_ONLY },
};
export const isReal = (id: unknown): id is RealId => typeof id === "string" && Object.hasOwn(REALS, id);
export const realsOf = (family: InstrumentId): readonly RealInstrument[] => Object.values(REALS).filter(({ player }) => player.id === family);

/** La note du réglage : un sol, avec trois doigts et sans octave au sax, sans piston à la trompette. */
export const TUNING_NOTE = 67;
/** Désaccord accepté, en demi-tons : au-delà, ce serait peut-être la note d'à côté. */
const NEAR = 0.6;
/** Le saxophone, ou la trompette, dont le sol sonne à cette hauteur réelle. Rien si ce n'est pas un sol. */
export const tunedBy = (family: InstrumentId, real: number): RealInstrument | undefined =>
  realsOf(family).find(({ player }) => Math.abs(real - TUNING_NOTE - player.transposition) < NEAR);

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** On joue souvent un rien avant le clic : jusqu'ici, en secondes, c'est encore une réponse à ce clic. */
const EARLY = 0.06;
/** Part des clics qui doivent avoir leur note. */
const ENOUGH = 0.6;
/** Écart habituel accepté entre les notes et leur place, en secondes. */
const LOOSE = 0.06;

/**
 * Le tour complet du son : du clic que le jeu demande à la note que le micro entend en réponse. Il passe par les écouteurs,
 * les oreilles, les doigts et le micro. `starts` : début de chaque note, à la même horloge que les clics.
 */
export function roundTrip(starts: readonly number[], { first, beat, count }: { readonly first: number; readonly beat: number; readonly count: number }): { readonly delay: number } | undefined {
  const delays: number[] = [];
  for (let k = 0; k < count; k++) {
    const from = first + k * beat - EARLY;
    const start = starts.find((s) => s >= from && s < from + beat);
    if (start !== undefined) delays.push(start - from - EARLY);
  }
  if (delays.length < count * ENOUGH) return undefined;
  const delay = median(delays);
  return median(delays.map((d) => Math.abs(d - delay))) > LOOSE ? undefined : { delay: Math.max(0, delay) };
}
