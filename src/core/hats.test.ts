import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { echoRank } from "./echo";
import { CONCERT_HAT, DUO_HAT, duoProgress, ECHO_HAT, FIRST_HAT, goalOf, HATS, ownsHat, rewardFor, shines, SOLO_HAT, soloProgress, TOUR_HAT } from "./hats";

describe("chapeaux", () => {
  it("celui de départ, un par morceau au plus, dans le même ordre, puis ceux de la tournée, de L'écho, du duo et des solos", () => {
    const known = new Set(HATS.map((h) => h.id));
    expect(HATS.map((h) => h.id)).toEqual([FIRST_HAT, ...SONGS.map((s) => s.id).filter((id) => known.has(id)), TOUR_HAT, ECHO_HAT, DUO_HAT, SOLO_HAT, CONCERT_HAT]);
  });
  it("celui du duo demande trois morceaux : rang B pour le gagner, rang S pour le faire briller", () => {
    expect([[], [5], [5, 5], [5, 5, 2], [3, 4, 5], [5, 5, 4, 1], [5, 3, 5, 5]].map((ranks) => duoProgress(ranks).rank)).toEqual([undefined, undefined, undefined, 2, 3, 4, 5]);
    expect(duoProgress([]).text).toBe("En duo, rang B sur trois morceaux pour gagner la casquette à deux visières.");
    expect(duoProgress([4, 2, 0]).text).toBe("En duo, rang B sur trois morceaux pour gagner la casquette à deux visières. Encore deux.");
    expect(duoProgress([4, 5, 2]).text).toBe("En duo, rang B sur trois morceaux pour gagner la casquette à deux visières. Encore un.");
    expect(duoProgress([4, 3, 5]).text).toBe("En duo, rang S sur trois morceaux pour faire briller la casquette à deux visières. Encore deux.");
    expect(duoProgress([5, 5, 5]).text).toBe("Rang S en duo sur trois morceaux : la casquette à deux visières brille de mille feux.");
  });
  it("celui des solos se gagne au premier, et brille au cinquième morceau", () => {
    expect([0, 1, 4, 5, 9].map((n) => soloProgress(n).rank)).toEqual([undefined, 3, 3, 5, 5]);
    expect(soloProgress(0).text).toBe("Improvise un solo de seize notes pour gagner l'ampoule des bonnes idées.");
    expect(soloProgress(2).text).toBe("Improvise un solo de seize notes sur cinq morceaux pour faire briller l'ampoule des bonnes idées. Encore trois.");
    expect(soloProgress(6).text).toBe("Un solo sur cinq morceaux : l'ampoule des bonnes idées brille de mille feux.");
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
