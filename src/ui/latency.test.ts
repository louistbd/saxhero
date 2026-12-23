import { describe, expect, it } from "vitest";
import { medianOffset } from "./latency";

describe("mesure de la latence", () => {
  it("prend le décalage médian, sans se laisser tromper par une frappe ratée", () => {
    const taps = [0, 1, 2, 3, 4].map((i) => 10 + i * 0.6 + 0.08).concat(10 + 5 * 0.6 - 0.25);
    expect(medianOffset(taps, 10, 0.6)).toBeCloseTo(0.08);
  });
});
