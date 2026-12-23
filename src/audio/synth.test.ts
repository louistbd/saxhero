import { describe, expect, it } from "vitest";
import { banjoNote, bassNote, drum, DRUMS, hertz, roomImpulse } from "./synth";

const RATE = 48000;

/** Fréquence mesurée par ressemblance du son avec lui-même, sur plusieurs périodes. */
function frequency(a: Float32Array, expected: number): number {
  const from = Math.round(0.15 * RATE);
  const turns = 4;
  const diff = (lag: number): number => {
    let s = 0;
    for (let i = 0; i < 4000; i++) s += (a[from + i]! - a[from + i + lag]!) ** 2;
    return s;
  };
  const centre = (RATE / expected) * turns;
  let best = 0;
  for (let l = Math.floor(centre * 0.97); l < centre * 1.03; l++) if (!best || diff(l) < diff(best)) best = l;
  const [x, y, z] = [diff(best - 1), diff(best), diff(best + 1)];
  return (RATE * turns) / (best + (x - z) / (2 * (x - 2 * y + z)));
}

describe("synthèse", () => {
  it("accorde la basse et le banjo à 6 cents près", () => {
    for (const [make, low, high] of [[bassNote, 28, 48], [banjoNote, 60, 79]] as const)
      for (let midi = low; midi <= high; midi += 5) {
        const off = 1200 * Math.log2(frequency(make(midi, RATE), hertz(midi)) / hertz(midi));
        expect(Math.abs(off), `note ${midi}`).toBeLessThan(6);
      }
  });

  it("fait des sons finis, sous la saturation, sans composante continue et qui finissent en silence", () => {
    for (const [name, a] of [...DRUMS.map((d) => [d, drum(d, RATE)] as const), ["basse", bassNote(33, RATE)] as const]) {
      let sum = 0;
      for (const v of a) {
        if (!(Math.abs(v) <= 0.81)) throw new Error(`${name} : échantillon ${v}`);
        sum += v;
      }
      expect(Math.abs(sum / a.length), name).toBeLessThan(0.01);
      expect(Math.abs(a.at(-1)!), name).toBeLessThan(0.001);
    }
  });

  it("frappe tout de suite : la basse et la caisse claire montent en moins de 15 ms", () => {
    for (const a of [bassNote(36, RATE), drum("snare", RATE), drum("ride", RATE), drum("kick", RATE)]) {
      const early = a.slice(0, RATE * 0.015).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      expect(early).toBeGreaterThan(0.25);
    }
  });

  it("donne toujours exactement les mêmes sons", () => {
    expect(drum("ride", RATE)).toEqual(drum("ride", RATE));
    expect(roomImpulse(RATE, 0)).toEqual(roomImpulse(RATE, 0));
    expect(roomImpulse(RATE, 0)).not.toEqual(roomImpulse(RATE, 1));
  });
});
