import { describe, expect, it } from "vitest";
import { autoBreathAt, WaitingGuide } from "./practice";
import type { TimedNote } from "./notation";

const N = (...list: [number, number, number][]): TimedNote[] =>
  list.map(([midi, start, end], index) => ({ index, midi, start, end }));

describe("souffle automatique", () => {
  const notes = N([72, 1, 2], [74, 2, 3], [74, 3, 4], [72, 5, 6]);
  it("souffle pendant les notes et se tait pendant les silences", () => {
    expect(autoBreathAt(notes, 0.5)).toBe(0);
    expect(autoBreathAt(notes, 1.5)).toBeGreaterThan(0);
    expect(autoBreathAt(notes, 4.5)).toBe(0);
  });
  it("garde le même souffle entre deux notes différentes, en reprend un pour répéter", () => {
    expect(autoBreathAt(notes, 1.5)).toBe(autoBreathAt(notes, 2.5));
    expect(autoBreathAt(notes, 3.5)).not.toBe(autoBreathAt(notes, 2.5));
    expect(autoBreathAt(notes, 2.99)).toBe(0); // petite coupure avant de répéter
  });
});

describe("mode Apprendre : le jeu attend", () => {
  const notes = N([72, 0, 1], [72, 1, 2], [74, 2, 3]);
  it("n'avance que sur la bonne note soufflée", () => {
    const g = new WaitingGuide(notes, { autoBreath: false });
    expect(g.input(0, { breath: 0, pitch: 72 })).toBe("attend");
    expect(g.input(0.1, { breath: 1, pitch: 74 })).toBe("fausse");
    expect(g.input(0.5, { breath: 1, pitch: 72 })).toBe("juste");
    expect(g.index).toBe(1);
  });
  it("demande un nouveau souffle pour répéter la même note", () => {
    const g = new WaitingGuide(notes, { autoBreath: false });
    g.input(0, { breath: 1, pitch: 72 });
    expect(g.input(5, { breath: 1, pitch: 72 })).toBe("attend");
    expect(g.input(5.1, { breath: 2, pitch: 72 })).toBe("juste");
    expect(g.input(5.6, { breath: 2, pitch: 74 })).toBe("juste");
    expect(g.done).toBe(true);
  });
  it("en souffle automatique, laisse sonner la note avant de passer à la suivante", () => {
    const g = new WaitingGuide(notes, { autoBreath: true });
    expect(g.input(0, { breath: 0, pitch: 72 })).toBe("juste");
    expect(g.input(0.05, { breath: 0, pitch: 72 })).toBe("attend");
    expect(g.input(2, { breath: 0, pitch: 72 })).toBe("juste");
  });
});
