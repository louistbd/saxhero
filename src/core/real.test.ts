import { describe, expect, it } from "vitest";
import { usualFingering } from "./instruments";
import { delayed, readReal, REALS, realsOf, roundTrip, tunedBy, TUNING_NOTE } from "./real";

describe("reconnaître le vrai instrument", () => {
  it("d'après la hauteur de son sol", () => {
    expect(tunedBy("sax", 65)?.id).toBe("soprano");
    expect(tunedBy("sax", 58)?.id).toBe("alto");
    expect(tunedBy("sax", 53)?.id).toBe("tenor");
    expect(tunedBy("sax", 46)?.id).toBe("baryton");
    expect(tunedBy("trompette", 65)?.id).toBe("trompette");
  });
  it("même s'il est accordé un peu haut ou un peu bas", () => {
    expect(tunedBy("sax", 58.45)?.id).toBe("alto");
    expect(tunedBy("sax", 52.6)?.id).toBe("tenor");
  });
  it("mais pas sur une autre note", () => {
    for (const other of [57, 59, 60, 70, 77]) expect(tunedBy("sax", other), `note réelle ${other}`).toBeUndefined();
    // Un sol de saxophone alto n'est pas un sol de trompette.
    expect(tunedBy("trompette", 58)).toBeUndefined();
  });
  it("chacun lit les notes de sa famille, avec ses doigtés", () => {
    expect(realsOf("sax").map((r) => r.id)).toEqual(["soprano", "alto", "tenor", "baryton"]);
    expect(realsOf("trompette").map((r) => r.id)).toEqual(["trompette"]);
    for (const { player } of realsOf("sax")) expect([...usualFingering(player, TUNING_NOTE)]).toEqual(["g1", "g2", "g3"]);
    expect([...usualFingering(REALS.trompette.player, 69)]).toEqual(["p1", "p2"]);
    expect(REALS.tenor.player.transposition).toBe(-14);
  });
});

describe("garder le réglage", () => {
  const real = { id: "tenor", lag: 0.08, cents: -12 } as const;
  it("se décale, sans jamais devenir illisible", () => {
    expect(delayed(real, 0.05).lag).toBeCloseTo(0.13);
    for (const much of [-9, 9]) expect(readReal(delayed(real, much), "sax")).toBeDefined();
  });
  it("se relit tel quel, sans rien garder d'autre", () => expect(readReal({ ...real, autre: 1 }, "sax")).toEqual(real));
  it("abîmé, ou pour un autre instrument, il se refait", () => {
    for (const broken of [undefined, null, 3, "tenor", {}, { ...real, id: "flûte" }, { ...real, id: "toString" }, { ...real, lag: "0" }, { ...real, lag: 5 }, { ...real, lag: NaN }, { ...real, cents: 90 }, { id: "tenor" }])
      expect(readReal(broken, "sax"), JSON.stringify(broken)).toBeUndefined();
    expect(readReal(real, "trompette")).toBeUndefined();
  });
});

describe("mesurer le retard du son", () => {
  const clicks = { first: 10, beat: 0.6, count: 8 };
  const played = (delay: number, wobble: readonly number[] = [0]): number[] => Array.from({ length: 8 }, (_, i) => 10 + i * 0.6 + delay + wobble[i % wobble.length]!);

  it("entre un clic et la note qui lui répond", () => {
    expect(roundTrip(played(0.07), clicks)?.delay).toBeCloseTo(0.07, 6);
    expect(roundTrip(played(0.07, [0.02, -0.02, 0, 0.01, -0.01]), clicks)?.delay).toBeCloseTo(0.07, 2);
  });
  it("même très long, avec un casque sans fil", () => {
    expect(roundTrip(played(0.42), clicks)?.delay).toBeCloseTo(0.42, 6);
  });
  it("un musicien en avance sur le clic ne donne jamais un retard négatif", () => {
    expect(roundTrip(played(-0.02), clicks)?.delay).toBe(0);
  });
  it("sans se laisser tromper par une note en trop, ni par ce qui est joué avant ou après les clics", () => {
    const starts = [4, 7.2, 9.4, ...played(0.08), 11.55, 13.3, 15.6, 18].sort((a, b) => a - b);
    expect(roundTrip(starts, clicks)?.delay).toBeCloseTo(0.08, 6);
  });
  it("ne dit rien quand il manque trop de notes", () => {
    expect(roundTrip(played(0.07).slice(0, 4), clicks)).toBeUndefined();
    expect(roundTrip([], clicks)).toBeUndefined();
  });
  it("ne dit rien quand les notes ne suivent pas les clics", () => {
    expect(roundTrip([10.05, 10.95, 11.3, 12.25, 12.5, 13.4, 13.75, 14.6], clicks)).toBeUndefined();
  });
});
