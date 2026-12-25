import { describe, expect, it } from "vitest";
import { compileScore, makeTimeline, TICKS, type SongSource } from "../core/notation";
import { fileTime, rateOf } from "../core/recording";
import { cueOf } from "./music";

/** Huit mesures à 120, et une musique qui commence 3 s après le début du fichier. */
const song = (first = 3, cents = 0): SongSource => ({
  id: "partition-swing-x", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 8 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0,
  melody: Array.from({ length: 8 }, () => "C5:1").join(" | "), chords: Array.from({ length: 8 }, () => "C").join(" | "), sections: [{ name: "A", from: 1, to: 8 }], style: "swing",
  recording: { id: "a", file: "a.mp3", seconds: 60, gain: 0.5, cents, beats: Array.from({ length: 33 }, (_, i) => first + i * 0.5) },
});
const BAR = 4 * TICKS;
const cue = (o: { first?: number; cents?: number; speed?: number; from?: number; to?: number; countIn?: number }): ReturnType<typeof cueOf> =>
  cueOf(makeTimeline(compileScore(song(o.first, o.cents)), o.speed ?? 1), { fromTick: (o.from ?? 0) * BAR, toTick: (o.to ?? 8) * BAR, startAt: 100, countInBeats: o.countIn ?? 0 });

describe("à quel moment du fichier commencer", () => {
  it("le premier temps de la partition tombe sur celui de la musique", () => {
    const c = cue({});
    expect(c.from + (100 - c.at)).toBeCloseTo(3);
    expect(c.pace).toBe(1);
  });
  it("sans décompte, elle entre juste avant, pour que la première attaque soit entière", () => {
    const c = cue({});
    expect(c.at).toBeLessThan(100);
    expect(c.at).toBeGreaterThan(99.9);
    expect(c.full).toBeLessThanOrEqual(100);
  });
  it("pendant le décompte, la musique arrive déjà, de plus en plus fort", () => {
    const c = cue({ countIn: 4 });
    expect(c.at).toBeCloseTo(98);
    expect(c.from).toBeCloseTo(1);
    expect(c.full).toBeCloseTo(100);
  });
  it("si le fichier n'a rien avant, elle attend son début", () => {
    const c = cue({ first: 0.5, countIn: 4 });
    expect(c.from).toBe(0);
    expect(c.at).toBeCloseTo(99.5);
    // La partition commence avant le fichier : une levée.
    const early = cue({ first: -1 });
    expect(early.from).toBe(0);
    expect(early.at).toBeCloseTo(101);
    expect(early.full).toBeGreaterThanOrEqual(early.at);
  });
  it("au milieu d'un morceau, elle reprend au bon endroit et s'arrête avec le passage", () => {
    const c = cue({ from: 2, to: 4 });
    expect(c.from + (100 - c.at)).toBeCloseTo(3 + 4);
    expect(c.end).toBeCloseTo(104);
    expect(c.fade).toBeLessThan(c.end);
  });
  it("à la fin du morceau, elle s'éteint doucement", () => {
    const c = cue({});
    expect(c.end).toBeGreaterThan(116);
    expect(c.end - c.fade).toBeGreaterThan(1.5);
  });
  it("au ralenti, et avec un disque désaccordé, chaque instant reste le bon", () => {
    const o = { speed: 0.7, cents: 20, from: 3, countIn: 4 };
    const c = cue(o);
    const { recording } = song(3, 20);
    expect(c.pitch).toBeCloseTo(rateOf(recording!));
    expect(c.pace).toBeCloseTo(0.7 * rateOf(recording!));
    // À 100 s, on est au début de la quatrième mesure.
    const start = makeTimeline(compileScore(song(3, 20)), 0.7).seconds(3 * BAR);
    expect(c.from + (100 - c.at) * c.pace).toBeCloseTo(fileTime(recording!, 0.7, start));
    expect(c.from + (100 - c.at) * c.pace).toBeCloseTo(3 + 12 * 0.5);
  });
});
