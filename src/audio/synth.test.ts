import { describe, expect, it } from "vitest";
import { roomImpulse } from "./synth";

describe("salle", () => {
  it("donne toujours la même salle, d'énergie 1, différente à gauche et à droite", () => {
    const left = roomImpulse(48000, 0, { decay: 0.36, clear: 0.03 });
    expect(left).toEqual(roomImpulse(48000, 0, { decay: 0.36, clear: 0.03 }));
    expect(left).not.toEqual(roomImpulse(48000, 1, { decay: 0.36, clear: 0.03 }));
    expect(left.reduce((s, v) => s + v * v, 0)).toBeCloseTo(1, 1);
    expect(Math.abs(left.at(-1)!)).toBeLessThan(0.001);
  });
});
