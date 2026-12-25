import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { SONGS } from "../songs";
import { findChords, findKey, type HeardNote } from "./harmony";
import { tune } from "./midi.fixture";
import { compileScore, parseChords, TICKS, type Score, type SongSource } from "./notation";

const heard = (text: string, up = 0): HeardNote[] => tune(text).map((n) => ({ at: n.tick, end: n.tick + n.ticks, midi: n.midi + up }));
const cells = (beats: readonly string[], size: number): string[] => Array.from({ length: beats.length / size }, (_, i) => [...new Set(beats.slice(i * size, (i + 1) * size))].join(" "));

/** Ce qu'on entend d'un morceau du jeu, en hauteurs réelles. */
function playedBy(song: SongSource): { score: Score; melody: HeardNote[]; band: HeardNote[] } {
  const score = compileScore(song);
  return {
    score, melody: score.notes.map((n) => ({ at: n.tick, end: n.tick + n.ticks, midi: n.midi - 9 })),
    band: arrange(score).flatMap((e) => (e.part === "drums" ? [] : [{ at: e.tick, end: e.tick + e.ticks, midi: e.midi }])),
  };
}

describe("ton retrouvé", () => {
  it("dans presque tous les morceaux du jeu, même quand le fichier n'en dit rien", () => {
    const some = SONGS.filter((s, i) => s.beats !== 2 && i % 3 === 0);
    const wrong = some.filter((song) => {
      const { score, melody, band } = playedBy(song);
      return findKey(melody, band, { beats: song.beats, count: score.measures.length }).fifths !== song.fifths - 3;
    });
    expect(wrong.length / some.length).toBeLessThan(0.05);
  });
  it("en mineur aussi", () => {
    const air = heard("A4:4 E5:4 C5:4 A4:4 G#4:4 B4:4 E5:2 A4:4 C5:4 E5:4 D5:4 C5:4 B4:4 A4:2");
    expect(findKey(air, [], { beats: 4, count: 4 })).toEqual({ fifths: 0, minor: true });
  });
});

describe("accords retrouvés", () => {
  it("lit la basse et l'accompagnement, jusqu'à deux accords par mesure", () => {
    const melody = heard("F5:2 D5:2 E5:1 A5:2 F5:2 E5:2 C#5:2 D5:4 F5:4 B4:2 C5:1");
    const bass = heard("D2:2 G2:2 C2:1 F2:1 E2:2 A2:2 D2:2 G2:2 C2:1");
    const pads = ["D4:2 D4:2", "E4:1", "A3:1", "D4:2 G4:2", "F4:2 F4:2", "E4:1", "F4:2 F4:2", "B3:1", "C4:1", "Bb3:2 C#4:2", "C4:2 B3:2", "G3:1", "C4:2 B3:2", "G4:1", "E4:1", "G3:2 E4:2", "A3:2 D4:2", "C4:1"];
    const band = [...bass, ...pads.flatMap((text, i) => heard(text).map((n) => ({ ...n, at: n.at + (i % 6) * 192, end: n.end + (i % 6) * 192 })))];
    expect(cells(findChords(melody, band, { beats: 4, count: 6, fifths: 0 }), 4)).toEqual(["Dm7 G7", "C", "F", "Em7b5 A7", "Dm7 G7", "C"]);
  });
  it("trouve une grille à un air seul, sans jurer avec ses longues notes", () => {
    const air = heard("C5:4 C5:4 G5:4 G5:4 A5:4 A5:4 G5:2 F5:4 F5:4 E5:4 E5:4 D5:4 D5:4 C5:2");
    for (const [up, fifths, home] of [[0, 0, "C"], [3, -3, "Eb"]] as const) {
      const found = cells(findChords(air.map((n) => ({ ...n, midi: n.midi + up })), [], { beats: 4, count: 4, fifths }), 4);
      expect([found[0]!.split(" ")[0], found[3]!.split(" ").at(-1)]).toEqual([home, home]);
      expect(found.join(" ")).toMatch(/7/);
    }
  });
  it("sent le mineur", () => {
    const air = heard("A4:4 E5:4 C5:4 A4:4 G#4:4 B4:4 E5:2 A4:4 C5:4 E5:4 D5:4 C5:4 B4:4 A4:2");
    const found = cells(findChords(air, [], { beats: 4, count: 4, fifths: 0 }), 4);
    expect(found[0]).toMatch(/^Am/);
    expect(found[1]).toMatch(/E7/);
    expect(found[3]).toMatch(/Am6?$/);
  });
  it("à trois temps, garde un accord par mesure ; sans rien à entendre, garde celui d'avant", () => {
    const found = findChords(heard("C5:2. r:2. D5:2. C5:2."), heard("C2:2. r:2. G2:2. C2:2."), { beats: 3, count: 4, fifths: 0 });
    expect(found).toHaveLength(12);
    expect(cells(found, 3)[0]).toBe("C");
    expect(found[3]).toBe(found[4]);
    expect(findChords([], [], { beats: 4, count: 2, fifths: 1 })).toEqual(Array(8).fill("G"));
  });
  it("retrouve les grilles des morceaux du jeu : presque toutes avec l'orchestre, près de la moitié avec le sax seul", () => {
    const some = SONGS.filter((s, i) => s.beats !== 2 && i % 4 === 0);
    let [full, alone, all] = [0, 0, 0];
    for (const song of some) {
      const { score, melody, band } = playedBy(song);
      const beats = song.beats;
      const o = { beats, count: score.measures.length, fifths: song.fifths - 3 };
      const [a, b] = [findChords(melody, band, o), findChords(melody, [], o)];
      const root = (name: string): number => parseChords(name).root % 12;
      for (let beat = Math.floor(melody[0]!.at / TICKS); beat < a.length - beats; beat++) {
        const own = root(score.chords.findLast((c) => c.tick <= beat * TICKS)!.symbol);
        all++;
        if (root(a[beat]!) === own) full++;
        if (root(b[beat]!) === own) alone++;
      }
    }
    expect(full / all).toBeGreaterThan(0.88);
    expect(alone / all).toBeGreaterThan(0.42);
  });
});
