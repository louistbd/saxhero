import { describe, expect, it } from "vitest";
import { compileScore, type SongSource } from "./notation";
import { barResults, hardestPassage, type BarResult } from "./stumbles";

const song: SongSource = {
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2",
  bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0, style: "swing",
  melody: "r:1 | F4:4 A4:4 Bb4:4 G4:4 | C5:2 D5:2~ | D5:2 F4:2", chords: "Ab | Ab | Ab | Ab", sections: [{ name: "Thème", from: 1, to: 4 }],
};
/** Tant de notes ratées dans chaque mesure, sur quatre. */
const bars = (...missed: number[]): BarResult[] => missed.map((m) => ({ notes: 4, missed: m }));
const whole = (n: number): SongSource["sections"] => [{ name: "Thème", from: 1, to: n }];

describe("le morceau, mesure par mesure", () => {
  it("compte chaque note dans la mesure où elle commence", () => {
    expect(barResults(compileScore(song), new Set([1, 5]))).toEqual([
      { notes: 0, missed: 0 }, { notes: 4, missed: 1 }, { notes: 2, missed: 1 }, { notes: 1, missed: 0 },
    ]);
  });
});

describe("le passage à reprendre", () => {
  it("ne propose rien pour une seule faute", () => {
    expect(hardestPassage(bars(0, 0, 1, 0, 0, 0, 0, 0), whole(8))).toBeUndefined();
  });
  it("prend les quatre mesures où il y a eu le plus de fautes", () => {
    expect(hardestPassage(bars(1, 0, 0, 0, 0, 2, 3, 1, 1, 0, 0, 0), whole(12))).toEqual({ from: 6, to: 9, missed: 7 });
  });
  it("à égalité, commence où commence une phrase", () => {
    expect(hardestPassage(bars(0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0), whole(16))).toEqual({ from: 9, to: 12, missed: 3 });
  });
  it("les phrases se comptent depuis le début de chaque partie", () => {
    const sections = [{ name: "Introduction", from: 1, to: 2 }, { name: "Thème", from: 3, to: 10 }];
    expect(hardestPassage(bars(0, 0, 0, 0, 0, 0, 0, 2, 0, 0), sections)).toEqual({ from: 7, to: 10, missed: 2 });
  });
  it("laisse de côté les mesures où il n'y a rien à jouer", () => {
    const silent: BarResult = { notes: 0, missed: 0 };
    expect(hardestPassage([silent, silent, ...bars(3, 1), silent], whole(5))).toEqual({ from: 3, to: 4, missed: 4 });
  });
  it("tient aussi dans un morceau plus court que quatre mesures", () => {
    expect(hardestPassage(bars(1, 1), whole(2))).toEqual({ from: 1, to: 2, missed: 2 });
  });
});
