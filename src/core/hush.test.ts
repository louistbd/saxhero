import { describe, expect, it } from "vitest";
import { Fourier } from "./fourier";
import { canHush, filterFor, hushed, hushOf, type Hush } from "./hush";
import type { SongSource } from "./notation";
import type { Place } from "./places";
import { RATE } from "./pulse";
import { air, bass, CENTRE, guitar, piano, scene, singer, type Player, type Sound } from "./stage.fixture";
import { finish } from "./work";

const power = ([left, right]: Sound): number => left.reduce((sum, v, i) => sum + v * v + right[i]! * right[i]!, 0);
/** Fait passer un son par les quatre chemins du filtre : de chaque côté vers chaque côté. */
function through([left, right]: Sound, side: number): Sound {
  const { paths: [ll, lr, rl, rr] } = filterFor(side, RATE);
  const out = (a: Float32Array, b: Float32Array): Float32Array => {
    const sum = new Float32Array(left.length);
    for (let i = 0; i < sum.length; i++) for (let j = 0; j < a.length && j <= i; j++) sum[i]! += left[i - j]! * a[j]! + right[i - j]! * b[j]!;
    return sum;
  };
  return [out(ll, rl), out(lr, rr)];
}
const MIDDLE: readonly Place[] = [{ from: 0, side: CENTRE }];
const found = ([left, right]: Sound, { places = MIDDLE, gain = 1 } = {}): Hush | undefined => finish(hushOf(left, right, places, gain));
const decibels = (after: Sound, before: Sound): number => 10 * Math.log10(power(after) / power(before));

describe("baisser le soliste", () => {
  it.each([["au milieu", CENTRE], ["à droite", 1.2]] as const)("%s, il disparaît presque ; les autres restent", (_, side) => {
    const only = (p: Player): Sound => scene([p]);
    const change = (p: Player): number => decibels(through(only(p), side), only(p));
    expect(change(singer(side))).toBeLessThan(-25);
    expect(change(piano())).toBeGreaterThan(-6);
    expect(change(piano())).toBeLessThan(3);
    expect(Math.abs(change(bass()))).toBeLessThan(0.5);
  });
  it("ce qui reste s'entend des deux côtés, sans s'annuler dans un seul haut-parleur", () => {
    const [left, right] = through(scene([piano(), guitar()]), CENTRE);
    const one: Sound = [left.map((v, i) => (v + right[i]!) / 2), left.map((v, i) => (v + right[i]!) / 2)];
    expect(decibels(one, [left, right])).toBeGreaterThan(-1);
  });
  it.each([16000, 22050, 44100, 48000, 96000])("à %i échantillons par seconde : la basse et les cymbales passent telles quelles, avec le même retard", (rate) => {
    const { paths, lag } = filterFor(CENTRE, rate);
    const size = 16384;
    const response = (path: Float32Array): ((at: number) => number) => {
      const f = new Fourier(size);
      path.forEach((v, i) => { f.re[i] = v; });
      f.run();
      return (at) => { const k = Math.round((at * size) / rate); return Math.hypot(f.re[k]!, f.im[k]!); };
    };
    const [ll, lr, rl, rr] = paths.map(response) as [(at: number) => number, (at: number) => number, (at: number) => number, (at: number) => number];
    for (const at of [50, 80, ...(rate > 40000 ? [12000, 16000] : [])]) {
      for (const same of [ll, rr]) expect(same(at), `${at} Hz`).toBeCloseTo(1, 1);
      for (const across of [lr, rl]) expect(across(at), `${at} Hz`).toBeLessThan(0.03);
    }
    // Au milieu du spectre, ce qui vient du centre s'annule : les deux chemins d'une sortie sont opposés.
    for (const at of [300, 1000, 3000, 5000]) expect(ll(at), `${at} Hz`).toBeCloseTo(rl(at), 1);
    expect(lag).toBeCloseTo((paths[0].length - 1) / 2 / rate, 9);
    expect(lag).toBeLessThan(0.012);
  });
});

describe("ce qu'on en garde avec le morceau", () => {
  const band = [piano(), guitar(), bass()];
  it("les places du soliste, et un volume qui remonte ce qui reste, sans exagérer", () => {
    const loud = found(scene([singer(CENTRE, 0.5), ...band]), { gain: 0.4 })!;
    expect(loud.places).toBe(MIDDLE);
    expect(loud.gain).toBeGreaterThan(0.45);
    expect(loud.gain).toBeLessThanOrEqual(0.8);
    // Un soliste discret laisse presque tout : presque rien à remonter, et jamais à baisser.
    const soft = found(scene([singer(CENTRE, 0.05), ...band]), { gain: 0.4 })!;
    expect(soft.gain).toBeGreaterThanOrEqual(0.4);
    expect(soft.gain).toBeLessThan(0.45);
  });
  it("quand deux solistes se relaient, le volume se mesure en baissant chacun à son tour", () => {
    const [first, second] = [air([64, 67, 72, 71, 67]), air([60, 64, 65, 69, 67], 2.7)];
    const sound = scene([singer(0.1, 0.5, first), singer(1.45, 0.5, second), ...band]);
    const both = found(sound, { places: [{ from: 0, side: 0.1 }, { from: 2.65, side: 1.45 }] })!, one = found(sound, { places: [{ from: 0, side: 0.1 }] })!;
    expect(both.gain).toBeGreaterThan(one.gain * 1.1);
  });
  it("rien, si on ne peut pas le baisser : en mono, ou dans le silence, tout vient du même endroit", () => {
    const [left, right] = scene([singer(CENTRE), { ...piano(), side: CENTRE }, bass()]);
    expect(found([left, right])).toBeUndefined();
    expect(found([left, left])).toBeUndefined();
    expect(found([new Float32Array(RATE), new Float32Array(RATE)])).toBeUndefined();
  });
  it("le joueur le demande morceau par morceau, et seulement là où c'est possible", () => {
    const recording = { id: "a", file: "a.mp3", seconds: 9, beats: [0, 1], gain: 1, cents: 0 };
    const song = { id: "partition-swing-x", recording: { ...recording, hush: { places: MIDDLE, gain: 1 } } } as unknown as SongSource;
    expect(canHush(song)).toBe(true);
    expect(hushed(song, true)).toEqual({ ...song, hush: true });
    expect(hushed(song, false)).toBe(song);
    for (const other of [{ ...song, recording }, { id: "georgia" } as SongSource]) {
      expect(canHush(other)).toBe(false);
      expect(hushed(other, true)).toBe(other);
    }
  });
});
