import { describe, expect, it } from "vitest";
import type { TakeRequest } from "../audio/types";
import { INSTRUMENTS } from "../core/instruments";
import { groundOf } from "../core/reply";
import { Tape } from "../core/take";
import { JAMS } from "../songs/jams";
import { createDialogue } from "./dialogue";

/** Le premier temps de l'orchestre tombe à cette heure ; on entend le son un peu après l'avoir demandé. */
const FIRST = 100;
const LAG = 0.05;
const jam = JAMS.find((j) => j.name === "Bossa")!;
const ground = groundOf(jam, INSTRUMENTS.sax, [50, 87]);
const beat = 60 / ground.bpm;

function room(live = false) {
  const takes: (TakeRequest & { stopped?: number })[] = [];
  let clock = FIRST;
  const audio = {
    clock: () => clock, heard: () => clock - LAG,
    startTake: (take: TakeRequest) => {
      const mine: TakeRequest & { stopped?: number } = { ...take };
      takes.push(mine);
      return { stop: () => { mine.stopped ??= clock; } };
    },
  };
  let tape = new Tape();
  const since = (t: number): number => t - FIRST;
  const dialogue = createDialogue(audio, { since, now: () => since(clock - LAG), voice: "trompette", live, random: () => 0.4 });
  dialogue.begin(ground);
  /** Ce que le joueur a encore à jouer. */
  const events: { at: number; breath: number; pitch: number }[] = [];
  /** Le joueur joue ces notes, « temps, note, longueur », et les images passent jusqu'à ce temps. */
  const play = (until: number, ...notes: [beat: number, midi: number, beats: number][]): void => {
    events.push(...notes.flatMap(([at, pitch, beats]) => [{ at: at * beat, breath: at + 1, pitch }, { at: (at + beats) * beat, breath: 0, pitch }]));
    for (; since(clock) < until * beat; clock += 1 / 60) {
      while (events[0] && events[0].at <= since(clock - LAG)) { const { at, ...s } = events.shift()!; tape.sound(at, s); }
      dialogue.frame(tape.take.sounds);
    }
  };
  /** Ce qu'on entend de lui, en temps : un arrêt coupe la suite. */
  const heard = (): number[] => takes.flatMap((t) => t.sounds.filter((s) => s.breath && t.zero + s.at < (t.stopped ?? Infinity) + 0.001).map((s) => since(t.zero + s.at) / beat));
  return { takes, dialogue, play, heard, now: () => since(clock) / beat, clear: () => { tape = new Tape(); } };
}
/** Une phrase d'une mesure, qui s'arrête au troisième temps. */
const PHRASE: [number, number, number][] = [[0, 69, 0.4], [0.5, 72, 0.4], [1, 74, 0.9], [2, 72, 0.9]];
const later = (by: number): [number, number, number][] => PHRASE.map(([at, midi, beats]) => [at + by, midi, beats]);

