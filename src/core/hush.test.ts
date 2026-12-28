import { describe, expect, it } from "vitest";
import type { Heard } from "./ear";
import { Fourier } from "./fourier";
import { canHush, filterFor, hushed, hushOf, type Hush } from "./hush";
import type { SongSource } from "./notation";
import { RATE } from "./pulse";
import { finish } from "./work";

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
/** Un air de huit notes, d'une demi-seconde chacune, en hauteurs réelles. */
const AIR: readonly Heard[] = [64, 67, 72, 71, 67, 69, 65, 72].map((midi, i) => ({ midi, start: 0.2 + i * 0.5, end: 0.65 + i * 0.5, legato: false }));
const CENTRE = Math.PI / 4;

/** Un musicien : sa place, de 0 (à gauche) à π/2 (à droite), son volume, ses notes, et la force de ses harmoniques. */
interface Player { readonly side: number; readonly loud: number; readonly notes: readonly Heard[]; readonly bright?: number }
type Sound = readonly [Float32Array, Float32Array];
function scene(players: readonly Player[], cents = 0): Sound {
  const left = new Float32Array(RATE * 5), right = new Float32Array(RATE * 5);
  players.forEach(({ side, loud, notes, bright = 0.6 }, p) => {
    for (const { midi, start, end } of notes) {
      const f = hz(midi + cents / 100);
      for (let i = Math.round(start * RATE); i < end * RATE && i < left.length; i++) {
        let x = 0;
        for (let k = 1; k <= 8; k++) x += bright ** (k - 1) * Math.sin((2 * Math.PI * f * k * i) / RATE + k * (p + 1));
        left[i]! += loud * x * Math.cos(side);
        right[i]! += loud * x * Math.sin(side);
      }
    }
  });
  return [left, right];
}
const held = (...midis: number[]): Heard[] => midis.map((midi) => ({ midi, start: 0, end: 5, legato: false }));
/** Un petit orchestre : un piano à gauche, une guitare à droite, une basse au milieu. */
const piano: Player = { side: 0.25, loud: 0.12, notes: held(55, 60, 64, 67) };
const guitar: Player = { side: 1.3, loud: 0.12, notes: held(59, 65, 67) };
const bass: Player = { side: CENTRE, loud: 0.3, notes: held(28), bright: 0.05 };
const singer = (side: number, loud = 0.3): Player => ({ side, loud, notes: AIR });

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
const found = ([left, right]: Sound, { notes = AIR, cents = 0, gain = 1 } = {}): Hush | undefined => finish(hushOf(left, right, notes, cents, gain));
const decibels = (after: Sound, before: Sound): number => 10 * Math.log10(power(after) / power(before));

describe("de quel côté se tient le soliste", () => {
  it.each([["au milieu", CENTRE], ["à gauche", 0.1], ["un peu à droite", 1.05], ["tout à droite", Math.PI / 2]] as const)("%s, avec l'orchestre autour", (_, side) => {
    expect(found(scene([singer(side), piano, guitar, bass]))!.side).toBeCloseTo(side, 1);
  });
  it("même s'il ne joue pas plus fort que les autres, si le disque est un peu haut, et si l'air a quelques fausses notes", () => {
    const wrong = AIR.map((n, i) => (i === 2 || i === 5 ? { ...n, midi: n.midi + 4 } : n));
    expect(found(scene([singer(CENTRE, 0.15), piano, guitar, bass], 35), { notes: wrong, cents: 35 })!.side).toBeCloseTo(CENTRE, 1);
  });
  it("à un cheveu du milieu, il est au milieu : presque tous les disques sont faits comme ça", () => {
    expect(found(scene([singer(CENTRE + 0.04), piano, guitar, bass]))!.side).toBe(CENTRE);
  });
  it("en mono, tout vient du même endroit : on ne peut pas l'enlever sans enlever le reste", () => {
    const [left, right] = scene([singer(CENTRE), { ...piano, side: CENTRE }, bass]);
    expect(found([left, right])).toBeUndefined();
    expect(found([left, left])).toBeUndefined();
  });
  it("sans air, ou dans le silence, ne devine pas", () => {
    expect(found(scene([piano, guitar]), { notes: [] })).toBeUndefined();
    expect(found([new Float32Array(RATE), new Float32Array(RATE)])).toBeUndefined();
    expect(found(scene([piano, guitar]), { notes: [{ midi: 69, start: 99, end: 100, legato: false }, { midi: 69, start: -3, end: -2, legato: false }] })).toBeUndefined();
  });
});

describe("baisser le soliste", () => {
  it.each([["au milieu", CENTRE], ["à droite", 1.2]] as const)("%s, il disparaît presque ; les autres restent", (_, side) => {
    const only = (p: Player): Sound => scene([p]);
    const change = (p: Player): number => decibels(through(only(p), side), only(p));
    expect(change(singer(side))).toBeLessThan(-25);
    expect(change(piano)).toBeGreaterThan(-6);
    expect(change(piano)).toBeLessThan(3);
    expect(Math.abs(change(bass))).toBeLessThan(0.5);
  });
  it("ce qui reste s'entend des deux côtés, sans s'annuler dans un seul haut-parleur", () => {
    const [left, right] = through(scene([piano, guitar]), CENTRE);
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
  it("sa place, et un volume qui remonte ce qui reste, sans exagérer", () => {
    const loud = found(scene([singer(CENTRE, 0.5), piano, guitar, bass]), { gain: 0.4 })!;
    expect(loud.side).toBe(CENTRE);
    expect(loud.gain).toBeGreaterThan(0.45);
    expect(loud.gain).toBeLessThanOrEqual(0.8);
    // Un soliste discret laisse presque tout : presque rien à remonter, et jamais à baisser.
    const soft = found(scene([singer(CENTRE, 0.05), piano, guitar, bass]), { gain: 0.4 })!;
    expect(soft.gain).toBeGreaterThanOrEqual(0.4);
    expect(soft.gain).toBeLessThan(0.45);
  });
  it("rien, si on ne peut pas le baisser", () => {
    const [left] = scene([singer(CENTRE), piano]);
    expect(found([left, left])).toBeUndefined();
  });
  it("le joueur le demande morceau par morceau, et seulement là où c'est possible", () => {
    const recording = { id: "a", file: "a.mp3", seconds: 9, beats: [0, 1], gain: 1, cents: 0 };
    const song = { id: "partition-swing-x", recording: { ...recording, hush: { side: CENTRE, gain: 1 } } } as unknown as SongSource;
    expect(canHush(song)).toBe(true);
    expect(hushed(song, true)).toEqual({ ...song, hush: true });
    expect(hushed(song, false)).toBe(song);
    for (const other of [{ ...song, recording }, { id: "georgia" } as SongSource]) {
      expect(canHush(other)).toBe(false);
      expect(hushed(other, true)).toBe(other);
    }
  });
});
