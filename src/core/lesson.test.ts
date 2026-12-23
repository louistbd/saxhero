import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { buildLessons, drillNotes, groupNotes, type NotesStep } from "./lesson";
import { compileScore } from "./notation";

const named = (midi: number): { midi: number; pitch: { step: "C"; alter: 0; octave: number } } => ({ midi, pitch: { step: "C", alter: 0, octave: 4 } });

describe("petits groupes de notes", () => {
  it("jamais plus de trois à la fois, sans laisser une note seule quand on peut l'éviter", () => {
    expect([1, 2, 3, 4, 5, 7].map((n) => groupNotes(Array.from({ length: n }, (_, i) => i)).map((g) => g.length)))
      .toEqual([[1], [2], [3], [2, 2], [3, 2], [3, 2, 2]]);
  });
  it("l'exercice ne répète jamais la même note deux fois de suite et redemande tout de mémoire", () => {
    for (const [fresh, known] of [[[65, 69], []], [[65, 69, 70], []], [[72], [65, 69]], [[72, 67], [65, 69, 70]]] as const) {
      const { notes, memoryFrom } = drillNotes(fresh.map(named), known.map(named));
      notes.forEach((n, i) => { if (i) expect(n.midi).not.toBe(notes[i - 1]!.midi); });
      const recalled = new Set(notes.slice(memoryFrom).map((n) => n.midi));
      for (const m of fresh) {
        expect(notes.slice(0, memoryFrom).some((n) => n.midi === m)).toBe(true);
        expect(recalled.has(m)).toBe(true);
      }
    }
  });
});

describe("parcours tiré des vrais morceaux", () => {
  for (const song of SONGS) {
    const score = compileScore(song);
    const chapters = buildLessons(score);
    it(`${song.title} : on ne joue une phrase qu'avec des notes déjà vues`, () => {
      const known = new Set<number>();
      for (const step of chapters.flatMap((c) => c.steps)) {
        if (step.kind === "notes") {
          expect(step.fresh.length).toBeLessThanOrEqual(3);
          step.exercise.notes.forEach((n) => known.add(n.midi));
        }
        if (step.kind === "phrase") {
          const notes = score.notes.slice(step.from, step.to + 1);
          expect(notes.length).toBeGreaterThanOrEqual(3);
          expect(notes.length).toBeLessThanOrEqual(10);
          for (const n of notes) expect(known.has(n.midi)).toBe(true);
        }
      }
      expect(known).toEqual(new Set(score.notes.map((n) => n.midi)));
    });
    it(`${song.title} : chaque partie finit par l'enchaînement, et chaque étape a son nom`, () => {
      for (const c of chapters) expect(c.steps.at(-1)!.kind).toBe("enchainement");
      const ids = chapters.flatMap((c) => c.steps.map((s) => s.id));
      expect(new Set(ids).size).toBe(ids.length);
      const midis = chapters.flatMap((c) => c.steps).filter((s): s is NotesStep => s.kind === "notes").flatMap((s) => s.id.slice(6).split("-"));
      expect(new Set(midis).size).toBe(midis.length);
    });
  }
});
