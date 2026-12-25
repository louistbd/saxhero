import { describe, expect, it } from "vitest";
import { loudest } from "./stretch.fixture";
import { Stretcher } from "./stretch";
import { attacksOf, findBeats, RATE } from "../core/pulse";
import { band } from "../core/sound.fixture";
import { finish } from "../core/work";

const wave = (hz: number, seconds: number, level = 0.5): Float32Array => Float32Array.from({ length: seconds * RATE }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / RATE));
const rms = (a: Float32Array): number => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);

describe("ralentir un son", () => {
  it("garde la hauteur, et la force, d'un son tenu", () => {
    for (const hz of [82, 220, 440, 987]) for (const pace of [0.4, 0.7, 0.95]) {
      const source = wave(hz, 6);
      const [slow] = new Stretcher([source], RATE, { from: 0.5, pace, pitch: 1 }).read(0, 4 * RATE);
      expect(Math.abs(loudest(slow!, RATE) - hz), `${hz} Hz à ${pace}`).toBeLessThan(hz * 0.006);
      // Sans trou ni bosse : aucun dixième de seconde ne s'écarte de l'ensemble.
      for (let i = 0; i + RATE / 10 < slow!.length; i += RATE / 10) expect(rms(slow!.subarray(i, i + RATE / 10)) / rms(source), `${hz} Hz à ${pace}`).toBeGreaterThan(0.93);
    }
  });
  it("étire les temps, tous de la même façon", () => {
    const { left, right, beats } = band({ bpm: 120, beats: 4, bars: 16 });
    const from = 0.2, pace = 0.7;
    const [l, r] = new Stretcher([left, right], RATE, { from, pace, pitch: 1 }).read(0, Math.floor(((left.length / RATE - from) / pace) * RATE));
    const mono = l!.map((v, i) => (v + r![i]!) / 2);
    const found = findBeats(finish(attacksOf(mono)), mono.length / RATE);
    const wanted = beats.map((b) => (b - from) / pace);
    for (const b of wanted.slice(4, -4)) expect(Math.min(...found.map((f) => Math.abs(f - b)))).toBeLessThan(0.02);
  });
  it("un disque accordé trop haut se lit un rien plus grave", () => {
    const pitch = 2 ** (-30 / 1200);
    const [slow] = new Stretcher([wave(440, 5)], RATE, { from: 0, pace: 0.6 * pitch, pitch }).read(0, 4 * RATE);
    expect(Math.abs(loudest(slow!, RATE) - 440 * pitch)).toBeLessThan(1.5);
  });
  it("les morceaux se raccordent : deux lectures de suite valent une longue", () => {
    const { left, right } = band({ bpm: 100, beats: 4, bars: 4 });
    const one = new Stretcher([left, right], RATE, { from: 0.3, pace: 0.8, pitch: 1 }).read(0, 60000);
    const two = new Stretcher([left, right], RATE, { from: 0.3, pace: 0.8, pitch: 1 });
    const [a, b] = [two.read(0, 25000), two.read(24000, 36000)];
    for (const side of [0, 1]) {
      for (let i = 0; i < 25000; i += 97) expect(a[side]![i]!).toBeCloseTo(one[side]![i]!, 6);
      for (let i = 0; i < 36000; i += 97) expect(b[side]![i]!).toBeCloseTo(one[side]![24000 + i]!, 6);
    }
  });
  it("avant le début et après la fin du fichier, c'est le silence", () => {
    const [slow] = new Stretcher([wave(300, 1)], RATE, { from: 0.8, pace: 0.5, pitch: 1 }).read(0, RATE);
    expect(rms(slow!.subarray(0, RATE / 4))).toBeGreaterThan(0.3);
    expect(rms(slow!.subarray(RATE * 0.6))).toBe(0);
    expect(slow!.every(Number.isFinite)).toBe(true);
  });
  it("saute sans planter si on demande un morceau plus loin", () => {
    const source = wave(440, 8);
    const late = new Stretcher([source], RATE, { from: 0, pace: 0.7, pitch: 1 });
    late.read(0, 4000);
    expect(rms(late.read(6 * RATE, 8000)[0]!) / rms(source)).toBeGreaterThan(0.9);
  });
});
