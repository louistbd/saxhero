import { describe, expect, it } from "vitest";
import { heardTime } from "./clock";

const reading = { currentTime: 10, latency: 0.048, now: 5000 };

describe("heure entendue", () => {
  it("sans repère du navigateur, retire la latence de sortie", () => {
    expect(heardTime({ ...reading, stamp: undefined }, 5000)).toBeCloseTo(9.952);
    expect(heardTime({ ...reading, stamp: {} }, 4900)).toBeCloseTo(9.852);
  });
  it("suit le repère du navigateur, plus précis (Chrome)", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 9.94, performanceTime: 4995 } }, 5000)).toBeCloseTo(9.945);
  });
  it("écarte un repère qui oublie la latence (Firefox)", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 10, performanceTime: 5000 } }, 5000)).toBeCloseTo(9.952);
  });
  it("écarte un repère périmé", () => {
    expect(heardTime({ ...reading, stamp: { contextTime: 3, performanceTime: 4990 } }, 5000)).toBeCloseTo(9.952);
  });
});
