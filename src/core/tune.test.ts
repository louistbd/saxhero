import { describe, expect, it } from "vitest";
import { erase, nudge, punchIn, repitch, resize } from "./tune";
import type { TuneNote } from "./transcribe";

/** « 67@0+48 » : la note 67 au tic 0, pendant 48 tics. */
const read = (text: string): TuneNote[] => text.split(" ").filter(Boolean).map((t) => {
  const [, midi, tick, ticks] = /^(\d+)@(-?\d+)\+(\d+)$/.exec(t)!;
  return { midi: Number(midi), tick: Number(tick), ticks: Number(ticks) };
});
const show = (notes: readonly TuneNote[]): string => notes.map((n) => `${n.midi}@${n.tick}+${n.ticks}`).join(" ");
const TUNE = read("67@0+48 69@48+48 71@96+96 72@240+48");

describe("retoucher un air", () => {
  it("change la hauteur d'une note, sans sortir de l'étendue du sax", () => {
    expect(show(repitch(TUNE, 1, 70))).toBe("67@0+48 70@48+48 71@96+96 72@240+48");
    expect([repitch(TUNE, 0, 40)[0]!.midi, repitch(TUNE, 0, 120)[0]!.midi]).toEqual([58, 90]);
  });
  it("efface une note : celle d'avant la remplace si elles se touchaient", () => {
    expect(show(erase(TUNE, 1))).toBe("67@0+96 71@96+96 72@240+48");
    expect(show(erase(TUNE, 0))).toBe("69@48+48 71@96+96 72@240+48");
    expect(show(erase(TUNE, 3))).toBe("67@0+48 69@48+48 71@96+96");
  });
  it("allonge d'une croche : dans le silence, ou en poussant la note suivante", () => {
    expect(show(resize(TUNE, 2, 1))).toBe("67@0+48 69@48+48 71@96+120 72@240+48");
    expect(show(resize(TUNE, 0, 1))).toBe("67@0+72 69@72+24 71@96+96 72@240+48");
    // La suivante n'a plus de place : rien ne change.
    const tight = read("67@0+48 69@48+24 71@72+24");
    expect(resize(tight, 0, 1)).toBe(tight);
  });
  it("raccourcit d'une croche, et ne fait jamais disparaître une note", () => {
    expect(show(resize(TUNE, 2, -1))).toBe("67@0+48 69@48+48 71@96+72 72@240+48");
    const short = read("67@0+24");
    expect(resize(short, 0, -1)).toBe(short);
    // Après un triolet, on retombe sur une croche.
    expect(show(resize(read("67@0+32"), 0, -1))).toBe("67@0+24");
  });
  it("joue une note plus tôt ou plus tard, sans trou avec ses voisines", () => {
    expect(show(nudge(TUNE, 1, 1))).toBe("67@0+72 69@72+24 71@96+96 72@240+48");
    expect(show(nudge(TUNE, 1, -1))).toBe("67@0+24 69@24+72 71@96+96 72@240+48");
    // Seule dans le silence, elle garde sa durée.
    expect(show(nudge(TUNE, 3, 1))).toBe("67@0+48 69@48+48 71@96+96 72@264+48");
    expect(show(nudge(TUNE, 3, -1))).toBe("67@0+48 69@48+48 71@96+96 72@216+48");
    const tight = read("67@0+24 69@24+24");
    expect(nudge(tight, 1, -1)).toBe(tight);
    // La première peut commencer avant la mesure.
    expect(show(nudge(TUNE, 0, -1))).toBe("67@-24+72 69@48+48 71@96+96 72@240+48");
  });
  it("remplace les mesures rejouées et garde les autres", () => {
    const old = read("67@0+192 69@192+192 71@384+192 72@576+192");
    expect(show(punchIn(old, read("60@192+96 62@288+96"), 192, 384))).toBe("67@0+192 60@192+96 62@288+96 71@384+192 72@576+192");
    // Une levée prend la fin de la mesure d'avant ; une note trop tenue s'arrête où l'ancien air reprend.
    expect(show(punchIn(old, read("60@168+24 62@192+240"), 192, 384))).toBe("67@0+168 60@168+24 62@192+192 71@384+192 72@576+192");
    expect(show(punchIn(old, [], 192, 384))).toBe("67@0+192 71@384+192 72@576+192");
    expect(show(punchIn([], read("60@0+48"), 0, 192))).toBe("60@0+48");
  });
});
