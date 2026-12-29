import { describe, expect, it } from "vitest";
import { JAMS } from "../songs/jams";
import { INSTRUMENTS } from "./instruments";
import { parseChords, TICKS } from "./notation";
import { answerTo, groundOf, patience, phraseOf, sung, type Ground, type Said } from "./reply";
import type { TakeSound } from "./take";
import type { TuneNote } from "./transcribe";

/** Ce que joue la trompette, en notes réelles. */
const REACH = [50, 87] as const;
const jam = (name: string) => JAMS.find((j) => j.name === name)!;
const ground: Ground = groundOf(jam("Blues mineur"), INSTRUMENTS.sax, REACH);
const five = new Set([2, 4, 7, 9, 0]);
/** Des nombres au hasard, toujours les mêmes (mulberry32) : deux graines voisines donnent deux suites sans rapport. */
const dice = (seed: number) => () => {
  let t = (seed += 0x6D2B79F5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
/** « temps, note, longueur ». */
const phrase = (...notes: [beat: number, midi: number, beats?: number][]): TuneNote[] => notes.map(([beat, midi, beats = 0.5]) => ({ midi, tick: beat * TICKS, ticks: beats * TICKS }));
const seconds = (beat: number): number => (beat * 60) / ground.bpm;
const answers = (said: Said, count = 200, now = seconds(5)): TuneNote[][] => Array.from({ length: count }, (_, i) => answerTo(said, now, ground, dice(i + 1)));
const midis = (notes: readonly TuneNote[]): number[] => notes.map((n) => n.midi);

const QUESTION = phrase([0, 69], [0.5, 72], [1, 74], [1.5, 72], [2, 76, 2]);

describe("la réponse d'un autre musicien", () => {
  it("reprend le rythme de la phrase ; au plus une petite note de plus, juste avant la dernière", () => {
    let more = 0;
    for (const answer of answers(QUESTION)) {
      const by = answer[0]!.tick - QUESTION[0]!.tick;
      const ticks = answer.map((n) => n.tick - by);
      const extra = ticks.filter((t) => !QUESTION.some((n) => n.tick === t));
      expect(QUESTION.every((n) => ticks.includes(n.tick))).toBe(true);
      expect(extra.length).toBeLessThanOrEqual(1);
      if (extra.length) expect(ticks.at(-2)).toBe(extra[0]);
      more += extra.length;
      answer.forEach((n, i) => expect(n.tick + n.ticks).toBeLessThanOrEqual(answer[i + 1]?.tick ?? Infinity));
    }
    // Dans cette phrase, la dernière note arrive une croche après l'autre : pas de place pour une note de plus.
    expect(more).toBe(0);
    expect(answers(phrase([0, 69], [1, 72, 1], [2, 74, 1], [3, 72, 1])).filter((a) => a.length === 5).length).toBeGreaterThan(20);
  });
  it("ne la répète jamais telle quelle, mais on la reconnaît : elle monte et descend aux mêmes endroits, ou en miroir", () => {
    const ways = (notes: readonly number[]): string => notes.slice(1, 3).map((m, i) => Math.sign(m - notes[i]!)).join();
    for (const answer of answers(QUESTION)) {
      expect(midis(answer)).not.toEqual(midis(QUESTION));
      expect(["1,1", "-1,-1"]).toContain(ways(midis(answer)));
    }
  });
  it("change d'une fois à l'autre, et ne refait jamais sa réponse d'avant", () => {
    expect(new Set(answers(QUESTION, 60).map((a) => midis(a).join())).size).toBeGreaterThan(10);
    const before = answerTo(QUESTION, seconds(5), ground, dice(5));
    for (let i = 1; i < 60; i++) expect(midis(answerTo(QUESTION, seconds(9), ground, dice(i), before))).not.toEqual(midis(before));
  });
  it("commence bientôt, au même endroit d'une demi-mesure que la phrase", () => {
    for (let now = 4; now < 20; now += 0.23) {
      const first = answerTo(QUESTION, seconds(now), ground, dice(3))[0]!.tick / TICKS;
      expect(first % 2).toBe(0);
      expect(first).toBeGreaterThan(now);
      expect(first).toBeLessThan(now + 2.3);
    }
    // Une levée reste une levée.
    const pickup = phrase([3.5, 69], [4, 72, 1], [5, 74, 1]);
    expect((answerTo(pickup, seconds(7), ground, dice(3))[0]!.tick / TICKS) % 2).toBe(1.5);
  });
  it("se pose sur une note de l'accord du moment, dans toutes les grilles, au sax comme à la trompette", () => {
    for (const j of JAMS) for (const player of [INSTRUMENTS.sax, INSTRUMENTS.trompette, { ...INSTRUMENTS.sax, transposition: -14 }]) {
      const here = groundOf(j, player, REACH);
      const said = here.steps.slice(4, 8).map((midi, i) => ({ midi, tick: i * TICKS, ticks: TICKS / 2 }));
      for (let i = 1; i < 60; i++) {
        const last = answerTo(said, i, here, dice(i)).at(-1)!;
        // Une note qui devance le temps va avec l'accord qui arrive.
        const at = (last.tick + TICKS / 2) / TICKS / 4;
        const cell = j.grid[Math.floor(at) % j.grid.length]!.split(" ");
        const { root, intervals } = parseChords(cell[Math.floor((at % 1) * cell.length)]!);
        const chord = intervals.slice(0, 4).map((x) => (root + x) % 12);
        expect(chord, `${j.name}, ${cell.join(" ")}`).toContain((last.midi + player.transposition + 24) % 12);
      }
    }
  });
  it("reste près de ce qu'on vient de jouer, dans le grave comme dans l'aigu", () => {
    for (const by of [-7, 0, 12]) for (const answer of answers(QUESTION.map((n) => ({ ...n, midi: n.midi + by })), 60)) for (const m of midis(answer)) {
      expect(m).toBeGreaterThanOrEqual(69 + by - 8);
      expect(m).toBeLessThanOrEqual(76 + by + 8);
    }
  });
  it("monte ou descend d'une octave quand son instrument ne va pas si loin", () => {
    const low = phrase([0, 47], [1, 50, 1], [2, 52, 1], [3, 50, 1]);
    for (const answer of answers(low, 60)) for (const m of midis(answer)) {
      expect(m - 9).toBeGreaterThanOrEqual(REACH[0]);
      expect(m).toBeLessThanOrEqual(52 + 12 + 8);
    }
  });
  it("une ou deux notes lui suffisent : il continue l'idée", () => {
    for (const said of [phrase([1, 69]), phrase([1, 69, 3]), phrase([0, 72, 0.5], [0.5, 76, 0.5])]) for (const answer of answers(said, 60)) {
      expect(answer.length).toBeGreaterThanOrEqual(3);
      expect(answer.length).toBeLessThanOrEqual(6);
      expect(answer[0]!.midi).toBe(said[0]!.midi);
      expect(answer.at(-1)!.tick - answer[0]!.tick).toBeLessThanOrEqual(5 * TICKS);
      expect(midis(answer).every((m, i) => i === 0 || m !== midis(answer)[i - 1])).toBe(true);
    }
  });
  it("d'une longue phrase, il reprend la fin : deux mesures au plus", () => {
    const long = phrase(...Array.from({ length: 24 }, (_, i): [number, number] => [i * 0.5, [69, 72, 74, 76][i % 4]!]));
    for (const answer of answers(long, 40, seconds(13))) {
      expect(answer.at(-1)!.tick - answer[0]!.tick).toBeLessThan(8 * TICKS);
      expect(answer.length).toBeGreaterThan(12);
    }
  });
  it("des notes étrangères ne le gênent pas : les siennes sonnent toujours avec l'orchestre", () => {
    const odd = phrase([0, 69], [0.5, 70], [1, 71], [1.5, 73], [2, 75], [2.5, 78, 1]);
    for (const answer of answers(odd)) {
      const own = answer.filter((n) => !odd.some((o) => o.midi === n.midi));
      expect(own.length).toBeGreaterThan(0);
      for (const n of own) expect(five.has(n.midi % 12)).toBe(true);
      expect(five.has(answer.at(-1)!.midi % 12)).toBe(true);
    }
  });
});

describe("ce que l'autre musicien entend", () => {
  const sounds: TakeSound[] = [
    { at: 0.1, breath: 1, pitch: 69 }, { at: 0.4, breath: 0, pitch: 69 },
    { at: 2.01, breath: 2, pitch: 72 }, { at: 2.27, breath: 2, pitch: 74 }, { at: 2.49, breath: 0, pitch: 74 }, { at: 3.02, breath: 3, pitch: 76 }, { at: 3.5, breath: 0, pitch: 76 },
  ];
  const tempo = { bpm: 120, swing: 0.5 };
  it("la phrase s'écrit sur les temps de l'orchestre, sans ce qui a déjà eu sa réponse", () => {
    expect(phraseOf(sounds, 1, 4, tempo).map((n) => [n.midi, n.tick / TICKS])).toEqual([[72, 4], [74, 4.5], [76, 6]]);
    expect(phraseOf(sounds, -Infinity, 4, tempo).length).toBe(4);
    expect(phraseOf(sounds, 3.6, 4, tempo)).toEqual([]);
  });
  it("un petit silence lui dit que c'est fini, ni trop court ni trop long", () => {
    expect([patience(90), patience(200), patience(50)]).toEqual([0.4, 0.3, 0.6]);
  });
  it("il chante sa réponse à l'heure de l'orchestre, balancement compris", () => {
    const out = sung(phrase([4, 69], [4.5, 72], [5, 74, 1]), { bpm: 120, swing: 0.6 });
    expect(out.filter((s) => s.breath).map((s) => [s.pitch, Number(s.at.toFixed(3))])).toEqual([[69, 2], [72, 2.3], [74, 2.5]]);
    expect(out.at(-1)).toMatchObject({ breath: 0, at: 3 });
  });
});
