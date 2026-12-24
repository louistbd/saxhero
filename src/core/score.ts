/** Points, série et bilan. */
import type { Grade, JudgeEvent } from "./judge";

const GRADE_WEIGHT: Record<Grade, number> = { parfait: 1, bien: 0.75, juste: 0.5 };
/** Une note vaut 100 points avant multiplicateur : 50 pour le début, 50 pour la tenue. */
const HALF = 50;
const STREAK_STEP = 10;
const MAX_MULTIPLIER = 4;

/** Multiplicateur après tant de notes réussies à la suite. */
export const multiplierAt = (streak: number): number => Math.min(MAX_MULTIPLIER, 1 + Math.floor(streak / STREAK_STEP));

export interface Summary {
  readonly points: number;
  readonly bestStreak: number;
  /** Part des notes jouées avec la bonne hauteur, de 0 à 1. */
  readonly justesse: number;
  /** Précision moyenne des débuts réussis, de 0 à 1. */
  readonly rythme: number;
  /** Part tenue moyenne des notes réussies, de 0 à 1. */
  readonly tenue: number;
  /** Écart moyen en secondes ; négatif = en avance. */
  readonly averageDelta: number;
  readonly counts: Readonly<Record<Grade | "raté" | "couac", number>>;
  /** Note globale, de 0 à 5 perles de nacre. */
  readonly pearls: number;
}

export class ScoreKeeper {
  points = 0;
  streak = 0;
  bestStreak = 0;
  readonly #total: number;
  readonly #counts = { parfait: 0, bien: 0, juste: 0, raté: 0, couac: 0 };
  #deltas = 0;
  #held = 0;
  #raw = 0;
  /** Multiplicateur au début de la note, repris pour sa tenue. */
  #noteMultiplier = 1;

  constructor(totalNotes: number) {
    this.#total = totalNotes;
  }

  get multiplier(): number {
    return multiplierAt(this.streak);
  }

  add(e: JudgeEvent): void {
    switch (e.type) {
      case "hit":
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.#counts[e.grade]++;
        this.#deltas += e.delta;
        this.#noteMultiplier = this.multiplier;
        this.#gain(HALF * GRADE_WEIGHT[e.grade]);
        break;
      case "held":
        this.#held += e.ratio;
        this.#gain(HALF * e.ratio);
        break;
      case "miss":
        this.streak = 0;
        this.#counts.raté++;
        break;
      case "couac":
        this.streak = 0;
        this.#counts.couac++;
        break;
    }
  }

  #gain(points: number): void {
    this.#raw += points;
    this.points += Math.round(points * this.#noteMultiplier);
  }

  summary(): Summary {
    const c = this.#counts;
    const hits = c.parfait + c.bien + c.juste;
    const mean = (sum: number): number => (hits ? sum / hits : 0);
    // Part des points possibles sans multiplicateur ; chaque couac en retire un peu.
    const quality = this.#total ? this.#raw / (this.#total * 2 * HALF) - (c.couac / this.#total) * 0.25 : 0;
    const steps = [0.3, 0.5, 0.68, 0.82, 0.93];
    return {
      points: this.points,
      bestStreak: this.bestStreak,
      justesse: this.#total ? hits / this.#total : 0,
      rythme: mean(c.parfait * GRADE_WEIGHT.parfait + c.bien * GRADE_WEIGHT.bien + c.juste * GRADE_WEIGHT.juste),
      tenue: mean(this.#held),
      averageDelta: mean(this.#deltas),
      counts: { ...c },
      pearls: steps.filter((s) => quality >= s).length,
    };
  }
}
