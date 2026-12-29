import { describe, expect, it } from "vitest";
import type { TakeRequest } from "../audio/types";
import { riffOf, riffSounds, type Riff } from "../core/riff";
import type { TakeSound } from "../core/take";
import { createRiffs, MOST } from "./riffs";

/** Le premier temps de l'orchestre tombe à cette heure. */
const FIRST = 100;
function studio() {
  const takes: (TakeRequest & { stopped?: number })[] = [];
  let first = FIRST;
  const audio = {
    now: FIRST, clock: () => audio.now,
    startTake: (take: TakeRequest) => {
      const mine: TakeRequest & { stopped?: number } = { ...take };
      takes.push(mine);
      return { stop: () => { mine.stopped ??= audio.now; } };
    },
  };
  const riffs = createRiffs(audio, (heard) => heard - first);
  const until = (at: number): void => { for (; audio.now < at; audio.now += 1 / 60) riffs.frame(); };
  /** Tout ce qu'on entend, à l'heure du contexte : un arrêt coupe la suite. */
  const heard = (voice: string): string[] => takes.filter((t) => t.voice === voice)
    .flatMap((t) => t.sounds.filter((s) => s.breath && t.zero + s.at < (t.stopped ?? Infinity)).map((s) => `${(t.zero + s.at).toFixed(2)}:${s.pitch}`));
  return { audio, takes, riffs, until, heard, restart: (at: number) => { first = at; } };
}
/** Un tour de deux secondes : sol, puis la. */
const sounds: TakeSound[] = [{ at: 1, breath: 1, pitch: 67 }, { at: 1.4, breath: 0, pitch: 67 }, { at: 1.5, breath: 2, pitch: 69 }, { at: 2, breath: 0, pitch: 69 }];
const riff: Riff = riffOf(sounds, 2, { bpm: 120, swing: 0.5, beats: 4 })!;
const written = (from: number, to: number): string[] => riffSounds(riff, from, to).filter((s) => s.breath).map((s) => `${(FIRST + s.at).toFixed(2)}:${s.pitch}`);

describe("les riffs qui tournent", () => {
  it("un riff entre en route, puis revient tour après tour, sans trou ni double", () => {
    const { audio, riffs, until, heard } = studio();
    audio.now = FIRST + 2.2;
    riffs.add(riff, "alto");
    until(FIRST + 95);
    const played = heard("alto");
    expect(played.slice(0, 3)).toEqual(["103.00:67", "103.50:69", "105.00:67"]);
    expect(played.slice(0, 90)).toEqual(written(2.2, 200).slice(0, 90));
    expect(new Set(played).size).toBe(played.length);
  });
  it("enlever le dernier venu le fait taire tout de suite ; l'autre continue", () => {
    const { riffs, until, heard } = studio();
    riffs.add(riff, "alto");
    riffs.add(riff, "tenor");
    until(FIRST + 10);
    riffs.remove();
    expect(riffs.layers.map((l) => l.voice)).toEqual(["alto"]);
    until(FIRST + 50);
    expect(heard("tenor").at(-1)! < "110.10").toBe(true);
    expect(heard("alto").length).toBeGreaterThan(45);
    // La réécoute saura quand il est parti.
    expect(riffs.history.map((l) => [l.voice, Math.round(l.to)])).toEqual([["alto", Infinity], ["tenor", 10]]);
    riffs.remove();
    riffs.remove();
    expect(riffs.layers).toEqual([]);
  });
  it("se taisent avec l'orchestre, et repartent avec lui, dès le premier temps et à la même place", () => {
    const { audio, takes, riffs, until, restart } = studio();
    riffs.add(riff, "alto");
    until(FIRST + 5);
    riffs.stop();
    const before = takes.length;
    until(FIRST + 60);
    expect(takes).toHaveLength(before);
    expect(takes.every((t) => t.stopped !== undefined)).toBe(true);
    // Le nouveau premier temps vient dans deux secondes, après le décompte.
    restart(audio.now + 2);
    const first = audio.now + 2;
    const old = riffs.history;
    riffs.restart();
    until(first + 4);
    const again = takes.slice(before).flatMap((t) => t.sounds.filter((s) => s.breath).map((s) => [Math.round((t.zero + s.at - first) * 100) / 100, s.pitch]));
    expect(again.slice(0, 3)).toEqual([[1, 67], [1.5, 69], [3, 67]]);
    expect(riffs.history).not.toBe(old);
    expect(riffs.history).toHaveLength(1);
  });
  it("enlevé pendant la réécoute, un riff ne revient plus, mais reste dans ce qu'on a enregistré", () => {
    const { riffs, until } = studio();
    riffs.add(riff, "alto");
    until(FIRST + 5);
    const recorded = riffs.history;
    riffs.stop();
    riffs.remove();
    expect(recorded.map((l) => l.to)).toEqual([Infinity]);
    riffs.restart();
    expect([riffs.layers, riffs.history]).toEqual([[], []]);
  });
  it("ne rattrape pas ce qu'on a manqué quand l'onglet était caché", () => {
    const { audio, takes, riffs, until } = studio();
    riffs.add(riff, "alto");
    audio.now = FIRST + 500;
    riffs.frame();
    riffs.frame();
    const late = takes.slice(1).flatMap((t) => t.sounds.map((s) => t.zero + s.at));
    expect(Math.min(...late)).toBeGreaterThan(FIRST + 500);
    until(FIRST + 501);
    expect(takes).toHaveLength(2);
  });
  it("pas plus de quatre, chacun à sa place derrière le joueur", () => {
    const { takes, riffs } = studio();
    for (let i = 0; i < MOST + 2; i++) riffs.add(riff, `voix ${i}`);
    expect(riffs.layers).toHaveLength(MOST);
    expect(new Set(takes.map((t) => t.behind)).size).toBe(MOST);
    expect(takes.every((t) => Math.abs(t.behind!) <= 0.7)).toBe(true);
    // Celui qu'on enlève laisse sa place au suivant.
    riffs.remove();
    riffs.add(riff, "encore");
    expect(takes.at(-1)!.behind).toBe(takes[MOST - 1]!.behind);
    riffs.clear();
    expect([riffs.layers, takes.every((t) => t.stopped !== undefined)]).toEqual([[], true]);
  });
});
