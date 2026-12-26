import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { FIRST_HAT, goalOf, HATS, ownsHat, rewardFor, shines, TOUR_HAT } from "./hats";

describe("chapeaux", () => {
  it("celui de départ, un par morceau au plus, dans le même ordre, puis celui de la tournée", () => {
    const known = new Set(HATS.map((h) => h.id));
    expect(HATS.map((h) => h.id)).toEqual([FIRST_HAT, ...SONGS.map((s) => s.id).filter((id) => known.has(id)), TOUR_HAT]);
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
