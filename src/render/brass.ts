/** Le laiton verni : un reflet d'atelier calculé selon l'orientation de la surface. */
import type { Section } from "./sax-geometry";

type Rgb = readonly [number, number, number];

/** Ce que renvoie le métal, de la surface tournée vers le bas (-1) à celle tournée vers le haut (1). */
const REFLECTION: readonly (readonly [number, Rgb])[] = [
  [-1, [30, 24, 62]],
  [-0.93, [74, 62, 104]], // velours bleu renvoyé par le bord inférieur
  [-0.8, [150, 98, 44]],
  [-0.66, [178, 118, 46]],
  [-0.5, [92, 55, 20]],
  [-0.36, [74, 42, 16]], // horizon sombre
  [-0.16, [140, 90, 32]],
  [0.08, [196, 141, 52]],
  [0.3, [223, 170, 74]],
  [0.46, [246, 214, 134]],
  [0.56, [255, 247, 216]], // lampe
  [0.64, [252, 226, 154]],
  [0.76, [217, 164, 65]],
  [0.9, [150, 98, 34]],
  [1, [92, 56, 22]],
];

export function brassColor(up: number, shade = 1): string {
  const u = Math.min(1, Math.max(-1, up));
  const i = Math.max(1, REFLECTION.findIndex(([at]) => at >= u));
  const [a, low] = REFLECTION[i - 1]!;
  const [b, high] = REFLECTION[i]!;
  const t = (u - a) / (b - a);
  const c = low.map((v, k) => Math.round(Math.min(255, (v + (high[k]! - v) * t) * shade)));
  return `rgb(${c.join(",")})`;
}

/** Lumière venue d'en haut à gauche. */
const LIGHT = { x: -0.3, y: -0.954 };
const STOPS = 26;

/** Tube de section ronde, dessiné tranche par tranche pour que les reflets suivent les courbes. */
export function drawTube(ctx: CanvasRenderingContext2D, sections: readonly Section[]): void {
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1]!;
    const b = sections[i]!;
    const angle = (a.angle + b.angle) / 2;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    const r = (a.radius + b.radius) / 2;
    const run = Math.hypot(b.x - a.x, b.y - a.y);
    // Pente du cône : un évasement tourne la surface vers l'arrière du tube.
    const slope = Math.atan2(b.radius - a.radius, run);
    const back = -Math.sin(slope) * (Math.cos(angle) * LIGHT.x + Math.sin(angle) * LIGHT.y);
    const across = (nx * LIGHT.x + ny * LIGHT.y) * Math.cos(slope);
    const g = ctx.createLinearGradient(x - nx * r, y - ny * r, x + nx * r, y + ny * r);
    for (let s = 0; s <= STOPS; s++) {
      const v = -Math.cos((s / STOPS) * Math.PI); // plus de points près des bords
      const lit = v * across + back * Math.sqrt(1 - v * v) * 0.9;
      const edge = 1 - 0.35 * Math.abs(v) ** 14;
      g.addColorStop((v + 1) / 2, brassColor(lit, edge));
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    const over = 1; // recouvrement, pour ne pas voir les joints
    const ox = Math.cos(angle) * over;
    const oy = Math.sin(angle) * over;
    const at = (s: Section, side: number): [number, number] => [
      s.x - Math.sin(s.angle) * s.radius * side,
      s.y + Math.cos(s.angle) * s.radius * side,
    ];
    const [ax, ay] = at(a, -1);
    const [bx, by] = at(b, -1);
    const [cx, cy] = at(b, 1);
    const [dx, dy] = at(a, 1);
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx + ox, by + oy);
    ctx.lineTo(cx + ox, cy + oy);
    ctx.lineTo(dx, dy);
    ctx.fill();
  }
}

/** Contour d'un tube. */
export function tubePath(sections: readonly Section[]): Path2D {
  const path = new Path2D();
  const side = (s: Section, k: number): [number, number] => [
    s.x - Math.sin(s.angle) * s.radius * k,
    s.y + Math.cos(s.angle) * s.radius * k,
  ];
  sections.forEach((s, i) => (i ? path.lineTo(...side(s, 1)) : path.moveTo(...side(s, 1))));
  for (let i = sections.length - 1; i >= 0; i--) path.lineTo(...side(sections[i]!, -1));
  path.closePath();
  return path;
}

/** Tige ronde entre deux points. */
export function drawRod(
  ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, radius: number,
): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  drawTube(ctx, [{ ...from, angle, radius }, { ...to, angle, radius }]);
}

/** Petite boule de laiton : bout de colonnette, vis. */
export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.05, x, y, r);
  g.addColorStop(0, brassColor(0.56));
  g.addColorStop(0.35, brassColor(0.3));
  g.addColorStop(0.75, brassColor(-0.16));
  g.addColorStop(1, brassColor(-0.4));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
