import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { FAMOUS } from "../songs/famous";
import { add, concertGoal, concertRank, encoreAsked, LEVELS, makeProgram, nextSong, over, startLevel, type Concert, type Program } from "./concert";
import { STOPS } from "./tour";

/** Un hasard qui se répète d'un essai à l'autre. */
const dice = (seed: number) => (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (level: (typeof LEVELS)[number]): Program[] => Array.from({ length: 300 }, (_, i) => makeProgram(SONGS, FAMOUS, level, dice(i + 1)));
const song = (id: string) => SONGS.find((s) => s.id === id)!;

describe("le programme d'un concert", () => {
  it.each(LEVELS)("trois morceaux et un rappel, tous différents, de ce niveau et du jazz : %s", (level) => {
    for (const { songs, encore } of many(level)) {
      const all = [...songs, encore];
      expect(songs).toHaveLength(3);
      expect(new Set(all).size).toBe(4);
      for (const id of all) expect(song(id)).toMatchObject({ level, genre: "jazz" });
    }
  });
  it.each(LEVELS)("la ballade est au milieu, et le plus vif à la fin : %s", (level) => {
    for (const { songs } of many(level)) {
      const [first, slow, last] = songs.map((id) => song(id).bpm) as [number, number, number];
      expect(slow).toBeLessThanOrEqual(first);
      expect(last).toBeGreaterThanOrEqual(first);
    }
  });
  it("garde un air célèbre pour le rappel", () => {
    for (const level of LEVELS) for (const { encore } of many(level)) expect(FAMOUS).toContain(encore);
  });
  it("change beaucoup, et change de ville", () => {
    for (const level of LEVELS) {
      const programs = many(level);
      expect(new Set(programs.map((p) => p.songs.join())).size).toBeGreaterThan(100);
      expect(new Set(programs.map((p) => p.city)).size).toBe(STOPS.length);
    }
  });
  it("un autre programme ne reprend rien du précédent, ni sa ville", () => {
    for (const level of LEVELS) for (const before of many(level)) {
      const next = makeProgram(SONGS, FAMOUS, level, dice(5), before);
      const old = [...before.songs, before.encore];
      expect([...next.songs, next.encore].filter((id) => old.includes(id))).toEqual([]);
      expect(next.city).not.toBe(before.city);
    }
  });
  it("tient même quand le jeu a peu de morceaux", () => {
    const few = SONGS.slice(0, 4).map((s) => ({ ...s, genre: undefined, level: "Facile" as const }));
    const { songs, encore } = makeProgram(few, [], "Difficile", dice(3));
    expect(new Set([...songs, encore]).size).toBe(4);
  });
});

describe("le niveau proposé", () => {
  const ranks = (level: string, n: number, rank: number): ReadonlyMap<string, number> => new Map(SONGS.filter((s) => s.level === level).slice(0, n).map((s) => [s.id, rank]));
  const start = (kept: ReadonlyMap<string, number>): string => startLevel(SONGS, (id) => kept.get(id));
  it("monte quand trois morceaux du niveau d'avant ont le rang B", () => {
    expect(start(new Map())).toBe("Facile");
    expect(start(ranks("Facile", 2, 5))).toBe("Facile");
    expect(start(ranks("Facile", 3, 2))).toBe("Facile");
    expect(start(ranks("Facile", 3, 3))).toBe("Moyen");
    expect(start(ranks("Moyen", 3, 3))).toBe("Difficile");
  });
});

describe("le concert", () => {
  const program: Program = { level: "Facile", city: "paris", songs: ["a", "b", "c"], encore: "z" };
  const after = (...pearls: number[]): Concert => pearls.reduce<Concert>((c, p) => add(c, p, 1000), { program, played: [] });

  it("joue les morceaux dans l'ordre et additionne les points", () => {
    expect([after(), after(5), after(5, 0)].map(nextSong)).toEqual(["a", "b", "c"]);
    expect(after(5, 0).played).toEqual([{ id: "a", pearls: 5, points: 1000 }, { id: "b", pearls: 0, points: 1000 }]);
  });
  it("une moyenne de C, et le public demande le rappel", () => {
    expect(encoreAsked(after(5, 1))).toBe(false);
    expect(nextSong(after(2, 2, 2))).toBe("z");
    expect(nextSong(after(5, 1, 0))).toBe("z");
    expect(nextSong(after(2, 2, 1))).toBeUndefined();
    expect(over(after(2, 2, 1))).toBe(true);
    expect(over(after(2, 2, 2))).toBe(false);
  });
  it("finit après le rappel, avec un rang : la moyenne des quatre", () => {
    expect(nextSong(after(3, 3, 3, 3))).toBeUndefined();
    expect(over(after(3, 3, 3, 3))).toBe(true);
    expect(concertRank(after(3, 3, 3, 3))).toBe(3);
    expect(concertRank(after(5, 5, 5, 4))).toBe(4);
    expect(concertRank(after(5, 5, 5, 5))).toBe(5);
  });
  it("sans rappel, pas de rang de concert", () => {
    expect(concertRank(after(5, 5, 5))).toBeUndefined();
    expect(concertRank(after(1, 1, 1))).toBeUndefined();
  });
  it("dit où on en est", () => {
    expect(concertGoal(after())).toBe("Rang C de moyenne, et le public demande un rappel.");
    expect(concertGoal(after(3))).toBe("Encore deux morceaux.");
    expect(concertGoal(after(3, 3))).toBe("Encore un morceau.");
    expect(concertGoal(after(3, 3, 3))).toBe("Le public en redemande ! Joue-lui le rappel.");
    expect(concertGoal(after(1, 1, 1))).toMatch(/^3.000 points\. Rang C de moyenne pour un rappel, la prochaine fois\.$/);
    expect(concertGoal(after(3, 3, 3, 4))).toMatch(/^Quel concert ! 4.000 points, rang B de moyenne\.$/);
  });
});
