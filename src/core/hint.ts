/** Aide au doigté : quel doigt manque, quel doigt est en trop. */
import { fingeringsFor, soundingPitch, type NamedFingering } from "./fingerings";
import { KEY_INFO, SAX_KEYS, type Fingering, type SaxKey } from "./keys";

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
const distance = (a: Advice): number => a.missing.length + a.extra.length;

/** Ce qui sépare les doigts posés de la note voulue ; rien si la note est juste, même autrement doigtée. */
export function fingeringAdvice(pressed: Fingering, midi: number): Advice | undefined {
  if (soundingPitch(pressed) === midi) return undefined;
  const [primary, ...others] = fingeringsFor(midi);
  let best = compare(pressed, primary!);
  for (const other of others) {
    // On ne change pas de doigté sous les yeux du joueur, sauf s'il en a déjà posé une clé à part.
    const started = [...other.keys].some((k) => pressed.has(k) && !primary!.keys.has(k));
    const advice = compare(pressed, other);
    if (started && distance(advice) < distance(best)) best = advice;
  }
  return best;
}

/** « l'index gauche », « l'auriculaire droit sur la clé de mi♭ ». */
export function fingerPhrase(key: SaxKey): string {
  const { finger, hand, label } = KEY_INFO[key];
  const side = hand === "droite" ? "droit" : hand;
  if (/^[gd][123]$/.test(key)) return `${finger === "index" || finger === "annulaire" ? "l'" : "le "}${finger} ${side}`;
  if (key === "octave") return "le pouce gauche sur la clé d'octave";
  if (finger === "paume") return `la paume gauche sur la clé ${label.replace("clé de paume ", "de ")}`;
  if (finger === "côté") return `le côté de la main droite sur la clé ${label.replace("clé de côté ", "de ")}`;
  return `${finger === "majeur" || finger === "pouce" ? "le " : "l'"}${finger} ${side} sur la ${label}`;
}
