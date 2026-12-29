import { describe, expect, it } from "vitest";
import { FINGERING_CHART } from "../core/fingerings";
import { fingering, type Key } from "../core/keys";
import { extraKeysToShow, padStates } from "./keyboard";

const ALWAYS: readonly Key[] = ["octave", "g1", "bis", "g2", "g3", "d1", "d2", "d3"];

describe("le pupitre", () => {
  it("montre toutes les clés de tous les doigtés, même quand il faut deux petites clés", () => {
    for (const list of FINGERING_CHART.values()) for (const { name, keys } of list) {
      const shown = [...ALWAYS.filter((k) => keys.has(k)), ...extraKeysToShow(keys, new Set())];
      expect(new Set(shown), name).toEqual(keys);
    }
    expect(extraKeysToShow(FINGERING_CHART.get(61)![0]!.keys, new Set())).toEqual(["doDieseGrave", "cleDo"]);
  });
  it("montre aussi celle qu'on tient en trop, à sa place, et ne répète pas celle qu'on attend", () => {
    expect(extraKeysToShow(fingering("g1", "cleDo"), fingering("g1", "cleDo", "solDiese"))).toEqual(["solDiese", "cleDo"]);
    expect(extraKeysToShow(fingering("g1", "bis"), fingering("octave", "g1"))).toEqual([]);
  });
});

describe("la couleur des touches", () => {
  const la = fingering("g1", "g2");
  const colours = (state: Parameters<typeof padStates>[0], ...keys: Key[]): string[] => keys.map(padStates(state).of);

  it("quand la note suivante s'annonce, les touches de la précédente ne sont pas de trop : celle à lever pâlit, celle à ajouter s'allume", () => {
    expect(colours({ pressed: la, expected: fingering("g1", "g3"), leaving: la, blowing: true }, "g1", "g2", "g3", "d1")).toEqual(["juste", "lever", "attendue", "libre"]);
  });
  it("une touche qui n'est à aucune des deux notes est de trop, et la précédente l'est aussi quand son temps est passé", () => {
    expect(colours({ pressed: fingering("g1", "g2", "d1"), expected: fingering("g1", "g3"), leaving: la, blowing: true }, "g1", "g2", "d1")).toEqual(["juste", "lever", "trop"]);
    expect(colours({ pressed: la, expected: fingering("g1", "g3"), blowing: true }, "g1", "g2", "g3")).toEqual(["juste", "trop", "attendue"]);
  });
  it("quand les doigts y sont, tout est vert, même par un autre doigté", () => {
    expect(colours({ pressed: la, expected: fingering("g2"), leaving: la, blowing: true, right: true }, "g1", "g2")).toEqual(["juste", "juste"]);
  });
  it("avant un si♭ au bis, l'index déjà posé reste juste", () => {
    expect(colours({ pressed: la, expected: fingering("g1", "bis"), leaving: la, blowing: true }, "g1", "g2", "bis")).toEqual(["juste", "lever", "attendue"]);
  });
});
