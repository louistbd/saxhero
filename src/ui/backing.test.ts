import { describe, expect, it } from "vitest";
import type { BandRequest } from "../audio/types";
import { JAMS } from "../songs/jams";
import { createBacking } from "./backing";

function studio() {
  const started: BandRequest[] = [];
  let stopped = 0;
  const audio = { now: 10, clock: () => audio.now, heard: () => audio.now - 0.02, startBand: (r: BandRequest) => { started.push(r); return { stop: () => { stopped++; } }; } };
  return { audio, started, stopped: () => stopped };
}
const blues = JAMS[0]!;
const BAR = (4 * 60) / blues.song.bpm;
const BARS = blues.grid.length * 3;

describe("orchestre du jeu libre", () => {
  it("compte une mesure, puis enchaîne les tours sans trou ni recouvrement", () => {
    const { audio, started, stopped } = studio();
    const backing = createBacking(audio);
    backing.start(blues.song);
    expect(started.map((r) => [r.countInBeats, r.melody])).toEqual([[4, false]]);
    const first = started[0]!.startAt;
    expect(first - audio.now).toBeGreaterThan(BAR);
    expect(backing.measure()).toBe(-1);
    for (; audio.now < first + 3.5 * BARS * BAR; audio.now += 1 / 60) backing.measure();
    expect(started.length).toBe(4);
    started.forEach((r, k) => expect(r.startAt).toBeCloseTo(first + k * BARS * BAR, 6));
    expect(started.slice(1).every((r) => r.countInBeats === 0)).toBe(true);
    expect(stopped()).toBe(2);
  });
  it("dit la mesure qu'on entend, et recommence à chaque tour", () => {
    const { audio, started } = studio();
    const backing = createBacking(audio);
    backing.start(blues.song);
    const at = (bar: number): number => { audio.now = started[0]!.startAt + bar * BAR + 0.05; return backing.measure(); };
    expect([at(0), at(1), at(11), at(35), at(36), at(40)]).toEqual([0, 1, 11, 35, 0, 4]);
  });
  it("joue la batterie seule, avec le métronome, et date les gestes depuis le premier temps", () => {
    const { audio, started } = studio();
    const backing = createBacking(audio);
    expect(backing.since(audio.now)).toBe(-Infinity);
    backing.start(blues.song, { part: "drums", metronome: true });
    expect(started.map((r) => [r.part, r.metronome])).toEqual([["drums", true]]);
    const first = started[0]!.startAt;
    // Le temps ne repart pas à zéro à chaque tour : l'air peut être plus long que la boucle.
    for (audio.now = first; audio.now < first + 1.5 * BARS * BAR; audio.now += 0.1) backing.measure();
    expect(started.map((r) => r.part)).toEqual(["drums", "drums"]);
    expect([backing.since(first - 0.5), backing.since(first + 100)].map((t) => Math.round(t * 1000))).toEqual([-500, 100_000]);
  });
  it("s'arrête d'un coup, et ne rejoue pas les tours manqués quand l'onglet était caché", () => {
    const { audio, started, stopped } = studio();
    const backing = createBacking(audio);
    backing.start(blues.song);
    const first = started[0]!.startAt;
    audio.now = first + 5.5 * BARS * BAR;
    backing.measure();
    backing.measure();
    expect(started.map((r) => Math.round((r.startAt - first) / (BARS * BAR)))).toEqual([0, 5]);
    backing.stop();
    expect([stopped(), backing.measure()]).toEqual([2, -1]);
  });
});
