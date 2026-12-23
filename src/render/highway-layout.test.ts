import { describe, expect, it } from "vitest";
import { primaryFingering } from "../core/fingerings";
import { fingering } from "../core/keys";
import { chordOf, lanesOf, makeRoad, scaleAt, visibleSeconds, xAt, yAt } from "./highway-layout";

const BOX = { x: 0, y: 0, width: 900, height: 700 };

describe("la piste", () => {
  it("ne montre que les couloirs utiles", () => {
    expect(lanesOf([71, 69, 67].map(primaryFingering))).toEqual([1, 2, 3]);
    expect(lanesOf([65].map(primaryFingering))).toEqual([1, 2, 3, 4]);
    expect(lanesOf([62].map(primaryFingering))).toEqual([1, 2, 3, 4, 5, 6]);
    expect(lanesOf([68].map(primaryFingering))).toEqual([0, 1, 2, 3]);
  });
  it("ne laisse pas de trou dans la main droite", () => {
    expect(lanesOf([fingering("d3")])).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it("réunit les doigts voisins en une seule bande", () => {
    const lanes = [1, 2, 3, 4, 5, 6];
    expect(chordOf(lanes, primaryFingering(71)).slabs).toEqual([{ from: 0, to: 0 }]);
    expect(chordOf(lanes, primaryFingering(69)).slabs).toEqual([{ from: 0, to: 1 }]);
    expect(chordOf(lanes, primaryFingering(72)).slabs).toEqual([{ from: 1, to: 1 }]);
    expect(chordOf(lanes, primaryFingering(62)).slabs).toEqual([{ from: 0, to: 5 }]);
  });
  it("n'écrit que la touche du bis, qui enfonce aussi la première clé", () => {
    expect([...chordOf([1, 2, 3], primaryFingering(70)).keys]).toEqual([[0, ["bis"]]]);
  });
  it("n'a aucune bande quand tous les doigts sont levés", () => {
    expect(chordOf([1, 2, 3], primaryFingering(73)).slabs).toEqual([]);
  });
  it("met l'octave à part", () => {
    const chord = chordOf([1, 2, 3], primaryFingering(79));
    expect(chord.octave).toBe(true);
    expect(chord.slabs).toEqual([{ from: 0, to: 2 }]);
  });
});

describe("la perspective", () => {
  const road = makeRoad([1, 2, 3, 4], BOX, true);
  it("va de la ligne de jeu au bord haut", () => {
    expect(yAt(road, 0)).toBe(road.hit);
    expect(yAt(road, 1)).toBeCloseTo(road.top);
    expect(road.hit).toBeLessThan(BOX.height);
  });
  it("rapetisse vers le fond, toujours centrée", () => {
    expect(scaleAt(1)).toBe(0.5);
    expect(xAt(road, -road.half, 1) + xAt(road, road.half, 1)).toBeCloseTo(BOX.width);
  });
  it("tient dans l'écran avec tous les couloirs", () => {
    const wide = makeRoad([0, 1, 2, 3, 4, 5, 6, 7], { ...BOX, width: 700 }, true);
    expect(wide.half * 2).toBeLessThan(700);
    expect(wide.edges.at(-1)!.right).toBeCloseTo(wide.half);
  });
});

it("défile plus vite quand les notes sont serrées, sans changer d'allure au ralenti", () => {
  expect(visibleSeconds([0, 0.15, 0.3], 1)).toBeCloseTo(1.95);
  expect(visibleSeconds([0, 1, 2], 1)).toBe(3.2);
  expect(visibleSeconds([0, 2, 4], 0.5)).toBe(6.4);
});
