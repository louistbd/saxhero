import { describe, expect, it } from "vitest";
import type { AudioEngine, BandRequest } from "../audio/types";
import { fingering } from "../core/keys";
import type { TakeSound } from "../core/take";
import { compileScore, makeTimeline } from "../core/notation";
import { JAMS } from "../songs/jams";
import { createImprovisation, LONGEST } from "./improvisation";

const timeline = makeTimeline(compileScore(JAMS[0]!.song), 1);
const TURN = timeline.duration;

function studio() {
  const bands: BandRequest[] = [];
  const takes: { sounds: readonly TakeSound[]; zero: number }[] = [];
  const files: Parameters<AudioEngine["recordTake"]>[0][] = [];
  let stopped = 0;
  const handle = { stop: () => { stopped++; } };
  const audio = {
    now: 100, clock: () => audio.now, heard: () => audio.now - 0.02,
    startBand: (r: BandRequest) => { bands.push(r); return handle; },
    startTake: (sounds: readonly TakeSound[], zero: number) => { takes.push({ sounds, zero }); return handle; },
    recordTake: async (o: Parameters<AudioEngine["recordTake"]>[0]) => { files.push(o); return new Blob(); },
  };
  return { audio, bands, takes, files, stopped: () => stopped };
}
/** Joue une note d'une demi-seconde à chacun de ces instants. */
function play(impro: ReturnType<typeof createImprovisation>, ...times: number[]): void {
  times.forEach((at, i) => {
    impro.hands(at, { state: { breath: i + 1, pitch: 70 + i }, keys: fingering("g1") });
    impro.sound(at, { breath: i + 1, pitch: 70 + i });
    impro.sound(at + 0.5, { breath: 0, pitch: 70 + i });
  });
}

describe("une improvisation à réécouter", () => {
  it("n'a rien à rejouer tant qu'on n'a pas vraiment joué", () => {
    const { audio } = studio();
    const impro = createImprovisation(audio);
    impro.begin(timeline);
    expect(impro.ready).toBe(false);
    play(impro, 1);
    expect(impro.ready).toBe(false);
    play(impro, 2, 3, 4);
    expect(impro.ready).toBe(true);
  });
  it("rejoue avec les mêmes tours d'orchestre, puis s'arrête seule", () => {
    const { audio, bands, takes, stopped } = studio();
    const impro = createImprovisation(audio);
    impro.begin(timeline);
    play(impro, 0.6 * TURN, 0.9 * TURN, 1.2 * TURN, 1.3 * TURN);
    impro.play();
    expect(impro.playing).toBe(true);
    const zero = takes[0]!.zero;
    expect(bands.map((b) => Math.round((b.startAt - zero) / TURN))).toEqual([0, 1]);
    expect(bands.every((b) => b.countInBeats === 0 && !b.melody)).toBe(true);
    // Les mains et la grille suivent ce qu'on entend.
    audio.now = zero + 1.2 * TURN + 0.1;
    expect(impro.shown()).toMatchObject({ at: expect.closeTo(1.2 * TURN + 0.08, 6), pitch: 72, blowing: true });
    audio.now += 0.6;
    expect(impro.shown()).toMatchObject({ blowing: false });
    audio.now = zero + 1.3 * TURN + 3;
    expect(impro.shown()).toBeUndefined();
    expect(impro.playing).toBe(false);
    expect(stopped()).toBe(3);
  });
  it("seule, se rejoue sans orchestre, dès la première note", () => {
    const { audio, bands, takes } = studio();
    const impro = createImprovisation(audio);
    impro.begin(undefined);
    play(impro, 50, 51, 52, 53);
    impro.play();
    expect(bands).toEqual([]);
    expect(takes[0]!.zero + 50 - audio.now).toBeGreaterThan(0);
    expect(takes[0]!.zero + 50 - audio.now).toBeLessThan(0.5);
  });
  it("garde la fin si c'est très long, et la met dans un fichier", async () => {
    const { audio, files } = studio();
    const impro = createImprovisation(audio);
    impro.begin(timeline);
    play(impro, 1, 2, 3, 20 * TURN + 1, 20 * TURN + 5);
    await impro.keep(() => {});
    const [file] = files;
    expect(file!.seconds).toBeLessThan(LONGEST + TURN + 5);
    expect(file!.sounds.every((s) => s.at + file!.zero >= 0)).toBe(true);
    expect(file!.bands.length).toBe(Math.ceil((file!.seconds - 3) / TURN));
  });
  it("garde la dernière improvisation quand l'orchestre repart, jusqu'à la suivante", () => {
    const { audio, takes } = studio();
    const impro = createImprovisation(audio);
    impro.begin(timeline);
    play(impro, 1, 2, 3, 4);
    impro.begin(timeline);
    expect(impro.ready).toBe(true);
    impro.play();
    expect(takes[0]!.sounds.filter((s) => s.breath)).toHaveLength(4);
    impro.stop();
    play(impro, 1, 2, 3, 4, 5);
    impro.play();
    expect(takes[1]!.sounds.filter((s) => s.breath)).toHaveLength(5);
  });
  it("n'enregistre pas pendant la réécoute", () => {
    const { audio, takes } = studio();
    const impro = createImprovisation(audio);
    impro.begin(undefined);
    play(impro, 1, 2, 3, 4);
    impro.play();
    play(impro, 6, 7);
    impro.stop();
    impro.play();
    expect(takes[1]!.sounds.filter((s) => s.breath)).toHaveLength(4);
  });
});
