import { describe, expect, it } from "vitest";
import { compileScore, makeTimeline } from "../core/notation";
import { SONGS } from "../songs";
import { expectedNotes } from "./engine";
import { brightness, nuance } from "./timbre";

describe("fausse note sourde", () => {
  const timeline = makeTimeline(compileScore(SONGS.find((s) => s.id === "saints")!), 1);
  const first = timeline.notes[0]!;
  const midi = timeline.score.notes[0]!.midi;
  const expects = expectedNotes({ timeline, fromTick: 0, startAt: 10 });

  it("accepte la note écrite, même un peu en avance, et refuse la voisine", () => {
    expect(expects(midi, 10 + first.start + 0.05)).toBe(true);
    expect(expects(midi, 10 + first.start - 0.15)).toBe(true);
    expect(expects(midi + 1, 10 + first.start + 0.05)).toBe(false);
  });
  it("laisse jouer librement loin de toute note écrite", () => {
    expect(expects(midi + 1, 10 + first.start - 1)).toBe(true);
  });
  it("assombrit la fausse note et joue l'aigu moins fort", () => {
    expect(brightness(65, true)).toBeLessThan(brightness(65, false) / 3);
    expect(nuance(80, 1)).toBeLessThan(nuance(65, 1));
  });
});
