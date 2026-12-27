/**
 * Le clavier plein. Beaucoup de claviers, dont ceux des Mac, ne disent pas plus de six touches à la fois : la septième
 * n'arrive jamais. Or, au sax, le ré médium et les notes les plus graves en demandent sept ou huit. Quand le clavier
 * est plein, les doigts font donc peut-être un de ces grands doigtés : ce module dit lesquels.
 */
import { FINGERING_CHART, fingeringsFor, whichFingering } from "./fingerings";
import type { Fingering, Key } from "./keys";

/** Les touches qu'un clavier ordinaire dit à la fois. Maj, Ctrl, Alt et Cmd ne comptent pas : elles ont leur propre place. */
export const USUAL_ROOM = 6;
/** Un clavier plein se tait jusqu'à ce qu'il ait de la place : des touches déjà lâchées peuvent encore sembler tenues. */
const STALE = 2;

/** Nombre de touches à enfoncer : celle du bis tient aussi la première clé. */
const sizeOf = (keys: Fingering): number => keys.size - (keys.has("bis") ? 1 : 0);
const FINGERINGS = [...FINGERING_CHART].flatMap(([midi, list]) => list.map(({ keys }) => ({ midi, keys, size: sizeOf(keys) })))
  .sort((a, b) => a.size - b.size || a.midi - b.midi);

export interface Crowd {
  /** Les notes que font peut-être les doigts, avec les touches qu'on ne voit pas. */
  readonly beyond: readonly number[];
  /** Ce qu'on voit n'est le doigté d'aucune note : la plus simple de celles qui le complètent. */
  readonly guess?: { readonly midi: number; readonly keys: Fingering };
}

/** `held` : les clés que dit un clavier plein. Rien si elles ne ressemblent à aucun doigté plus grand. */
export function crowd(held: Iterable<Key>): Crowd | undefined {
  const down: Fingering = new Set(held);
  const known = [...down];
  const bigger = FINGERINGS.filter(({ keys, size }) => size > sizeOf(down) && known.filter((k) => !keys.has(k)).length <= STALE);
  if (bigger.length === 0) return undefined;
  const beyond = [...new Set(bigger.map(({ midi }) => midi))].sort((a, b) => a - b);
  const guess = whichFingering(down) ? undefined : bigger.find(({ keys }) => known.every((k) => keys.has(k)));
  return { beyond, ...(guess && { guess: { midi: guess.midi, keys: guess.keys } }) };
}

/** Le doigté de cette note le plus proche des clés qu'on voit. */
export function around(held: Iterable<Key>, midi: number): Fingering {
  const down: Fingering = new Set(held);
  const apart = (keys: Fingering): number => [...keys].filter((k) => !down.has(k)).length + [...down].filter((k) => !keys.has(k)).length;
  return fingeringsFor(midi).map(({ keys }) => keys).reduce((best, keys) => (apart(keys) < apart(best) ? keys : best));
}
