import { describe, expect, it } from "vitest";
import { arrange, type NoteEvent } from "../audio/band";
import { primaryFingering } from "../core/fingerings";
import { compileScore, parseChords } from "../core/notation";
import { parsePitch, pitchToMidi, writtenToConcert } from "../core/pitch";
import { JAMS } from "./jams";

describe("grilles du jeu libre", () => {
  it.each(JAMS)("$name : l'orchestre joue chaque mesure, sans mélodie", ({ song, grid }) => {
    const score = compileScore(song);
    expect([score.notes.length, score.measures.length % grid.length]).toEqual([0, 0]);
    const events = arrange(score);
    for (const m of score.measures) expect(events.some((e) => e.tick >= m.tick && e.tick < m.tick + m.ticks)).toBe(true);
  });
  it.each(JAMS)("$name : aucune note proposée ne frotte avec un accord de repos", ({ notes, grid }) => {
    for (const symbol of grid.flatMap((bar) => bar.split(" "))) {
      const { root, intervals } = parseChords(symbol);
      // Sur un accord de septième, le frottement fait partie du blues.
      if (/^[A-G][#b]?(7|9|13)$/.test(symbol)) continue;
      for (const n of notes) {
        const above = (((writtenToConcert(pitchToMidi(parsePitch(n))) - root) % 12) + 12) % 12;
        expect(intervals.slice(0, 3).map((i) => (i + 1) % 12), `${n} sur ${symbol}`).not.toContain(above);
      }
    }
  });
  it.each(JAMS)("$name : les notes proposées vont du grave à l'aigu, sans le pouce", ({ notes }) => {
    const midis = notes.map((n) => pitchToMidi(parsePitch(n)));
    expect(midis).toEqual([...midis].sort((a, b) => a - b));
    for (const m of midis) expect(primaryFingering(m).has("octave")).toBe(false);
  });
  it.each(JAMS.filter((j) => j.song.style !== "house"))("$name : au bout de la boucle, la basse mène au premier accord", ({ song, grid }) => {
    const score = compileScore(song);
    const line = arrange(score).filter((e): e is NoteEvent => e.part === "bass" || e.part === "ebass");
    const first = parseChords(grid[0]!.split(" ")[0]!).bass;
    // La dernière note du tour est à deux demi-tons, une quarte ou une quinte du premier accord, ou dessus : jamais ailleurs.
    expect([0, 1, 2, 5, 7, 10, 11]).toContain((((line.at(-1)!.midi - first) % 12) + 12) % 12);
    expect(line.at(-1)!.tick).toBeGreaterThan(score.ticks - 60);
  });
  it("chacune a son décor et son nom", () => {
    expect(new Set(JAMS.map((j) => j.decor)).size).toBe(JAMS.length);
    expect(new Set(JAMS.map((j) => j.name)).size).toBe(JAMS.length);
  });
});
