import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { compileScore, makeTimeline, parseChords } from "../core/notation";
import { HIGHEST_WRITTEN, LOWEST_WRITTEN } from "../core/pitch";
import { SONGS } from "./index";

for (const song of SONGS)
  describe(song.title, () => {
    // compileScore échoue si une seule mesure n'a pas le bon nombre de temps.
    const score = compileScore(song);
    it("a des mesures justes et une case d'accords par mesure", () => {
      expect(score.ticks).toBe(score.measures.length * score.measures[0]!.ticks);
    });
    it("reste dans l'étendue de l'alto", () => {
      for (const n of score.notes) {
        expect(n.midi).toBeGreaterThanOrEqual(LOWEST_WRITTEN);
        expect(n.midi).toBeLessThanOrEqual(HIGHEST_WRITTEN);
      }
    });
    it("n'utilise que des accords connus", () => {
      for (const c of score.chords) expect(() => parseChords(c.symbol)).not.toThrow();
    });
    it("a des sections qui couvrent tout le morceau sans trou", () => {
      let next = 1;
      for (const s of song.sections) {
        expect(s.from).toBe(next);
        next = s.to + 1;
      }
      expect(next - 1).toBe(score.measures.length);
    });
    it("dure autour d'une minute et a un orchestre qui joue jusqu'à la fin", () => {
      expect(makeTimeline(score, 1).duration).toBeGreaterThan(50);
      expect(makeTimeline(score, 1).duration).toBeLessThan(85);
      const events = arrange(score);
      expect(events.at(-1)!.tick).toBeGreaterThanOrEqual(score.measures.at(-1)!.tick);
      for (const part of ["bass", "piano", "drums"]) expect(events.filter((e) => e.part === part).length).toBeGreaterThan(40);
    });
  });

it("les Saints n'utilisent que fa sol la si♭ do, sans octave", () => {
  const notes = compileScore(SONGS.find((s) => s.id === "saints")!).notes;
  expect([...new Set(notes.map((n) => n.midi))].sort()).toEqual([65, 67, 69, 70, 72]);
});
