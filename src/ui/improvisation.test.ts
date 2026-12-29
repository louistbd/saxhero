import { describe, expect, it } from "vitest";
import type { AudioEngine, BandRequest, TakeRequest } from "../audio/types";
import { fingering } from "../core/keys";
import { compileScore, makeTimeline } from "../core/notation";
import { JAMS } from "../songs/jams";
import type { Answer } from "./dialogue";
import { createImprovisation, LONGEST } from "./improvisation";
import type { Layer } from "./riffs";

const timeline = makeTimeline(compileScore(JAMS[0]!.song), 1);
const TURN = timeline.duration;
const BAR = TURN / timeline.score.measures.length;

function studio() {
  const bands: BandRequest[] = [];
  const takes: TakeRequest[] = [];
  const files: Parameters<AudioEngine["recordTake"]>[0][] = [];
  let stopped = 0;
  const handle = { stop: () => { stopped++; } };
  const audio = {
    now: 100, clock: () => audio.now, heard: () => audio.now - 0.02,
    startBand: (r: BandRequest) => { bands.push(r); return handle; },
    startTake: (take: TakeRequest) => { takes.push(take); return handle; },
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
    const [take, ...others] = file!.takes;
    expect(others).toEqual([]);
    expect(take!.sounds.every((s) => s.at + take!.zero >= 0)).toBe(true);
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
  it("rejoue aussi les riffs qui tournaient, de leur entrée à leur départ, et les met dans le fichier", async () => {
    const { audio, takes, files, stopped } = studio();
    const impro = createImprovisation(audio);
    const riff = { bars: 1, period: BAR, start: 0, notes: [{ midi: 60, at: 0, long: 0.3, legato: false }] };
    const history: Layer[] = [{ riff, voice: "tenor", behind: -0.35, from: 2.5 * BAR, to: 6.5 * BAR }];
    impro.begin(timeline, history);
    expect(impro.sounds).toEqual([]);
    play(impro, BAR, 3 * BAR, 5 * BAR);
    // Celui-ci entre en cours de route, et tourne encore à la fin.
    history.push({ riff, voice: "alto", behind: 0.35, from: 9.5 * BAR, to: Infinity });
    play(impro, 11 * BAR);
    expect(impro.sounds).toHaveLength(8);
    const others = (all: readonly TakeRequest[]): unknown[] => all.slice(1).map((t) => [t.voice, t.behind, t.sounds.filter((s) => s.breath).map((s) => Math.round((s.at / BAR) * 100) / 100)]);
    // Il sonne encore un peu après la dernière note, comme l'orchestre.
    const both = [["tenor", -0.35, [3, 4, 5, 6]], ["alto", 0.35, [10, 11, 12]]];
    impro.play();
    expect(others(takes)).toEqual(both);
    expect(new Set(takes.map((t) => t.zero)).size).toBe(1);
    impro.stop();
    expect(stopped()).toBe(4);
    await impro.keep(() => {});
    expect(others(files[0]!.takes)).toEqual(both);
    // Une autre improvisation, sans riff.
    impro.begin(timeline);
    play(impro, 1, 2, 3, 4);
    impro.play();
    expect(takes).toHaveLength(4);
  });
  it("rejoue aussi les réponses de l'autre musicien, jusqu'au bout de la dernière", async () => {
    const { audio, takes, files } = studio();
    const impro = createImprovisation(audio);
    const answers: Answer[] = [];
    impro.begin(timeline, [], answers);
    play(impro, BAR, 1.5 * BAR);
    answers.push({ voice: "trompette", sounds: [{ at: 2 * BAR, breath: 1, pitch: 74 }, { at: 2.5 * BAR, breath: 0, pitch: 74 }] });
    play(impro, 3 * BAR, 3.5 * BAR);
    // La dernière finit bien après le joueur.
    answers.push({ voice: "trompette", sounds: [{ at: 4 * BAR, breath: 1, pitch: 72 }, { at: 6.5 * BAR, breath: 2, pitch: 69 }, { at: 7 * BAR, breath: 0, pitch: 69 }] });
    impro.play();
    expect(takes.map((t) => [t.voice, t.beside])).toEqual([[undefined, undefined], ["trompette", true]]);
    expect(takes[1]!.sounds.filter((s) => s.breath).map((s) => s.pitch)).toEqual([74, 72, 69]);
    expect(takes[1]!.zero).toBe(takes[0]!.zero);
    // On voit aussi ses notes à lui.
    audio.now = takes[0]!.zero + 6.6 * BAR + 0.02;
    expect(impro.shown()).toMatchObject({ blowing: false, other: 69 });
    audio.now = takes[0]!.zero + 3.1 * BAR;
    expect(impro.shown()).toMatchObject({ blowing: true, other: undefined });
    await impro.keep(() => {});
    expect(files[0]!.takes.length).toBe(2);
    expect(files[0]!.seconds).toBeGreaterThan(7 * BAR);
    // Une autre improvisation, sans lui.
    impro.begin(timeline);
    play(impro, 1, 2, 3, 4);
    impro.play();
    expect(takes).toHaveLength(3);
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
