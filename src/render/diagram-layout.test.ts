import { describe, expect, it } from "vitest";
import { SAX_KEYS } from "../core/keys";
import { diagramLayout, LARGE, SMALL } from "./diagram-layout";

describe.each([["petit", SMALL], ["grand", LARGE]])("schéma de doigté, %s", (_, layout) => {
  it("place les 23 clés une seule fois, dans le cadre", () => {
    expect(layout.shapes.map((s) => s.key).sort()).toEqual([...SAX_KEYS].sort());
    for (const s of layout.shapes) {
      expect(s.x - s.hw).toBeGreaterThanOrEqual(0);
      expect(s.x + s.hw).toBeLessThanOrEqual(layout.width);
      expect(s.y - s.hh).toBeGreaterThanOrEqual(0);
      expect(s.y + s.hh).toBeLessThanOrEqual(layout.height);
    }
  });

  it("ne superpose aucune clé", () => {
    layout.shapes.forEach((a, i) => layout.shapes.slice(i + 1).forEach((b) => {
      const apart = a.round && b.round
        ? Math.hypot(a.x - b.x, a.y - b.y) >= a.hw + b.hw
        : Math.abs(a.x - b.x) >= a.hw + b.hw || Math.abs(a.y - b.y) >= a.hh + b.hh;
      expect(apart, `${a.key} / ${b.key}`).toBe(true);
    }));
  });
});

it("passe à la version détaillée au-delà de 120 px", () => {
  expect(diagramLayout(76)).toBe(SMALL);
  expect(diagramLayout(120)).toBe(SMALL);
  expect(diagramLayout(180)).toBe(LARGE);
});
