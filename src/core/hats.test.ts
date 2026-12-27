import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { echoRank } from "./echo";
import { ECHO_HAT, FIRST_HAT, goalOf, HATS, ownsHat, rewardFor, shines, TOUR_HAT } from "./hats";

describe("chapeaux", () => {
  it("celui de départ, un par morceau au plus, dans le même ordre, puis celui de la tournée et celui de L'écho", () => {
    const known = new Set(HATS.map((h) => h.id));
    expect(HATS.map((h) => h.id)).toEqual([FIRST_HAT, ...SONGS.map((s) => s.id).filter((id) => known.has(id)), TOUR_HAT, ECHO_HAT]);
  });
  it("celui de L'écho se gagne avec huit phrases de mémoire sur douze, et brille avec les douze", () => {
    const after = (remembered: number, before?: number): unknown => rewardFor(ECHO_HAT, before === undefined ? undefined : echoRank(before), echoRank(remembered));
    expect([0, 7, 8, 11, 12].map((n) => after(n))).toEqual([undefined, undefined, "chapeau", "chapeau", "chapeau"]);
    expect([7, 8, 11, 12].map((n) => after(n, 8))).toEqual([undefined, undefined, undefined, "éclat"]);
    expect([goalOf(ECHO_HAT, echoRank(7))?.text, goalOf(ECHO_HAT, echoRank(8))?.text, goalOf(ECHO_HAT, echoRank(12))]).toEqual(["gagner le casque de studio", "faire briller le casque de studio", undefined]);
  });
  it("celui de la tournée se gagne et brille comme les autres, avec le rang de la tournée entière", () => {
    expect(ownsHat(TOUR_HAT, undefined)).toBe(false);
    expect(rewardFor(TOUR_HAT, undefined, 3)).toBe("chapeau");
    expect(rewardFor(TOUR_HAT, 3, 5)).toBe("éclat");
  });
  it("le premier est toujours à soi, les autres se gagnent au rang B", () => {
    expect(ownsHat(FIRST_HAT, undefined)).toBe(true);
    expect([undefined, 0, 2, 3, 4, 5].map((r) => ownsHat("jingle", r))).toEqual([false, false, false, true, true, true]);
  });
  it("brille au rang S seulement", () => expect([undefined, 3, 4, 5].map(shines)).toEqual([false, false, false, true]));
  it("récompense une seule fois le chapeau, puis une seule fois l'éclat", () => {
    expect(rewardFor("jingle", undefined, 2)).toBeUndefined();
    expect(rewardFor("jingle", 2, 3)).toBe("chapeau");
    expect(rewardFor("jingle", 3, 4)).toBeUndefined();
    expect(rewardFor("jingle", 4, 5)).toBe("éclat");
    expect(rewardFor("jingle", 5, 5)).toBeUndefined();
    expect(rewardFor("jingle", 5, 1)).toBeUndefined();
  });
  it("un S du premier coup donne le chapeau", () => expect(rewardFor("jingle", undefined, 5)).toBe("chapeau"));
  it("un morceau sans chapeau ne donne rien", () => {
    expect(rewardFor("essai", undefined, 5)).toBeUndefined();
    expect(goalOf("essai", 0)).toBeUndefined();
  });
  it("dit ce qu'il reste à gagner", () => {
    expect(goalOf("jingle", undefined)).toEqual({ rank: "B", text: "gagner le bonnet de Noël" });
    expect(goalOf("montagne", 3)).toEqual({ rank: "S", text: "faire briller la couronne de cristaux" });
    expect(goalOf("jingle", 5)).toBeUndefined();
  });
});
