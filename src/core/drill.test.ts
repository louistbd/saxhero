import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { drillsIn, type Drill } from "./drill";
import { INSTRUMENTS } from "./instruments";
import { compileScore, type SongSource } from "./notation";
import { songFor } from "./transpose";

/** Un petit morceau de douze mesures. */
const song = (id: string, bpm: number, phrases: readonly string[], level: SongSource["level"] = "Facile"): SongSource => ({
  id, title: id, credit: "Essai", level, mood: "", preview: { from: 1, to: 1 }, reed: "2", bpm, beats: 4, beatUnit: 4, swing: 0, fifths: 0,
  melody: phrases.join(" | "), chords: Array(12).fill("C").join(" | "), sections: [{ name: "A", from: 1, to: 8 }, { name: "B", from: 9, to: 12 }], style: "swing",
});
/** Sans sol♯, puis avec un sol♯ où l'on arrive trois fois, puis huit fois le même. */
const NONE = "G4:4 A4:4 G4:4 A4:4 | G4:4 A4:4 B4:2 | G4:1 | r:1";
const THREE = "G4:4 G#4:4 A4:4 G#4:4 | G4:4 G#4:4 A4:2 | G4:1 | r:1";
const SAME = "G#4:4 G#4:4 G#4:4 G#4:4 | G#4:4 G#4:4 G#4:4 G#4:4 | G#4:1 | r:1";
const bars = (drills: readonly Drill[] = []): unknown[] => drills.map((d) => [d.song.id, d.from, d.to, d.times]);

describe("où travailler une note", () => {
  it("choisit les mesures où l'on y arrive le plus souvent en venant d'ailleurs, sans les silences du bout", () => {
    // La répéter sur place n'apprend pas à la trouver.
    expect(bars(drillsIn([song("un", 100, [NONE, THREE, SAME])]).get(68))).toEqual([["un", 5, 7, 3]]);
    expect(bars(drillsIn([song("un", 100, [NONE, NONE, SAME])]).get(68))).toEqual([["un", 9, 11, 1]]);
  });
  it("n'a rien à proposer pour une note que les morceaux ne jouent pas", () => {
    expect(drillsIn([song("un", 100, [NONE, THREE, SAME])]).get(90)).toBeUndefined();
  });
  it("un passage par morceau : d'abord celui où elle revient le plus, puis le plus calme", () => {
    const songs = [song("rapide", 220, [THREE, THREE, NONE]), song("rare", 60, [NONE, NONE, SAME]), song("calme", 80, [NONE, THREE, THREE])];
    expect(bars(drillsIn(songs).get(68))).toEqual([["calme", 5, 7, 3], ["rapide", 1, 3, 3], ["rare", 9, 11, 1]]);
  });
  it("quatre fois suffisent : au-delà, un morceau plus calme vaut mieux", () => {
    const often = "G4:4 G#4:4 A4:4 G#4:4 | G4:4 G#4:4 A4:4 G#4:4 | G4:4 G#4:4 A4:4 G#4:4 | G4:1";
    const enough = "G4:4 G#4:4 A4:4 G#4:4 | G4:4 G#4:4 A4:4 G#4:4 | G4:1 | r:1";
    expect(bars(drillsIn([song("rapide", 220, [often, NONE, NONE]), song("calme", 80, [enough, NONE, NONE])]).get(68))).toEqual([["calme", 1, 3, 4], ["rapide", 1, 4, 6]]);
  });
  it("un morceau difficile ne passe devant que si la note y revient nettement plus", () => {
    const four = "G4:4 G#4:4 A4:4 G#4:4 | G4:4 G#4:4 A4:4 G#4:4 | G4:1 | r:1";
    const hard = song("difficile", 220, [four, NONE, NONE], "Difficile");
    expect(bars(drillsIn([hard, song("simple", 100, [THREE, NONE, NONE])]).get(68))).toEqual([["simple", 1, 3, 3], ["difficile", 1, 3, 4]]);
    expect(bars(drillsIn([song("rare", 60, [SAME, NONE, NONE]), hard]).get(68))).toEqual([["difficile", 1, 3, 4], ["rare", 1, 3, 1]]);
  });
  it.each(["sax", "trompette"] as const)("dans le jeu, chaque note des morceaux a son passage, sur des morceaux différents (%s)", (id) => {
    const songs = SONGS.map((s) => songFor(s, id));
    const drills = drillsIn(songs);
    const { lowest, highest } = INSTRUMENTS[id];
    expect([...drills.keys()].sort((a, b) => a - b)).toEqual([...new Set(songs.flatMap((s) => compileScore(s).notes.map((n) => n.midi)))].sort((a, b) => a - b));
    for (const [midi, places] of drills) {
      expect(midi >= lowest && midi <= highest).toBe(true);
      expect(new Set(places.map((p) => p.song.id)).size, `${midi} : un seul passage par morceau`).toBe(places.length);
      for (const { song: s, from, to, times } of places) {
        const notes = compileScore(s).notes.filter((n) => n.measure + 1 >= from && n.measure + 1 <= to);
        expect(notes.filter((n) => n.midi === midi).length).toBeGreaterThanOrEqual(times);
        expect([notes[0]!.measure + 1, notes.at(-1)!.measure + 1]).toEqual([from, to]);
        expect(to - from).toBeLessThan(4);
      }
    }
  });
});
