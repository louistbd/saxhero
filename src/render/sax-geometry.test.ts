import { describe, expect, it } from "vitest";
import { KEY_INFO, SAX_KEYS } from "../core/keys";
import { distanceToKey, keyAtPoint, saxGeometry, type KeyShape } from "./sax-geometry";
import type { Box } from "./types";

const BOXES: Box[] = [
  [900, 220], [900, 420], [1200, 300], [1440, 260], [2000, 220], [2000, 420],
].map(([width, height]) => ({ x: 13, y: 27, width: width!, height: height! }));

/** Points du contour, pour mesurer les écarts entre clés. */
function outline(k: KeyShape): { x: number; y: number }[] {
  return Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    let r = 0;
    while (distanceToKey(k, k.x + Math.cos(a) * r, k.y + Math.sin(a) * r) < 0) r += 0.25;
    return { x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r };
  });
}

describe.each(BOXES)("grand sax dans $width × $height", (box) => {
  const g = saxGeometry(box);
  const screen = (p: { x: number; y: number }) => ({ x: g.originX + p.x * g.scale, y: g.originY + p.y * g.scale });

  it("retrouve chaque clé en son centre et juste à l'intérieur de son bord", () => {
    for (const key of SAX_KEYS) {
      const k = g.keys[key];
      for (const p of [k, ...outline(k).map((q) => ({ x: k.x + (q.x - k.x) * 0.95, y: k.y + (q.y - k.y) * 0.95 }))]) {
        const { x, y } = screen(p);
        expect(keyAtPoint(g, x, y)).toBe(key);
      }
    }
  });

  it("sépare les clés et les garde dans la boîte", () => {
    for (const a of SAX_KEYS)
      for (const p of outline(g.keys[a])) {
        const { x, y } = screen(p);
        expect(x).toBeGreaterThan(box.x);
        expect(x).toBeLessThan(box.x + box.width);
        expect(y).toBeGreaterThan(box.y);
        expect(y).toBeLessThan(box.y + box.height);
        for (const b of SAX_KEYS)
          if (a !== b) expect(distanceToKey(g.keys[b], p.x, p.y), `${a} / ${b}`).toBeGreaterThan(2);
      }
  });

  it("laisse la place d'une lettre lisible", () => {
    for (const key of SAX_KEYS) expect(Math.min(g.keys[key].hw, g.keys[key].hh) * g.scale).toBeGreaterThan(10);
  });

  it("range la main gauche à gauche et la main droite à droite", () => {
    const x = (hand: string) => SAX_KEYS.filter((k) => KEY_INFO[k].hand === hand && /^[gd]\d$/.test(k)).map((k) => g.keys[k].x);
    expect(Math.max(...x("gauche"))).toBeLessThan(Math.min(...x("droite")));
  });
});

it("ne trouve rien à côté des clés", () => {
  const box = BOXES[2]!;
  expect(keyAtPoint(saxGeometry(box), box.x + 3, box.y + 3)).toBeUndefined();
});
