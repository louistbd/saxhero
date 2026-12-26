import { describe, expect, it } from "vitest";
import { CALL_BARS, EXCHANGES, first, forgiven, invent, LEVELS, next, singing, stepsOf, type Exchange, type Phrase } from "./echo";
import { TICKS, type TimedNote } from "./notation";

/** Un hasard qui se répète, pour que les essais donnent toujours la même chose. */
function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Les gammes des grilles du jeu : la mineur, do majeur et sol mineur, avec une ou deux notes de plus en haut. */
const SCALES = [{ size: 7, rests: [3, 1, 4] }, { size: 6, rests: [4, 2, 1] }, { size: 7, rests: [2, 0, 3] }] as const;
const levels = Array.from({ length: LEVELS }, (_, i) => i);
const many = (level: number, scale: (typeof SCALES)[number], count = 150): Phrase[] => {
  const random = dice(level * 31 + scale.rests[0]);
  const out: Phrase[] = [];
  for (let i = 0; i < count; i++) out.push(invent(level, scale, random, out.at(-1)));
  return out;
};
const degrees = (p: Phrase): number[] => p.map((n) => n.degree);

describe("la gamme des phrases", () => {
  it("prend les cinq notes de la grille, et celles d'au-dessus qui restent faciles", () => {
    expect(stepsOf(["D4", "E4", "G4", "A4", "C5"], ["A4", "E4", "C5"])).toMatchObject({ names: ["D4", "E4", "G4", "A4", "C5", "D5", "E5"], midis: [62, 64, 67, 69, 72, 74, 76], size: 7, rests: [3, 1, 4] });
    // La trompette n'a pas à monter plus haut que son sol.
    expect(stepsOf(["G4", "A4", "C5", "D5", "F5"], ["D5", "A4", "F5"])).toMatchObject({ names: ["G4", "A4", "C5", "D5", "F5", "G5"], size: 6, rests: [3, 1, 4] });
    expect(stepsOf(["D4", "F4", "G4", "Bb4", "C5"], ["G4", "D4"]).names).toContain("Bb4");
  });
});

describe("les phrases", () => {
  it("s'allongent de deux à neuf notes", () => {
    const lengths = levels.map((level) => new Set(many(level, SCALES[0], 60).map((p) => p.length)));
    // Un niveau, une longueur : on sait ce qui attend.
    expect(lengths.map((l) => l.size)).toEqual(levels.map(() => 1));
    const counts = lengths.map((l) => [...l][0]!);
    expect([counts[0], counts.at(-1)]).toEqual([2, 9]);
    counts.slice(1).forEach((n, i) => expect(n - counts[i]!, `niveau ${i + 1}`).toBeGreaterThanOrEqual(0));
    counts.slice(1).forEach((n, i) => expect(n - counts[i]!, `niveau ${i + 1}`).toBeLessThanOrEqual(1));
  });
  it("tiennent en deux mesures, et laissent un temps et demi avant la suite", () => {
    for (const scale of SCALES) for (const level of levels) for (const p of many(level, scale, 60)) {
      const bar = 4 * TICKS;
      expect(p[0]!.tick).toBeGreaterThanOrEqual(0);
      expect(p[0]!.tick).toBeLessThanOrEqual(TICKS);
      expect(p.at(-1)!.tick, "dernière attaque").toBeLessThanOrEqual(CALL_BARS * bar - 2.5 * TICKS);
      expect(p.at(-1)!.tick + p.at(-1)!.ticks).toBeLessThanOrEqual(CALL_BARS * bar - TICKS);
      p.forEach((n, i) => { if (i) expect(n.tick).toBeGreaterThanOrEqual(p[i - 1]!.tick + p[i - 1]!.ticks); });
    }
  });
  it("commencent sur les trois notes les plus faciles, puis prennent toute la gamme", () => {
    for (const scale of SCALES) {
      const range = (level: number): number[] => { const all = many(level, scale).flatMap(degrees); return [Math.min(...all), Math.max(...all)]; };
      for (const level of [0, 1, 2]) expect(range(level)).toEqual([2, 4]);
      expect(range(4)).toEqual([1, 4]);
      expect(range(7)).toEqual([0, 4]);
      expect(range(LEVELS - 1)).toEqual([0, scale.size - 1]);
    }
  });
  it("se posent à la fin, sur une note de l'accord principal", () => {
    for (const scale of SCALES) for (const level of levels) for (const p of many(level, scale, 60)) expect(scale.rests.map((r) => r % 5)).toContain(p.at(-1)!.degree % 5);
  });
  it("se chantent : pas de grand saut au début, jamais trois fois la même note, ni deux fois très vite", () => {
    for (const scale of SCALES) for (const level of levels) for (const p of many(level, scale, 60)) p.forEach((n, i) => {
      const [before, two] = [p[i - 1], p[i - 2]];
      if (!before) return;
      expect(Math.abs(n.degree - before.degree)).toBeLessThanOrEqual(level < 3 ? 2 : 3);
      if (n.degree === before.degree) {
        expect(two?.degree).not.toBe(n.degree);
        expect(before.ticks).toBeGreaterThan(TICKS / 2);
      }
    });
    for (const p of many(0, SCALES[0])) expect(p[0]!.degree).not.toBe(p[1]!.degree);
  });
  it("changent à chaque fois", () => {
    for (const level of levels) {
      const all = many(level, SCALES[0]).map((p) => p.map((n) => `${n.degree}@${n.tick}`).join());
      expect(new Set(all).size, `niveau ${level}`).toBeGreaterThan(level < 3 ? 10 : 30);
      all.forEach((text, i) => expect(text).not.toBe(all[i - 1]));
    }
  });
});

