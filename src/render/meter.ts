/** L'accordeur : un cadran à aiguille, comme sur les vieux amplis. L'aiguille dit si la note est trop basse ou trop haute, le dôme dit laquelle. */
import { drawLettering, letteringWidth } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import type { Box } from "./types";

const { encre: INK, or: GOLD, juste: GOOD, nacre: PEARL } = PALETTE;

export interface MeterView {
  /** Place de l'aiguille : -1 un quart de ton trop bas, 0 juste, 1 un quart de ton trop haut. */
  readonly needle: number;
  /** Ce qui s'écrit sur le dôme : la note entendue. */
  readonly name: string;
  /** C'est la note qu'on attendait. */
  readonly right: boolean;
}

/** Au repos, l'aiguille se couche à gauche, sur sa butée. */
export const REST = -1.16;
/** Angle de l'aiguille à un quart de ton, depuis la verticale. */
const SWING = (41 * Math.PI) / 180;
/** Partie du cadran où la note est assez juste, dans l'unité de l'aiguille. */
const FINE = 0.24;

export function drawMeter(ctx: CanvasRenderingContext2D, box: Box, { needle, name, right }: MeterView): void {
  const { x, y, width, height } = box;
  const unit = Math.min(height, width / 1.75);
  const [cx, cy] = [x + width / 2, y + height * 0.5 + unit * 0.62];
  const radius = unit * 0.96;
  const place = (at: number, r: number): [number, number] => [cx + r * Math.sin(at * SWING), cy - r * Math.cos(at * SWING)];
  const arc = (from: number, to: number, r: number): void => { ctx.beginPath(); ctx.arc(cx, cy, r, from * SWING - Math.PI / 2, to * SWING - Math.PI / 2); ctx.stroke(); };
  ctx.save();
  ctx.lineCap = "butt";

  ctx.strokeStyle = GOOD;
  ctx.lineWidth = unit * 0.085;
  arc(-FINE, FINE, radius + unit * 0.0425);
  ctx.strokeStyle = INK;
  ctx.lineWidth = unit * 0.022;
  arc(-1, 1, radius);
  for (let i = -5; i <= 5; i++) {
    const big = i % 5 === 0;
    ctx.lineWidth = unit * (big ? 0.026 : 0.015);
    ctx.beginPath();
    ctx.moveTo(...place(i / 5, radius));
    ctx.lineTo(...place(i / 5, radius + unit * (big ? 0.085 : 0.05)));
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  drawLettering(ctx, "bas", ...place(-0.86, radius - unit * 0.14), unit * 0.085, "center");
  drawLettering(ctx, "haut", ...place(0.86, radius - unit * 0.14), unit * 0.085, "center");

  const at = Math.max(REST, Math.min(-REST, needle));
  ctx.strokeStyle = INK;
  ctx.lineWidth = unit * 0.026;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(...place(at, unit * 0.3));
  ctx.lineTo(...place(at, radius * 0.955));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, unit * 0.49, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  if (name) {
    ctx.fillStyle = right ? GOLD : PEARL;
    drawLettering(ctx, name, cx, cy - unit * 0.13, Math.min(unit * 0.27, (unit * 0.74) / letteringWidth(ctx, name, 1)));
  }
  // Le verre du cadran.
  ctx.fillStyle = withAlpha(PEARL, 0.16);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width * 0.42, y);
  ctx.lineTo(x + width * 0.16, y + height);
  ctx.lineTo(x, y + height);
  ctx.fill();
  ctx.restore();
}