describe("l'autre musicien, au jeu libre", () => {
  it("attend que le joueur ait fini, puis lui répond dans le temps, une seule fois", () => {
    const { dialogue, play, heard, takes } = room();
    play(3.5, ...PHRASE);
    expect(takes).toEqual([]);
    play(16);
    expect(takes.length).toBe(1);
    expect(takes[0]).toMatchObject({ voice: "trompette", beside: true });
    // La phrase finit au temps 2,9 : il part au temps 4.
    expect(heard()[0]).toBeCloseTo(4, 5);
    expect(heard().length).toBeGreaterThanOrEqual(4);
    expect(dialogue.history.length).toBe(1);
  });
  it("répond à chaque phrase, seulement à ce qu'il n'a pas encore entendu", () => {
    const { dialogue, play, takes } = room();
    play(12, ...PHRASE);
    play(28, ...later(16));
    expect(takes.length).toBe(2);
    expect(takes[1]!.sounds.filter((s) => s.breath).length).toBeLessThanOrEqual(5);
    expect(dialogue.history.map((a) => a.sounds.length > 0)).toEqual([true, true]);
  });
  it("laisse la place dès que le joueur rejoue : il finit sa note, et la réécoute le saura", () => {
    const { dialogue, play, heard } = room();
    play(4.2, ...PHRASE);
    expect(heard().length).toBe(4);
    play(7, [4.25, 76, 2]);
    expect(heard().map((at) => Math.round(at * 100) / 100)).toEqual([4]);
    const kept = dialogue.history[0]!.sounds;
    expect(kept.map((s) => s.breath > 0)).toEqual([true, false]);
    expect(kept[1]!.at / beat).toBeLessThan(4.5);
    // Puis il répond à ce que le joueur vient de dire.
    play(16);
    expect(dialogue.history.length).toBe(2);
    expect(heard()[1]).toBeGreaterThan(7);
  });
  it("le joueur reprend avant qu'il ait commencé : la phrase continue, et la réponse vient après, sur le tout", () => {
    const { dialogue, play, heard, takes } = room();
    // Il allait entrer au temps 4.
    play(3.75, ...PHRASE);
    expect(takes.length).toBe(1);
    play(20, [3.8, 76, 0.4], [4.5, 74, 0.4], [5, 72, 0.9]);
    expect(heard().every((at) => at > 6)).toBe(true);
    expect(dialogue.history.length).toBe(1);
    expect(dialogue.history[0]!.sounds.filter((s) => s.breath).length).toBeGreaterThanOrEqual(6);
  });
  it("dit quelle note on entend, et quand il a la parole", () => {
    const { dialogue, play } = room();
    play(3.8, ...PHRASE);
    expect([dialogue.note, dialogue.talking]).toEqual([undefined, false]);
    play(4.3);
    expect(dialogue.talking).toBe(true);
    expect(dialogue.note).toBe(dialogue.history[0]!.sounds[0]!.pitch);
    play(16);
    expect([dialogue.note, dialogue.talking]).toEqual([undefined, false]);
  });
  it("se tait avec l'orchestre, et n'a plus rien à répondre", () => {
    const { dialogue, play, takes, clear } = room();
    play(4.3, ...PHRASE);
    dialogue.stop();
    expect(takes[0]!.stopped).toBeDefined();
    expect(dialogue.talking).toBe(false);
    play(20);
    expect(takes.length).toBe(1);
    clear();
    dialogue.begin(ground);
    expect(dialogue.history).toEqual([]);
    play(32, ...later(24));
    expect(takes.length).toBe(2);
  });
  it("éteint, il se tait tout de suite ; rallumé, il ne répond qu'à la suite", () => {
    const { dialogue, play, takes } = room();
    play(4.3, ...PHRASE);
    dialogue.on = false;
    expect(takes[0]!.stopped).toBeDefined();
    expect(dialogue.history[0]!.sounds.at(-1)).toMatchObject({ breath: 0 });
    play(20, ...later(8));
    dialogue.on = true;
    play(24);
    expect(takes.length).toBe(1);
    play(40, ...later(24));
    expect(takes.length).toBe(2);
    expect(dialogue.history.length).toBe(2);
  });
  it("ce qui vient de devenir un riff n'attend pas de réponse", () => {
    const { dialogue, play, takes } = room();
    play(3.1, ...PHRASE);
    dialogue.skip();
    play(16);
    expect(takes).toEqual([]);
  });
  it("au micro, il finit toujours sa phrase, et ne se répond pas à lui-même", () => {
    const { dialogue, play, heard, takes } = room(true);
    play(4.1, ...PHRASE);
    const end = dialogue.history[0]!.sounds.at(-1)!.at / beat;
    // Sans casque, le micro l'entend : les mêmes notes, un peu après.
    play(end + 6, ...dialogue.history[0]!.sounds.flatMap((s, i, all): [number, number, number][] => (s.breath ? [[s.at / beat + 0.1, s.pitch, (all[i + 1]!.at - s.at) / beat]] : [])));
    expect(takes.length).toBe(1);
    expect(heard().length).toBeGreaterThanOrEqual(4);
    play(end + 24, ...later(Math.ceil(end / 4) * 4 + 8));
    expect(takes.length).toBe(2);
  });
});
