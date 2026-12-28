import { describe, expect, it } from "vitest";
import { chordsHeard } from "./chordEar";
import { parseChords } from "./notation";
import { tonesOf } from "./tones.fixture";

/** Un temps toutes les demi-secondes ; `text` : un accord par temps, ou un par mesure. */
const BEAT = 0.5;
const heard = (cells: readonly string[], beats: 3 | 4 = 4, times?: readonly number[]): readonly string[] => {
  const each = cells.flatMap((c) => { const names = c.split(" "); return names.flatMap((n) => Array<string>(beats / names.length).fill(n)); });
  const tones = tonesOf(each.map((symbol, i) => ({ at: i * BEAT, symbol })), each.length * BEAT + 0.2);
  return chordsHeard(tones, times ?? Array.from({ length: each.length + 1 }, (_, i) => i * BEAT), beats)!;
};
const bars = (names: readonly string[], beats: number): string[] => Array.from({ length: names.length / beats }, (_, i) => [...new Set(names.slice(i * beats, (i + 1) * beats))].join(" "));

describe("les accords d'un enregistrement", () => {
  it("se retrouvent temps par temps : majeurs, mineurs, septièmes et diminués", () => {
    const grid = ["C", "Am", "Dm7", "G7", "C", "C7", "F", "Fm", "C", "Bm7b5 E7", "Am7", "D7", "F F#dim7", "C G7", "C", "C"];
    expect(bars(heard(grid), 4)).toEqual(grid);
  });
  it("dans les douze tons", () => {
    const names = "C Db D Eb E F Gb G Ab A Bb B".split(" ");
    for (let up = 0; up < 12; up++) {
      const at = (step: number, quality: string): string => names[(step + up) % 12]! + quality;
      const grid = [at(0, ""), at(9, "m7"), at(2, "m7"), at(7, "7"), at(0, ""), at(5, ""), at(7, "7"), at(0, "")];
      // Mêmes sons, quel que soit le nom : ré♭ ou do♯.
      const sounds = (list: readonly string[]) => list.map((c) => { const { root, intervals } = parseChords(c); return [root, ...intervals]; });
      expect(sounds(bars(heard(grid), 4)), `un demi-ton plus haut, ${up} fois`).toEqual(sounds(grid));
    }
  });
  it("à trois temps", () => {
    const grid = ["F", "Dm", "Gm7", "C7", "F", "Bb", "C7", "F"];
    expect(bars(heard(grid, 3), 3)).toEqual(grid);
  });
  it("avant et après le son, l'accord voisin dure", () => {
    const times = Array.from({ length: 8 * 4 + 9 }, (_, i) => (i - 4) * BEAT);
    const names = heard(["G", "G", "C", "C", "D7", "D7", "G", "G"], 4, times);
    expect(names.length).toBe(times.length - 1);
    expect(bars(names, 4)).toEqual(["G", "G", "G", "C", "C", "D7", "D7", "G", "G", "G"]);
  });
  it("sans rien à entendre, il n'y en a pas", () => {
    expect(chordsHeard(new Float32Array(48 * 200), [0, 1, 2, 3, 4], 4)).toBeUndefined();
  });
});
