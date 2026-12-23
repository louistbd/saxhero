import { describe, expect, it } from "vitest";
import type { JudgeEvent } from "./judge";
import { ScoreKeeper } from "./score";

const hit = (note: number, grade: "parfait" | "bien" | "juste" = "parfait", delta = 0): JudgeEvent => ({ type: "hit", note, grade, delta, time: 0 });
const held = (note: number, ratio = 1): JudgeEvent => ({ type: "held", note, ratio, time: 0 });
const miss = (note: number): JudgeEvent => ({ type: "miss", note, reason: "fausse", time: 0 });
const couac: JudgeEvent = { type: "couac", time: 0, pitch: 72 };

describe("score", () => {
  it("donne la moitié des points au début, l'autre à la tenue", () => {
    const s = new ScoreKeeper(10);
    s.add(hit(0));
    expect(s.points).toBe(50);
    s.add(held(0, 0.5));
    expect(s.points).toBe(75);
  });
  it("multiplie avec la série, jusqu'à 4", () => {
    const s = new ScoreKeeper(40);
    for (let i = 0; i < 10; i++) s.add(hit(i));
    expect(s.multiplier).toBe(2);
    for (let i = 10; i < 40; i++) s.add(hit(i));
    expect(s.multiplier).toBe(4);
  });
  it("casse la série sur une note ratée ou un couac", () => {
    for (const bad of [miss(3), couac]) {
      const s = new ScoreKeeper(10);
      for (let i = 0; i < 3; i++) s.add(hit(i));
      s.add(bad);
      expect(s.streak).toBe(0);
      expect(s.bestStreak).toBe(3);
    }
  });
  it("résume justesse, rythme, tenue et tendance", () => {
    const s = new ScoreKeeper(4);
    for (const e of [hit(0, "parfait", 0.02), held(0), hit(1, "bien", 0.08), held(1, 0.5), miss(2), miss(3)]) s.add(e);
    const r = s.summary();
    expect(r.justesse).toBeCloseTo(0.5);
    expect(r.rythme).toBeCloseTo((1 + 0.75) / 2);
    expect(r.tenue).toBeCloseTo(0.75);
    expect(r.averageDelta).toBeCloseTo(0.05);
    expect(r.counts).toEqual({ parfait: 1, bien: 1, juste: 0, raté: 2, couac: 0 });
  });
  it("donne 5 perles sans faute et 0 si rien n'est joué", () => {
    const perfect = new ScoreKeeper(3);
    for (let i = 0; i < 3; i++) { perfect.add(hit(i)); perfect.add(held(i)); }
    expect(perfect.summary().pearls).toBe(5);
    expect(new ScoreKeeper(3).summary().pearls).toBe(0);
  });
});
