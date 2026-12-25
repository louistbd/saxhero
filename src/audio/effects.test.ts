import { describe, expect, it } from "vitest";
import { effect, quack } from "./effects";
import { EFFECTS } from "./types";

const RATE = 24000;
const peak = (a: Float32Array): number => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

describe("effets calculés", () => {
  it("sont courts, sans saturation, et finissent en silence", () => {
    for (const name of EFFECTS) {
      const a = effect(name, RATE);
      expect(a.length / RATE, name).toBeLessThan(name === "ovation" ? 3.5 : 2.5);
      expect(peak(a), name).toBeGreaterThan(0.15);
      expect(peak(a), name).toBeLessThan(0.65);
      expect(Math.abs(a.at(-1)!), name).toBeLessThan(0.001);
    }
  });
  it("la salle applaudit d'autant plus que c'est réussi", () => {
    const energy = (a: Float32Array): number => a.reduce((sum, v) => sum + v * v, 0);
    const [polite, warm, wild] = (["politesse", "foule", "ovation"] as const).map((name) => energy(effect(name, RATE)));
    expect(warm! / polite!).toBeGreaterThan(3);
    expect(wild! / warm!).toBeGreaterThan(1.5);
  });
  it("fait un couac bref pour toute note du sax", () => {
    for (const midi of [49, 65, 81]) expect(quack(midi, RATE).length / RATE).toBeLessThan(0.25);
  });
});
