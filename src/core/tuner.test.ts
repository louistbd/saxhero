import { describe, expect, it } from "vitest";
import { Tuner } from "./tuner";

/** Joue des hauteurs réelles, soixante fois par seconde, et rend la première réponse avec son heure. */
function play(tuner: Tuner, midi: (at: number) => number | undefined, seconds = 2): { id: string; cents: number; at: number } | undefined {
  for (let i = 0; i < seconds * 60; i++) {
    const found = tuner.hear(midi(i / 60), i / 60);
    if (found) return { id: found.real.id, cents: found.cents, at: i / 60 };
  }
  return undefined;
}

describe("reconnaître l'instrument à son sol", () => {
  it.each([["soprano", 65], ["alto", 58], ["tenor", 53], ["baryton", 46]] as const)("un sol au %s", (id, real) => {
    expect(play(new Tuner("sax"), () => real)).toMatchObject({ id, cents: 0 });
  });
  it("à la trompette", () => expect(play(new Tuner("trompette"), () => 65.12)).toMatchObject({ id: "trompette", cents: 12 }));
  it("malgré le vibrato, et avec l'accord de l'instrument", () => {
    const found = play(new Tuner("sax"), (at) => 57.8 + 0.2 * Math.sin(at * 35))!;
    expect(found.id).toBe("alto");
    expect(Math.abs(found.cents + 20)).toBeLessThan(6);
  });
  it("très faux, l'accord reste dans ce que le jeu accepte", () => expect(play(new Tuner("sax"), () => 58.55)).toMatchObject({ id: "alto", cents: 45 }));
  it("attend que la note tienne : passer dessus ne suffit pas", () => {
    expect(play(new Tuner("sax"), () => 58)!.at).toBeGreaterThan(0.5);
    expect(play(new Tuner("sax"), (at) => 56 + Math.floor(at / 0.3) % 5)).toBeUndefined();
    expect(play(new Tuner("sax"), (at) => (at % 0.6 < 0.3 ? 58 : undefined))).toBeUndefined();
  });
  it("un accroc d'un instant ne fait pas tout recommencer", () => {
    expect(play(new Tuner("sax"), (at) => (at > 0.3 && at < 0.37 ? undefined : 58), 1)).toMatchObject({ id: "alto" });
  });
  it("dit qu'une autre note tient, et laquelle", () => {
    const tuner = new Tuner("sax");
    expect(play(tuner, () => 60.1, 2)).toBeUndefined();
    expect(tuner.other).toBeCloseTo(60.1);
    tuner.hear(undefined, 2.05);
    expect(tuner.other).toBeCloseTo(60.1);
    tuner.hear(undefined, 2.3);
    expect(tuner.other).toBeUndefined();
  });
});
