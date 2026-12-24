/** Le rival d'une partie : il marque ses points note après note, comme un joueur régulier. */
import { multiplierAt } from "./score";

interface Played { readonly start: number; readonly end: number }
/** Sans record à battre, il fait cette part de la partie parfaite. */
const LEVEL = 0.45;

export interface Rival {
  /** Ses points à la fin du morceau. */
  readonly total: number;
  pointsAt(seconds: number): number;
  /** Qui mène, de 0 (lui, largement) à 1 (toi, largement). */
  balance(points: number, seconds: number): number;
}

export function createRival(notes: readonly Played[], record?: number): Rival {
  const worth = notes.map((_, i) => 100 * multiplierAt(i + 1));
  const perfect = worth.reduce((a, b) => a + b, 0);
  const total = record ?? Math.round((perfect * LEVEL) / 10) * 10;
  const pointsAt = (seconds: number): number => {
    let sum = 0;
    for (const [i, n] of notes.entries()) {
      if (n.start >= seconds) break;
      sum += worth[i]! * Math.min(1, (seconds - n.start) / Math.max(0.01, n.end - n.start));
    }
    return perfect ? Math.round((sum / perfect) * total) : 0;
  };
  return {
    total, pointsAt,
    balance: (points, seconds) => Math.min(1, Math.max(0, 0.5 + (points - pointsAt(seconds)) / Math.max(1, total * 0.4))),
  };
}
