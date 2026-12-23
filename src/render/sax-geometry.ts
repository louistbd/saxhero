/** Où tombe le sax dans sa boîte, et quelle clé est sous un point. Les contours viennent du modèle 3D. */
import { SAX_KEYS, type SaxKey } from "../core/keys";
import { BELL_MOUTH, KEY_OUTLINES, PRESSED_OUTLINES, SAX_IMAGE } from "./sax-data";
import type { Box } from "./types";

export interface Point { readonly x: number; readonly y: number }

export interface KeyShape {
  readonly outline: readonly Point[];
  /** Le même contour, touche enfoncée. */
  readonly pressed: readonly Point[];
  readonly centre: Point;
  /** Plus petite demi-largeur : la place d'une lettre. */
  readonly inner: number;
}

export interface SaxGeometry {
  /** Rectangle de l'image, jamais étiré. */
  readonly place: Box;
  readonly keys: Readonly<Record<SaxKey, KeyShape>>;
  readonly bell: readonly Point[];
}

/** Les sept nacres des doigts principaux, de haut en bas. */
export const PEARLS: readonly SaxKey[] = ["g1", "bis", "g2", "g3", "d1", "d2", "d3"];

export const SAX_RATIO = SAX_IMAGE.width / SAX_IMAGE.height;

/** Part de la boîte occupée : un peu d'air autour du bec et du pavillon. */
export const FILL = 0.965;

export function saxGeometry(box: Box): SaxGeometry {
  const height = Math.min(box.height, box.width / SAX_RATIO) * FILL;
  const width = height * SAX_RATIO;
  const place = { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
  const points = (flat: readonly number[]): Point[] =>
    Array.from({ length: flat.length / 2 }, (_, i) => ({ x: place.x + flat[i * 2]! * width, y: place.y + flat[i * 2 + 1]! * height }));
  const keys = Object.fromEntries(SAX_KEYS.map((key): [SaxKey, KeyShape] => {
    const outline = points(KEY_OUTLINES[key]);
    const centre = middle(outline);
    return [key, { outline, pressed: points(PRESSED_OUTLINES[key]), centre, inner: -signedDistance(outline, centre) }];
  })) as Record<SaxKey, KeyShape>;
  return { place, keys, bell: points(BELL_MOUTH) };
}

/** Centre du rectangle qui contient les points. */
function middle(points: readonly Point[]): Point {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** Distance d'un point au bord d'un contour ; négative à l'intérieur. */
export function signedDistance(outline: readonly Point[], p: Point): number {
  let nearest = Infinity;
  let inside = false;
  outline.forEach((b, i) => {
    const a = outline.at(i - 1)!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    nearest = Math.min(nearest, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t));
    if (a.y > p.y !== b.y > p.y && p.x < a.x + ((p.y - a.y) / dy) * dx) inside = !inside;
  });
  return inside ? -nearest : nearest;
}

/** Contour agrandi de `by`, pour entourer une clé sans la toucher. */
export function grown(outline: readonly Point[], by: number): Point[] {
  const c = middle(outline);
  return outline.map((p, i) => {
    const a = outline.at(i - 1)!;
    const b = outline[(i + 1) % outline.length]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = (b.y - a.y) / length;
    let ny = -(b.x - a.x) / length;
    if (nx * (p.x - c.x) + ny * (p.y - c.y) < 0) { nx = -nx; ny = -ny; }
    return { x: p.x + nx * by, y: p.y + ny * by };
  });
}

/** Les plus petites clés font moins de dix pixels : on accepte un pointeur tout près. */
const REACH = 5;

export function keyAtPoint(g: SaxGeometry, x: number, y: number): SaxKey | undefined {
  let found: SaxKey | undefined;
  let best = REACH;
  for (const key of SAX_KEYS) {
    const d = signedDistance(g.keys[key].outline, { x, y });
    if (d < best) { best = d; found = key; }
  }
  return found;
}
