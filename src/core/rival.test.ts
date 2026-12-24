import { describe, expect, it } from "vitest";
import { createRival } from "./rival";

const notes = Array.from({ length: 40 }, (_, i) => ({ start: i, end: i + 0.8 }));
describe("rival", () => {
  it("part de zéro et finit exactement au record", () => {
    const r = createRival(notes, 5000);
    expect([r.pointsAt(-1), r.pointsAt(0), r.pointsAt(99)]).toEqual([0, 0, 5000]);
  });
  it("ne perd jamais de points en route", () => {
    const r = createRival(notes);
    for (let t = 0; t < 41; t += 0.1) expect(r.pointsAt(t + 0.1)).toBeGreaterThanOrEqual(r.pointsAt(t));
  });
  it("sans record, il se bat sans être parfait", () => expect(createRival(notes).total).toBe(4640));
  it("la barre penche du côté de celui qui mène", () => {
    const r = createRival(notes, 5000);
    expect(r.balance(r.pointsAt(20), 20)).toBe(0.5);
    expect(r.balance(0, 40)).toBe(0);
    expect(r.balance(9000, 40)).toBe(1);
  });
});
