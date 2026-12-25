import { describe, expect, it } from "vitest";
import { WaitingGuide } from "./practice";
import { fingering } from "./keys";
import type { TimedNote } from "./notation";
import { trumpetNotes } from "./trumpet";

const N = (...list: [number, number, number][]): TimedNote[] =>
  list.map(([midi, start, end], index) => ({ index, midi, start, end }));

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
  it("à la trompette, les bons pistons suffisent, mais mêmes pistons veut dire nouveau souffle", () => {
    const [open, first] = [trumpetNotes(fingering()), trumpetNotes(fingering("p1"))];
    const g = new WaitingGuide(N([72, 0, 1], [67, 1, 2], [65, 2, 3]), { autoBreath: false });
    expect(g.input(0, { breath: 1, pitch: 0, pitches: first })).toBe("fausse");
    expect(g.input(1, { breath: 1, pitch: 0, pitches: open })).toBe("juste");
    expect(g.input(2, { breath: 1, pitch: 0, pitches: open })).toBe("attend");
    expect(g.input(3, { breath: 2, pitch: 0, pitches: open })).toBe("juste");
    expect(g.input(4, { breath: 2, pitch: 0, pitches: first })).toBe("juste");
    expect(g.done).toBe(true);
  });
});
