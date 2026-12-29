import { describe, expect, it } from "vitest";
import { riffOf, riffSounds, type Riff } from "./riff";
import type { TakeSound } from "./take";

/** Quatre temps d'une demi-seconde : une mesure dure deux secondes. */
const STRAIGHT = { bpm: 120, swing: 0.5, beats: 4 };
/** Des notes détachées : à quel temps, combien de temps, quelle hauteur. */
const played = (...notes: readonly (readonly [beat: number, long: number, midi?: number])[]): TakeSound[] =>
  notes.flatMap(([beat, long, midi = 67 + (Math.floor(beat) % 4)], i) => [{ at: beat / 2, breath: i + 1, pitch: midi }, { at: (beat + long) / 2, breath: 0, pitch: midi }]);
/** Où tombent ses notes, en temps depuis la première, et combien elles durent. */
const shape = (riff: Riff | undefined): number[][] | undefined => riff?.notes.map((n) => [n.at * 2, n.long * 2].map((x) => Math.round(x * 100) / 100));

describe("reprendre un riff", () => {
  it("le remet bien en place, sans changer la durée de ses notes", () => {
    const riff = riffOf(played([4.04, 0.4], [4.95, 0.4], [6.05, 0.9], [7.02, 0.3]), 7.5 / 2, STRAIGHT)!;
    expect([riff.bars, riff.period, riff.start]).toEqual([1, 2, 2]);
    expect(shape(riff)).toEqual([[0, 0.4], [1, 0.4], [2, 0.9], [3, 0.3]]);
    expect(riff.notes.map((n) => n.midi)).toEqual([67, 67, 69, 70]);
  });
  it("garde le balancement de l'orchestre", () => {
    const riff = riffOf(played([0, 0.5], [0.6, 0.3], [1, 0.5], [1.65, 0.3], [2, 1]), 1.6, { ...STRAIGHT, swing: 0.62 })!;
    expect(shape(riff)!.map(([at]) => at)).toEqual([0, 0.62, 1, 1.62, 2]);
  });
  it("part de sa première note, même avant la barre, et dure une, deux ou quatre mesures", () => {
    const bars = (last: number): number => {
      const riff = riffOf(played([3, 0.8], ...Array.from({ length: last }, (_, i) => [4 + i, 0.8] as const)), (4 + last) / 2, STRAIGHT)!;
      expect(riff.start).toBe(1.5);
      return riff.bars;
    };
    expect([1, 3, 4, 7, 8, 15].map(bars)).toEqual([1, 1, 2, 2, 4, 4]);
  });
  it("une dernière note tenue compte ; un doigt levé un peu tard, non", () => {
    expect(riffOf(played([0, 1], [1, 1], [2, 1], [3, 1.3]), 2.2, STRAIGHT)!.bars).toBe(1);
    const held = riffOf(played([0, 1], [1, 1], [2, 5]), 3.5, STRAIGHT)!;
    expect([held.bars, shape(held)!.at(-1)]).toEqual([2, [2, 5]]);
    // Elle s'arrête pour laisser recommencer le riff.
    expect(shape(riffOf(played([0, 1], [1, 1], [2, 1], [3, 1.3]), 2.2, STRAIGHT))!.at(-1)).toEqual([3, 1]);
  });
  it("compte le silence qu'on laisse avant de le lancer, mais pas une hésitation", () => {
    const notes = played([0, 0.8], [1, 0.8], [2, 0.8]);
    const bars = (beat: number): number => riffOf(notes, beat / 2, STRAIGHT)!.bars;
    // Tout de suite, une seconde après ; sur la barre d'après ; bien plus tard.
    expect([3, 5, 8, 9, 40].map(bars)).toEqual([1, 1, 2, 2, 1]);
  });
  it("prend la dernière phrase, et pas plus de quatre mesures", () => {
    const riff = riffOf(played([0, 1], [1, 1], [10, 1], [11, 1]), 6, STRAIGHT)!;
    expect([riff.start, riff.notes.length, riff.bars]).toEqual([5, 2, 1]);
    const long = riffOf(played(...Array.from({ length: 40 }, (_, i) => [i, 0.9] as const)), 20, STRAIGHT)!;
    expect([long.bars, long.notes.length, long.start]).toEqual([4, 16, 12]);
  });
  it("garde les notes liées, et finit celle qu'on tient encore", () => {
    const riff = riffOf([{ at: 0, breath: 1, pitch: 67 }, { at: 0.5, breath: 1, pitch: 69 }, { at: 1.04, breath: 2, pitch: 71 }], 1.5, STRAIGHT)!;
    expect(riff.notes).toEqual([
      { midi: 67, at: 0, long: 0.5, legato: false }, { midi: 69, at: 0.5, long: 0.5, legato: true }, { midi: 71, at: 1, long: expect.closeTo(0.46), legato: false },
    ]);
  });
  it("ne reprend pas deux fois la même phrase, et rien quand on n'a rien joué", () => {
    const notes = played([0, 1], [1, 1], [6, 1]);
    expect(riffOf([], 5, STRAIGHT)).toBeUndefined();
    expect(riffOf(notes, 5, STRAIGHT, 2)!.notes).toHaveLength(1);
    expect(riffOf(notes, 5, STRAIGHT, 3.2)).toBeUndefined();
  });
});

describe("un riff qui tourne", () => {
  const riff = riffOf([{ at: 1.5, breath: 1, pitch: 64 }, { at: 2, breath: 1, pitch: 67 }, { at: 2.4, breath: 0, pitch: 67 }, { at: 2.5, breath: 2, pitch: 69 }, { at: 3.5, breath: 0, pitch: 69 }], 3.6, STRAIGHT)!;
  const heard = (from: number, to: number): string => riffSounds(riff, from, to).map((s) => `${Math.round(s.at * 100) / 100}${s.breath ? `:${s.pitch}` : ""}`).join(" ");

  it("revient à la même place à chaque tour : une note liée reste liée, les autres repartent", () => {
    expect(heard(3.5, 7.5)).toBe("3.5:64 4:67 4.4 4.5:69 5.5:64 6:67 6.4 6.5:69 7.5");
    const breaths = riffSounds(riff, 3.5, 7.5).filter((s) => s.breath).map((s) => s.breath);
    expect(breaths).toEqual([1, 1, 2, 3, 3, 4]);
  });
  it("entre en route sans reprendre une note déjà commencée, et s'arrête net", () => {
    expect(heard(3.7, 6.2)).toBe("4:67 4.4 4.5:69 5.5:64 6:67 6.2");
    expect(heard(4.6, 5.4)).toBe("");
  });
});
