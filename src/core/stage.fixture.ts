/** Pour les essais : des musiciens placés sur une scène, chacun entre la gauche et la droite. */
import type { Heard } from "./ear";
import { RATE } from "./pulse";

export const CENTRE = Math.PI / 4;
/** Un musicien : sa place, de 0 (à gauche) à π/2 (à droite), son volume, ses notes, et la force de ses harmoniques. */
export interface Player { readonly side: number; readonly loud: number; readonly notes: readonly Heard[]; readonly bright?: number }
export type Sound = readonly [Float32Array, Float32Array];

export function scene(players: readonly Player[], { cents = 0, seconds = 5 } = {}): Sound {
  const left = new Float32Array(RATE * seconds), right = new Float32Array(RATE * seconds);
  players.forEach(({ side, loud, notes, bright = 0.6 }, p) => {
    for (const { midi, start, end } of notes) {
      const hz = 440 * 2 ** ((midi + cents / 100 - 69) / 12);
      for (let i = Math.round(start * RATE); i < end * RATE && i < left.length; i++) {
        let x = 0;
        for (let k = 1; k <= 8; k++) x += bright ** (k - 1) * Math.sin((2 * Math.PI * hz * k * i) / RATE + k * (p + 1));
        left[i]! += loud * x * Math.cos(side);
        right[i]! += loud * x * Math.sin(side);
      }
    }
  });
  return [left, right];
}

/** Un air, en hauteurs réelles : une note par demi-seconde. */
export const air = (midis: readonly number[], from = 0.2): Heard[] => midis.map((midi, i) => ({ midi, start: from + i * 0.5, end: from + 0.45 + i * 0.5, legato: false }));
export const AIR = air([64, 67, 72, 71, 67, 69, 65, 72]);
const held = (seconds: number, ...midis: number[]): Heard[] => midis.map((midi) => ({ midi, start: 0, end: seconds, legato: false }));
/** Un petit orchestre : un piano à gauche, une guitare à droite, une basse au milieu. */
export const piano = (seconds = 5): Player => ({ side: 0.25, loud: 0.12, notes: held(seconds, 55, 60, 64, 67) });
export const guitar = (seconds = 5): Player => ({ side: 1.3, loud: 0.12, notes: held(seconds, 59, 65, 67) });
export const bass = (seconds = 5): Player => ({ side: CENTRE, loud: 0.3, notes: held(seconds, 28), bright: 0.05 });
export const singer = (side: number, loud = 0.3, notes: readonly Heard[] = AIR): Player => ({ side, loud, notes });
