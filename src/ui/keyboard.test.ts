import { describe, expect, it } from "vitest";
import { FINGERING_CHART } from "../core/fingerings";
import { fingering, type Key } from "../core/keys";
import { extraKeysToShow } from "./keyboard";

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
