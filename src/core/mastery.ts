/** Ce que le joueur sait de chaque note, d'après ses dernières parties. */
import type { JudgeEvent } from "./judge";

export interface Grasp {
  /** Part réussie, de 0 à 1. Les dernières fois comptent plus que les premières. */
  readonly rate: number;
  /** Combien de fois la note a été jouée, ou manquée. */
  readonly times: number;
}
/** Par numéro de note écrite. */
export type Mastery = ReadonlyMap<number, Grasp>;

/** Le compte porte à peu près sur les douze dernières fois : on ne traîne pas ses vieilles fautes. */
const MEMORY = 12;
/** Avant, on ne dit rien d'une note : une ou deux fautes ne prouvent rien. */
const FEW = 3;
/** En dessous, la note échappe. */
const FRAGILE = 0.7;

/** On en sait assez sur cette note pour le dire au joueur. */
export const seen = (grasp: Grasp | undefined): grasp is Grasp => (grasp?.times ?? 0) >= FEW;

export function graspText(grasp: Grasp | undefined): string {
  if (!seen(grasp)) return grasp ? "À peine jouée." : "Pas encore jouée.";
  const tenths = Math.round(grasp.rate * 10);
  if (tenths === 0) return "Elle t'échappe encore.";
  return tenths < 10 ? `Réussie ${tenths} fois sur 10.` : grasp.rate > 0.98 ? "Réussie à chaque fois." : "Réussie presque à chaque fois.";
}

/** Ce que cette partie change. `midiOf` : la note écrite de cet indice. */
export function learn(before: Mastery, events: readonly JudgeEvent[], midiOf: (note: number) => number): Mastery {
  const after = new Map(before);
  const count = (note: number, right: 0 | 1): void => {
    const midi = midiOf(note);
    const { rate, times } = after.get(midi) ?? { rate: 0, times: 0 };
    after.set(midi, { rate: rate + (right - rate) / Math.min(times + 1, MEMORY), times: times + 1 });
  };
  /** Le joueur vient de jouer quelque chose. Sinon il est perdu, ou parti : les notes qui passent ne disent rien de ses doigts. */
  let present = false;
  for (const e of events) {
    if (e.type === "hit") count(e.note, 1);
    else if (e.type !== "miss") continue;
    // Souffle oublié sur une note répétée : les doigts y étaient.
    else if (e.reason === "fausse" || (e.reason === "silence" && present)) count(e.note, 0);
    present = e.type === "hit" || e.reason !== "silence";
  }
  return after;
}

/** La note qui échappe le plus, s'il y en a une. */
export function weakest(mastery: Mastery): number | undefined {
  const fragile = [...mastery].filter(([, grasp]) => seen(grasp) && grasp.rate < FRAGILE);
  return fragile.sort(([, a], [, b]) => a.rate - b.rate)[0]?.[0];
}

/** Pour le garder dans le navigateur. */
export const writeMastery = (mastery: Mastery): Record<string, readonly [number, number]> =>
  Object.fromEntries([...mastery].map(([midi, { rate, times }]) => [midi, [Math.round(rate * 1000) / 1000, times] as const]));

/** Relit ce qu'on a gardé, en laissant de côté ce qui est abîmé. */
export function readMastery(raw: unknown): Mastery {
  if (typeof raw !== "object" || raw === null) return new Map();
  return new Map(Object.entries(raw).flatMap(([key, value]): [number, Grasp][] => {
    const midi = Number(key);
    if (!Number.isInteger(midi) || midi < 0 || midi > 127 || !Array.isArray(value)) return [];
    const [rate, times] = value as unknown[];
    return typeof rate === "number" && rate >= 0 && rate <= 1 && Number.isInteger(times) && (times as number) > 0 ? [[midi, { rate, times: times as number }]] : [];
  }));
}
