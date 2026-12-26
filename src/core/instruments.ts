/** Les instruments du jeu : ce qui change de l'un à l'autre pour lire, sonner et poser les doigts. */
import { fingeringsFor, soundingPitch } from "./fingerings";
import { isLip, type Fingering, type NamedFingering } from "./keys";
import { ALTO_TRANSPOSITION, HIGHEST_WRITTEN, LOWEST_WRITTEN, registerName, type Register } from "./pitch";
import { HIGHEST_TRUMPET, LOWEST_TRUMPET, TRUMPET_TRANSPOSITION, trumpetFingerings, trumpetNotes, trumpetPitch } from "./trumpet";

export type InstrumentId = "sax" | "trompette";

export interface Instrument {
  readonly id: InstrumentId;
  /** De la note écrite à la note entendue, en demi-tons. */
  readonly transposition: number;
  /** Étendue, en notes écrites. */
  readonly lowest: number;
  readonly highest: number;
  /** Le doigté habituel d'une note écrite, puis les autres. */
  readonly fingerings: (midi: number) => readonly NamedFingering[];
  /** Ces clés peuvent-elles donner cette note écrite ? À la trompette, tant qu'on ne souffle pas, les pistons suffisent. */
  readonly gives: (keys: Fingering, midi: number) => boolean;
  /** Grave, médium ou aigu : de quoi distinguer deux notes du même nom. */
  readonly registerOf: (midi: number) => Register;
}

const trompette: Instrument = {
  id: "trompette", transposition: TRUMPET_TRANSPOSITION, lowest: LOWEST_TRUMPET, highest: HIGHEST_TRUMPET, fingerings: trumpetFingerings,
  gives: (keys, midi) => {
    const lip = [...keys].find(isLip);
    return lip ? trumpetPitch(keys, lip) === midi : trumpetNotes(keys).includes(midi);
  },
  registerOf: (midi) => (midi < 66 ? "grave" : midi < 78 ? "médium" : "aigu"),
};
export const INSTRUMENTS: Readonly<Record<InstrumentId, Instrument>> = {
  sax: {
    id: "sax", transposition: ALTO_TRANSPOSITION, lowest: LOWEST_WRITTEN, highest: HIGHEST_WRITTEN, fingerings: fingeringsFor,
    gives: (keys, midi) => soundingPitch(keys) === midi, registerOf: registerName,
  },
  trompette,
};

const bare = new Map(Array.from({ length: HIGHEST_TRUMPET - LOWEST_TRUMPET + 1 }, (_, i) => {
  const midi = LOWEST_TRUMPET + i;
  return [midi, trumpetFingerings(midi).map(({ name, keys }) => ({ name, keys: new Set([...keys].filter((k) => !isLip(k))) }))] as const;
}));
/** La trompette quand le jeu s'occupe des lèvres : il ne reste que les pistons à montrer. */
export const VALVES_ONLY: Instrument = { ...trompette, fingerings: (midi) => bare.get(midi) ?? trumpetFingerings(midi) };

export const isInstrument = (id: unknown): id is InstrumentId => typeof id === "string" && Object.hasOwn(INSTRUMENTS, id);
/** L'instrument pour lequel un morceau est écrit : le sax alto, sauf s'il en nomme un autre ou sonne à une autre hauteur. */
export function instrumentOf({ instrument = "sax", transposition }: { readonly instrument?: InstrumentId; readonly transposition?: number }): Instrument {
  const own = INSTRUMENTS[instrument];
  return transposition === undefined ? own : { ...own, transposition };
}
export const usualFingering = (instrument: Instrument, midi: number): Fingering => instrument.fingerings(midi)[0]!.keys;
