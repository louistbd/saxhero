import { describe, expect, it } from "vitest";
import { findBars, leadOf, pitchesOf, TONES, tuningOf, type Heard } from "./ear";
import { TICKS } from "./notation";
import type { Place } from "./places";
import { attacksOf, findBeats, RATE } from "./pulse";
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

/** Ajoute une note à un enregistrement : `partials`, la force de chaque harmonique. */
const add = (sounds: readonly Float32Array[], midi: number, from: number, to: number, level: number, partials: readonly number[]): void => {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  for (const sound of sounds) {
    for (let i = Math.round(from * RATE); i < to * RATE; i++) {
      const t = i / RATE - from, shape = Math.min(1, t / 0.01, (to - from - t) / 0.02);
      partials.forEach((p, k) => { sound[i]! += level * p * shape * Math.sin(2 * Math.PI * hz * (k + 1) * t); });
    }
  }
};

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

describe("la hauteur d'une note", () => {
  // Certaines voyelles étouffent une harmonique sur deux : ce qui reste ressemble à la note d'au-dessus.
  it.each([50, 55, 60, 64, 67])("ne se confond pas avec son octave (%i)", (midi) => {
    const sound = new Float32Array(RATE);
    add([sound], midi, 0, 1, 0.3, [0.05, 1, 0.15, 0.7, 0.1, 0.4, 0.08, 0.25]);
    const { frames, strength } = finish(pitchesOf(sound, sound, 0));
    const notes = strength.length / frames, middle = Math.floor(frames / 2) * notes;
    expect(strength.subarray(middle, middle + notes).indexOf(Math.max(...strength.subarray(middle, middle + notes))) + 40).toBe(midi);
  });
});

describe("ce qui sonne dans chaque registre", () => {
  it("la basse en bas, l'accord au milieu, l'air en haut : note par note de la gamme", () => {
    const sound = new Float32Array(RATE);
    for (const [midi, level] of [[36, 0.3], [52, 0.2], [55, 0.1], [64, 0.1], [81, 0.1]] as const) add([sound], midi, 0, 1, level, [1]);
    const { tones } = finish(pitchesOf(sound, sound, 0));
    const middle = tones.subarray(10 * TONES, 11 * TONES);
    const loud = [0, 1, 2, 3].map((r) => [...middle.subarray(r * 12, r * 12 + 12)].flatMap((v, pc) => (v > 0.05 ? [pc] : [])));
    expect(loud).toEqual([[0], [4, 7], [4], [9]]);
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

  it.each([82, 50])("ne saute pas sur une cloche qui sonne très loin de lui (%i)", (far) => {
    const played = band({ bpm: 112, beats: 4, bars: 8, melody: AIR });
    for (const beat of [1.5, 5.5, 9.5, 14.5, 17.5, 21.5, 25.5, 29.5]) {
      const from = played.seconds(beat * TICKS);
      add([played.left, played.right], far, from, from + 0.3, far > 69 ? 0.25 : 0.4, [1, 0.3, 0.1]);
    }
    const heard = leadOf(finish(pitchesOf(played.left, played.right, 0)), finish(attacksOf(mono(played))));
    expect(heard.filter((n) => n.midi === far)).toEqual([]);
    expect(found(AIR, { played, heard })).toBe(AIR.length);
  });

  it("laisse les silences", () => {
    const first = AIR.slice(0, 6), later = AIR.slice(0, 6).map((n) => ({ ...n, tick: n.tick + 5 * 4 * TICKS }));
    const { played, heard } = listen({ bpm: 112, beats: 4, bars: 8, melody: [...first, ...later], loud: 2 });
    const [from, to] = [played.seconds(2.5 * 4 * TICKS), played.seconds(4.8 * 4 * TICKS)];
    const sounding = heard.reduce((s, n) => s + Math.max(0, Math.min(n.end, to) - Math.max(n.start, from)), 0);
    expect(sounding / (to - from)).toBeLessThan(0.35);
  });

  it("se retrouve quand il est joué tout à gauche, puis tout à droite, si on l'écoute de là", () => {
    const HALF = 4 * 4 * TICKS;
    const played = band({ bpm: 112, beats: 4, bars: 8, melody: AIR, place: (tick) => (tick < HALF ? -0.95 : 0.95) });
    // Un piano, au milieu : sans savoir où se tient le soliste, c'est lui que l'oreille suit.
    for (let beat = 0; beat < 32; beat++) {
      const from = played.seconds(beat * TICKS);
      add([played.left, played.right], [67, 76, 72][beat % 3]!, from, from + 0.45, 0.07, [1, 0.6, 0.4, 0.2]);
    }
    const attacks = finish(attacksOf(mono(played)));
    const from = (places?: readonly Place[]): number => found(AIR, { played, heard: leadOf(finish(pitchesOf(played.left, played.right, 0, places)), attacks) });
    expect(from([{ from: 0, side: 0.03 }, { from: played.seconds(HALF) - 0.02, side: 1.54 }])).toBeGreaterThanOrEqual(AIR.length - 1);
    expect(from()).toBeLessThan(AIR.length * 0.7);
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