describe("d'un échange à l'autre", () => {
  const phrase = (level: number): Phrase => [{ degree: level, tick: 0, ticks: 48 }];
  const go = (last: Exchange, ok: boolean): Exchange => next(last, ok, phrase);
  it("une phrase rejouée de mémoire en amène une plus longue, jusqu'à la dernière marche", () => {
    const start = first(phrase);
    expect(start).toEqual({ level: 0, phrase: phrase(0), written: false });
    expect(go(start, true)).toEqual({ level: 1, phrase: phrase(1), written: false });
    expect(go({ level: LEVELS - 1, phrase: phrase(0), written: false }, true).level).toBe(LEVELS - 1);
  });
  it("une phrase manquée revient avec ses notes ; réussie, on reste sur la même marche, sinon on redescend", () => {
    const missed = go({ level: 4, phrase: phrase(9), written: false }, false);
    expect(missed).toEqual({ level: 4, phrase: phrase(9), written: true });
    expect(go(missed, true)).toEqual({ level: 4, phrase: phrase(4), written: false });
    expect(go(missed, false)).toEqual({ level: 3, phrase: phrase(3), written: false });
    expect(go({ level: 0, phrase: phrase(0), written: true }, false).level).toBe(0);
  });
  it("pardonne une note à partir de cinq", () => {
    expect([2, 3, 4, 5, 9].map(forgiven)).toEqual([0, 0, 0, 1, 1]);
  });
  it("douze échanges font quarante-huit mesures", () => expect(EXCHANGES * CALL_BARS * 2).toBe(48));
});

describe("la phrase chantée par l'orchestre", () => {
  const N = (...list: [number, number, number][]): TimedNote[] => list.map(([midi, start, end], index) => ({ index, midi, start, end }));
  it("attaque chaque note, lie celles qui se touchent vite, et se tait à la fin", () => {
    const sounds = singing(N([69, 0, 0.25], [72, 0.25, 0.5], [74, 0.5, 1.5]), 0.5);
    expect(sounds.map((s) => [s.at, s.pitch, s.breath > 0])).toEqual([[0, 69, true], [0.25, 72, true], [0.5, 74, true], [1.5, 74, false]]);
    expect(sounds[1]!.breath).toBe(sounds[0]!.breath);
    expect(sounds[2]!.breath).toBe(sounds[1]!.breath);
    expect(sounds[2]!.seconds).toBe(1);
  });
  it("reprend son souffle sur une longue, sur une note répétée et après un silence", () => {
    const sounds = singing(N([69, 0, 0.5], [72, 0.5, 1], [72, 1, 1.2], [69, 1.5, 2]), 0.5);
    const attacks = sounds.filter((s) => s.breath);
    expect(new Set(attacks.map((s) => s.breath)).size).toBe(4);
    // Une petite place pour la langue avant chaque attaque : sans elle, la note répétée n'en ferait qu'une.
    expect(sounds.filter((s) => !s.breath).map((s) => s.at)).toEqual([expect.closeTo(0.465, 5), expect.closeTo(0.965, 5), expect.closeTo(1.2, 5), 2]);
    expect(sounds.every((s, i) => i === 0 || s.at >= sounds[i - 1]!.at)).toBe(true);
  });
});
