/** Aide au doigté : quel doigt manque, quel doigt est en trop. */
import { fingeringsFor, soundingPitch, type NamedFingering } from "./fingerings";
import { SAX_KEYS, type Fingering, type SaxKey } from "./keys";

export interface Advice {
  /** Le doigté visé : le principal, ou l'alternatif que le joueur a visiblement commencé. */
  readonly target: NamedFingering;
  readonly missing: readonly SaxKey[];
  readonly extra: readonly SaxKey[];
}

function compare(pressed: Fingering, target: NamedFingering): Advice {
  return {
    target,
    missing: SAX_KEYS.filter((k) => target.keys.has(k) && !pressed.has(k)),
    // L'index couvre la nacre du si avec le bis : en trop, on ne parle que du bis.
    extra: SAX_KEYS.filter((k) => pressed.has(k) && !target.keys.has(k) && !(k === "g1" && pressed.has("bis"))),
  };
}
/** Doigts de base : les poser ne dit pas quel doigté le joueur a choisi. */
const BASE: ReadonlySet<SaxKey> = new Set<SaxKey>(["octave", "g1", "g2", "g3", "d1", "d2", "d3"]);
const distance = (a: Advice): number => a.missing.length + a.extra.length;

/** Ce qui sépare les doigts posés de la note voulue ; rien si la note est juste, même autrement doigtée. */
export function fingeringAdvice(pressed: Fingering, midi: number): Advice | undefined {
  if (soundingPitch(pressed) === midi) return undefined;
  const [primary, ...others] = fingeringsFor(midi);
  let best = compare(pressed, primary!);
  for (const other of others) {
    // On ne change pas de doigté sous les yeux du joueur, sauf s'il en a déjà posé une clé à part.
    const started = [...other.keys].some((k) => pressed.has(k) && !primary!.keys.has(k) && !BASE.has(k));
    const advice = compare(pressed, other);
    if (started && distance(advice) < distance(best)) best = advice;
  }
  return best;
}
