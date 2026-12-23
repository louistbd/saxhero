import { describe, expect, it } from "vitest";
import { FINGERING_CHART, whichFingering } from "./fingerings";
import { DOUBTS, ODD_CASES } from "./review";

describe("fiche de relecture", () => {
  it("chaque doute porte sur une note de la tablature", () => {
    for (const d of DOUBTS) for (const n of d.notes) expect(FINGERING_CHART.has(n)).toBe(true);
  });
  it("les cas à essayer ne sont pas déjà dans la tablature", () => {
    for (const c of ODD_CASES) expect(whichFingering(c.keys)).toBeUndefined();
  });
});
