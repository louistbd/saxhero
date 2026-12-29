import { describe, expect, it } from "vitest";
import { INSTRUMENTS } from "./instruments";
import { listen, loudnessOf, NoMusic } from "./listen";
import { compileScore, TICKS } from "./notation";
import { firstWish, recordedTune } from "./recorded";
import { band } from "./sound.fixture";
import type { TuneNote } from "./transcribe";
import { tuneSong } from "./tune";
import { finish } from "./work";

const LOUD = 0.065;
const AIR: readonly TuneNote[] = [
  [64, 0, 48], [67, 48, 48], [69, 96, 96], [67, 192, 24], [64, 216, 24], [62, 240, 48], [60, 288, 96],
  [62, 384, 48], [62, 432, 48], [64, 480, 48], [65, 528, 48], [67, 576, 192],
].map(([midi, tick, ticks]) => ({ midi: midi!, tick: tick! + 2 * 192, ticks: ticks! }));
const twice = [...AIR, ...AIR.map((n) => ({ ...n, tick: n.tick + 4 * 192 }))];

describe("le jeu écoute un enregistrement", () => {
  const played = band({ bpm: 116, beats: 4, bars: 12, melody: twice, start: 0.7, cents: 20 });

  it("et en tire une partition qu'on peut jouer par-dessus", () => {
    const heard = finish(listen(played.left, played.right));
    expect(heard.meter.beats).toBe(4);
    expect(Math.abs(heard.cents - 20)).toBeLessThan(5);
    const song = tuneSong(recordedTune(heard, { ...firstWish(heard, "essai.mp3"), amount: "toutes" }, { id: "a", file: "essai.mp3" }, "sax"));
    expect(Math.abs(song.bpm - 116)).toBeLessThanOrEqual(2);
    const { notes } = compileScore(song);
    const same = twice.filter((n) => notes.some((m) => m.tick === n.tick && (m.midi + INSTRUMENTS.sax.transposition - n.midi) % 12 === 0));
    expect(same.length).toBeGreaterThanOrEqual(twice.length - 2);
    expect(notes.length).toBeLessThanOrEqual(twice.length + 4);
    expect(notes.every((n) => n.tick % (TICKS / 4) === 0 || n.tick % 16 === 0)).toBe(true);
  });

  it("et les accords du petit orchestre, temps par temps", () => {
    const heard = finish(listen(played.left, played.right));
    const { beats, chords } = recordedTune(heard, { ...firstWish(heard, "essai.mp3"), amount: "toutes" }, { id: "a", file: "essai.mp3" }, "sax").recording!;
    // Une mesure par accord : do, fa, sol, do. Avant et après la musique, rien à trouver.
    const right = beats.slice(0, -1).flatMap((at, i) => {
      const bar = Math.floor((at + 0.05 - 0.7) / (240 / 116));
      return bar < 0 || bar >= 12 ? [] : [chords![i]!.replace("7", "") === "CFGC"[bar % 4]];
    });
    expect(right.length).toBeGreaterThanOrEqual(46);
    expect(right.filter(Boolean).length / right.length).toBeGreaterThan(0.93);
  });

  it("et la place de celui qui joue l'air : ici, au milieu ; rien si le disque est en mono", () => {
    const wide = band({ bpm: 116, beats: 4, bars: 12, melody: twice, start: 0.7, wide: true });
    const { hush, gain } = finish(listen(wide.left, wide.right));
    expect(hush!.places).toEqual([{ from: 0, side: Math.PI / 4 }]);
    expect(hush!.gain).toBeGreaterThanOrEqual(gain);
    const mono = wide.left.map((v, i) => (v + wide.right[i]!) / 2);
    expect(finish(listen(mono, mono)).hush).toBeUndefined();
  });

  it("même quand deux solistes se relaient, l'un tout à gauche et l'autre tout à droite, comme sur un disque de jazz de 1960", () => {
    const HALF = 6 * 192;
    const duet = band({ bpm: 116, beats: 4, bars: 12, melody: twice, start: 0.7, loud: 0.7, place: (tick) => (tick < HALF ? -0.95 : 0.95) });
    const { heard, hush } = finish(listen(duet.left, duet.right));
    const same = twice.filter((n) => heard.some((h) => h.midi === n.midi && Math.abs(h.start - duet.seconds(n.tick)) < 0.06));
    expect(same.length).toBeGreaterThanOrEqual(twice.length - 2);
    expect(heard.length).toBeLessThanOrEqual(twice.length + 1);
    // Et « Baisser la voix » baisse chacun à son tour.
    const { places } = hush!;
    expect(places).toHaveLength(2);
    expect(places[0]!.side).toBeLessThan(0.1);
    expect(places[1]!.side).toBeGreaterThan(1.47);
    expect(Math.abs(places[1]!.from - duet.seconds(HALF))).toBeLessThan(1.5);
  });

  it("dit où il en est, sans jamais reculer", () => {
    const steps = [...listen(played.left.subarray(0, 22050 * 8), played.right.subarray(0, 22050 * 8))];
    expect(steps.length).toBeGreaterThan(10);
    expect(steps[0]).toBeLessThan(0.1);
    expect(steps.at(-1)).toBeGreaterThan(0.9);
    for (const [i, v] of steps.entries()) expect(v).toBeGreaterThanOrEqual(steps[i - 1] ?? 0);
  });

  it("refuse le silence", () => {
    const nothing = new Float32Array(22050 * 10);
    expect(() => finish(listen(nothing, nothing))).toThrow(NoMusic);
  });
});

describe("le volume", () => {
  const wave = (level: number): Float32Array => Float32Array.from({ length: 22050 * 6 }, (_, i) => level * Math.sin(i / 10));
  it("ramène tous les enregistrements au même niveau", () => {
    for (const level of [0.03, 0.1, 0.9]) {
      const w = wave(level);
      expect(loudnessOf(w, w) * (level / Math.SQRT2)).toBeCloseTo(LOUD, 2);
    }
  });
  it("ne compte pas les silences", () => {
    const w = wave(0.4);
    const holes = Float32Array.from([...w, ...new Float32Array(22050 * 6)]);
    expect(loudnessOf(holes, holes)).toBeCloseTo(loudnessOf(w, w), 2);
  });
  it("ne pousse jamais jusqu'à saturer", () => {
    const quiet = new Float32Array(22050 * 6).map((_, i) => (i % 22050 === 0 ? 0.9 : 0.01 * Math.sin(i / 10)));
    expect(loudnessOf(quiet, quiet) * 0.9).toBeLessThan(0.701);
  });
});
