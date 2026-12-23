/**
 * Géométrie du grand sax : silhouette et place des clés, sans aucun dessin.
 *
 * Tout est calculé dans un repère de 300 unités de haut, puis mis à l'échelle de la boîte.
 * L'instrument est vu de face, couché, bec à gauche : la gauche du musicien est en haut
 * (clés de paume, auriculaire gauche), sa droite en bas (clés de côté, auriculaire droit).
 */
import { SAX_KEYS, type SaxKey } from "../core/keys";
import type { Box } from "./types";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Une coupe du tube : centre, direction de l'axe et rayon. */
export interface Section extends Point {
  readonly angle: number;
  readonly radius: number;
}

/** Contour d'une clé : rectangle arrondi incliné (un cercle si hw = hh = corner). */
export interface KeyShape extends Point {
  readonly kind: "nacre" | "laiton";
  readonly hw: number;
  readonly hh: number;
  readonly corner: number;
  readonly angle: number;
}

export interface SaxGeometry {
  /** Pixels par unité. */
  readonly scale: number;
  readonly originX: number;
  readonly originY: number;
  /** Largeur en unités ; la hauteur vaut toujours 300. */
  readonly width: number;
  readonly neck: readonly Section[];
  readonly body: readonly Section[];
  readonly bow: readonly Section[];
  readonly bell: readonly Section[];
  readonly mouthpiece: { readonly from: Point; readonly angle: number; readonly length: number };
  readonly keys: Record<SaxKey, KeyShape>;
  /** Point du corps : `along` de 0 (bocal) à 1 (culasse), `up` en unités vers le pavillon. */
  readonly onBody: (along: number, up: number) => Point;
  readonly bodyAngle: number;
  readonly bodyRadius: (along: number) => number;
}

