import { describe, expect, it } from "vitest";
import { fingering, SAX_KEYS } from "../core/keys";
import { keyStates } from "./sax";
import { KEY_PIECES, SAX_IMAGE } from "./sax-data";
import { FILL, grown, keyAtPoint, PEARLS, saxGeometry, SAX_RATIO, signedDistance } from "./sax-geometry";
import type { Box } from "./types";

const BOXES: Box[] = [
  [250, 540], [230, 560], [340, 690], [520, 1080], [900, 300], [200, 1200],
].map(([width, height]) => ({ x: 13, y: 27, width: width!, height: height! }));

describe.each(BOXES)("sax debout dans $width × $height", (box) => {
  const g = saxGeometry(box);

  it("n'est jamais étiré, tient dans la boîte et reste centré", () => {
    const { x, y, width, height } = g.place;
    expect(width / height).toBeCloseTo(SAX_RATIO, 6);
    expect(Math.max(width / box.width, height / box.height)).toBeCloseTo(FILL, 6);
    expect(x + width / 2).toBeCloseTo(box.x + box.width / 2, 6);
    expect(y + height / 2).toBeCloseTo(box.y + box.height / 2, 6);
  });

  it("retrouve chaque clé en son centre", () => {
    for (const key of SAX_KEYS) expect(keyAtPoint(g, g.keys[key].centre.x, g.keys[key].centre.y)).toBe(key);
  });

  it("garde toutes les clés et leur anneau dans la boîte", () => {
    for (const key of SAX_KEYS)
      for (const outline of [g.keys[key].outline, g.keys[key].pressed])
        for (const p of grown(outline, 5)) {
          expect(p.x).toBeGreaterThan(box.x);
          expect(p.x).toBeLessThan(box.x + box.width);
          expect(p.y).toBeGreaterThan(box.y);
          expect(p.y).toBeLessThan(box.y + box.height);
        }
  });
});

it("aligne les nacres de haut en bas : S X D F, puis J K L", () => {
  const { keys } = saxGeometry(BOXES[2]!);
  const heights = PEARLS.map((k) => keys[k].centre.y);
  expect([...heights].sort((a, b) => a - b)).toEqual(heights);
});

it("ne fait pas se chevaucher deux nacres", () => {
  const { keys } = saxGeometry(BOXES[0]!);
  for (const a of PEARLS)
    for (const b of PEARLS)
      if (a !== b) for (const p of keys[a].outline) expect(signedDistance(keys[b].outline, p), `${a} / ${b}`).toBeGreaterThan(1);
});

it("bouge chaque clé enfoncée, sans l'envoyer ailleurs", () => {
  const { keys } = saxGeometry(BOXES[2]!);
  for (const key of SAX_KEYS) {
    const { outline, pressed } = keys[key];
    const moved = Math.max(...pressed.map((p) => signedDistance(outline, p)));
    expect(moved, key).toBeGreaterThan(0.25);
    expect(moved, key).toBeLessThan(16);
  }
});

it("cale les pièces sur les réductions de l'image", () => {
  for (const key of SAX_KEYS) {
    expect(KEY_PIECES[key].length, key).toBeGreaterThan(0);
    for (const piece of KEY_PIECES[key]) {
      expect(piece.every((v) => v >= 0 && v % 4 === 0), key).toBe(true);
      expect(piece[4]! + piece[2]!).toBeLessThanOrEqual(SAX_IMAGE.width);
      expect(piece[5]! + piece[3]!).toBeLessThanOrEqual(SAX_IMAGE.height);
    }
  }
});

it("ne trouve rien à côté des clés", () => {
  const box = BOXES[2]!;
  expect(keyAtPoint(saxGeometry(box), box.x + 3, box.y + 300)).toBeUndefined();
});

describe("état des clés", () => {
  const la = fingering("g1", "g2");
  it("éclaire ce qui manque, enfonce ce que le joueur tient", () => {
    expect([...keyStates({ pressed: fingering("g1", "d1"), expected: la })]).toEqual([["g1", "enfoncee"], ["g2", "attendue"], ["d1", "enfoncee"]]);
  });
  it("accepte la bonne note par un autre doigté", () => {
    const bis = fingering("g1", "bis");
    expect(new Set(keyStates({ pressed: fingering("g1", "g2", "coteSib"), expected: bis }).values())).toEqual(new Set(["enfoncee"]));
  });
  it("n'éclaire rien quand rien n'est attendu", () => {
    expect([...keyStates({ pressed: la })]).toEqual([["g1", "enfoncee"], ["g2", "enfoncee"]]);
  });
});
