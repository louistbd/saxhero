import { describe, expect, it } from "vitest";
import { findBars, leadOf, pitchesOf, tuningOf, type Heard } from "./ear";
import { TICKS } from "./notation";
import { attacksOf, findBeats } from "./pulse";
import { band, type Piece, type Rendered } from "./sound.fixture";
import type { TuneNote } from "./transcribe";
import { finish } from "./work";

const mono = ({ left, right }: Rendered): Float32Array => left.map((v, i) => (v + right[i]!) / 2);
/** Un air de tous les jours : gamme, sauts, notes tenues et notes répétées. En hauteurs réelles. */
const AIR: readonly TuneNote[] = [
  [60, 0, 48], [62, 48, 48], [64, 96, 48], [67, 144, 48], [69, 192, 96], [67, 288, 96],
  [65, 384, 24], [64, 408, 24], [62, 432, 48], [62, 480, 48], [62, 528, 48], [60, 576, 192],
  [72, 768, 72], [71, 840, 24], [69, 864, 48], [67, 912, 48], [64, 960, 96], [64, 1056, 96],
  [62, 1152, 48], [64, 1200, 24], [65, 1224, 24], [67, 1248, 48], [59, 1296, 48], [60, 1344, 192],
].map(([midi, tick, ticks]) => ({ midi: midi!, tick: tick!, ticks: ticks! }));

const listen = (piece: Omit<Piece, "melody"> & { melody?: readonly TuneNote[] }): { played: Rendered; heard: readonly Heard[] } => {
  const played = band(piece);
  const attacks = finish(attacksOf(mono(played)));
  const pitches = finish(pitchesOf(played.left, played.right, finish(tuningOf(played.left, played.right))));
  return { played, heard: leadOf(pitches, attacks) };
};
/** Notes de l'air retrouvées : la bonne hauteur, au bon moment. */
const found = (melody: readonly TuneNote[], { played, heard }: { played: Rendered; heard: readonly Heard[] }): number =>
  melody.filter((n) => heard.some((h) => h.midi === n.midi && Math.abs(h.start - played.seconds(n.tick)) < 0.05)).length;

describe("l'accord d'un enregistrement", () => {
  it.each([0, 30, -25, 45])("se mesure : %i centièmes de demi-ton", (cents) => {
    const { left, right } = band({ bpm: 120, beats: 4, bars: 8, melody: AIR, cents });
    expect(Math.abs(finish(tuningOf(left, right)) - cents)).toBeLessThan(5);
  });
});

describe("l'air d'un enregistrement", () => {
  it("se retrouve par-dessus l'orchestre, notes répétées comprises", () => {
    const heard = listen({ bpm: 112, beats: 4, bars: 8, melody: AIR });
    expect(found(AIR, heard)).toBeGreaterThanOrEqual(AIR.length - 1);
    expect(heard.heard.length).toBeLessThanOrEqual(AIR.length + 3);
  });

  it("se retrouve quand tout le disque est un peu trop haut", () => {
    expect(found(AIR, listen({ bpm: 112, beats: 4, bars: 8, melody: AIR, cents: 40 }))).toBeGreaterThanOrEqual(AIR.length - 1);
  });

  it("se retrouve chanté dans le grave", () => {
    const low = AIR.map((n) => ({ ...n, midi: n.midi - 7 }));
    expect(found(low, listen({ bpm: 112, beats: 4, bars: 8, melody: low }))).toBeGreaterThanOrEqual(AIR.length - 2);
  });

  it("laisse les silences", () => {
    const first = AIR.slice(0, 6), later = AIR.slice(0, 6).map((n) => ({ ...n, tick: n.tick + 5 * 4 * TICKS }));
    const { played, heard } = listen({ bpm: 112, beats: 4, bars: 8, melody: [...first, ...later], loud: 2 });
    const [from, to] = [played.seconds(2.5 * 4 * TICKS), played.seconds(4.8 * 4 * TICKS)];
    const sounding = heard.reduce((s, n) => s + Math.max(0, Math.min(n.end, to) - Math.max(n.start, from)), 0);
    expect(sounding / (to - from)).toBeLessThan(0.35);
  });

  it("n'existe pas dans le silence", () => {
    const nothing = new Float32Array(22050 * 5);
    expect(leadOf(finish(pitchesOf(nothing, nothing, 0)), finish(attacksOf(nothing)))).toEqual([]);
  });
});

describe("les mesures d'un enregistrement", () => {
  const bars = (piece: Piece): { found: ReturnType<typeof findBars>; first: number } => {
    const played = band(piece);
    const attacks = finish(attacksOf(mono(played)));
    const beats = findBeats(attacks, played.left.length / 22050);
    return { found: findBars(beats, attacks, finish(pitchesOf(played.left, played.right, 0))), first: beats.findIndex((b) => Math.abs(b - played.beats[0]!) < 0.05) };
  };
  it("se trouvent à quatre temps", () => {
    const { found, first } = bars({ bpm: 120, beats: 4, bars: 12, melody: AIR, start: 1.3 });
    expect(found.beats).toBe(4);
    expect(found.first % 4).toBe(first % 4);
  });
  it("se trouvent à trois temps", () => {
    const { found, first } = bars({ bpm: 120, beats: 3, bars: 16, start: 0.9 });
    expect(found.beats).toBe(3);
    expect(found.first % 3).toBe(first % 3);
  });
});