export const SAX_HEIGHT = 300;
const MIN_ASPECT = 3.3;
const MAX_ASPECT = 4.25;
const BOW_RADIUS = 53;

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export function saxGeometry(box: Box): SaxGeometry {
  const width = SAX_HEIGHT * clamp(box.width / box.height, MIN_ASPECT, MAX_ASPECT);
  const scale = Math.min(box.width / width, box.height / SAX_HEIGHT);
  const top = { x: 226, y: 136 };
  const bottom = { x: width - 134, y: 204 };
  const length = Math.hypot(bottom.x - top.x, bottom.y - top.y);
  const angle = Math.atan2(bottom.y - top.y, bottom.x - top.x);
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const bodyRadius = (t: number): number => 16.5 + 23.5 * t;
  const onBody = (t: number, up: number): Point => ({
    x: top.x + dir.x * t * length + dir.y * up,
    y: top.y + dir.y * t * length - dir.x * up,
  });

  const body = sample(120, (t) => ({ ...onBody(t, 0), angle, radius: bodyRadius(t) }));

  const bowCentre = onBody(1, BOW_RADIUS);
  const bow = sample(180, (t) => {
    const a = angle + Math.PI / 2 - t * Math.PI;
    return {
      x: bowCentre.x + Math.cos(a) * BOW_RADIUS,
      y: bowCentre.y + Math.sin(a) * BOW_RADIUS,
      angle: a - Math.PI / 2,
      radius: 40 + 1 * t,
    };
  });

  const bellStart = bow.at(-1)!;
  const bellLength = Math.min(length * 0.4, 320);
  const bell = sample(140, (t) => ({
    x: bellStart.x - dir.x * t * bellLength,
    y: bellStart.y - dir.y * t * bellLength,
    angle: angle - Math.PI,
    radius: 41 + 4 * t + 21 * t ** 5,
  }));

  const neck = sample(80, (t) => {
    const p = [top, { x: 168, y: 129 }, { x: 122, y: 126 }, { x: 105, y: 171 }] as const;
    const u = 1 - t;
    const at = (k: "x" | "y"): number =>
      u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k];
    const slope = (k: "x" | "y"): number =>
      u * u * (p[1][k] - p[0][k]) + 2 * u * t * (p[2][k] - p[1][k]) + t * t * (p[3][k] - p[2][k]);
    // Angle gardé continu : l'axe passe par la gauche, où atan2 saute de -π à π.
    const angle = (Math.atan2(slope("y"), slope("x")) + Math.PI * 2) % (Math.PI * 2);
    return { x: at("x"), y: at("y"), angle, radius: 15 - 6 * t };
  });
  const neckEnd = neck.at(-1)!;

  const place = (
    kind: KeyShape["kind"], t: number, up: number, hw: number, hh: number, corner: number, tilt = 0,
  ): KeyShape => ({ kind, ...onBody(t, up), hw, hh, corner, angle: angle + tilt });
  const pearl = (t: number, r = 21, up = 0): KeyShape => place("nacre", t, up, r, r, r);

  // Table de l'auriculaire gauche : quatre plaques serrées, de taille fixe.
  const table = (dx: number, up: number, hw: number, hh: number): KeyShape =>
    place("laiton", 0.452 + dx / length, up, hw, hh, 7);

  const keys: Record<SaxKey, KeyShape> = {
    faFourche: place("laiton", 0.03, 0, 15, 15, 15),
    g1: pearl(0.1),
    bis: pearl(0.168, 14.5, -5),
    g2: pearl(0.24),
    g3: pearl(0.335),
    d1: pearl(0.59),
    d2: pearl(0.685),
    d3: pearl(0.78),
    paumeFa: place("laiton", 0.005, 60, 23, 15, 13, -0.22),
    paumeMib: place("laiton", 0.1, 64, 23, 15, 13, -0.12),
    paumeRe: place("laiton", 0.195, 64, 23, 15, 13, 0.06),
    solDiese: table(-42, 79, 16, 37),
    doDieseGrave: table(0, 98.5, 22, 17.5),
    siGrave: table(0, 59.5, 22, 17.5),
    siBemolGrave: table(42, 79, 16, 37),
    octave: place("laiton", 0.07, -50, 24, 15, 15),
    coteMi: place("laiton", 0.4, -64, 24.5, 14.5, 8),
    coteDo: place("laiton", 0.49, -64, 24.5, 14.5, 8),
    coteSib: place("laiton", 0.58, -64, 24.5, 14.5, 8),
    faDieseTrille: place("laiton", 0.674, -62, 16, 14.5, 14.5),
    faDieseAigu: place("laiton", 0.76, -66, 22, 14.5, 13),
    cleMib: place("laiton", 0.862, -68, 24.5, 15, 9),
    cleDo: place("laiton", 0.953, -69, 24.5, 15, 9),
  };

  return {
    scale,
    originX: box.x + (box.width - width * scale) / 2,
    originY: box.y + (box.height - SAX_HEIGHT * scale) / 2,
    width, neck, body, bow, bell, keys, onBody, bodyRadius, bodyAngle: angle,
    mouthpiece: { from: neckEnd, angle: neckEnd.angle, length: 108 },
  };
}

function sample(count: number, at: (t: number) => Section): Section[] {
  return Array.from({ length: count + 1 }, (_, i) => at(i / count));
}

/** Distance signée au contour de la clé, en unités : négative à l'intérieur. */
export function distanceToKey(key: KeyShape, x: number, y: number): number {
  const c = Math.cos(key.angle);
  const s = Math.sin(key.angle);
  const dx = x - key.x;
  const dy = y - key.y;
  const qx = Math.abs(dx * c + dy * s) - key.hw + key.corner;
  const qy = Math.abs(dy * c - dx * s) - key.hh + key.corner;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - key.corner;
}

/** Clé dont le dessin contient ce point de l'écran. */
export function keyAtPoint(g: SaxGeometry, x: number, y: number): SaxKey | undefined {
  const ux = (x - g.originX) / g.scale;
  const uy = (y - g.originY) / g.scale;
  return SAX_KEYS.find((k) => distanceToKey(g.keys[k], ux, uy) <= 0);
}
