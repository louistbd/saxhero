/** Version provisoire du petit schéma de doigté, vertical comme dans les méthodes. */
import type { Fingering, SaxKey } from "../core/keys";
import type { Box } from "./types";

const COLUMN: readonly SaxKey[] = ["g1", "g2", "g3", "d1", "d2", "d3"];

export function drawFingering(ctx: CanvasRenderingContext2D, box: Box, keys: Fingering, color = "#F3EEE6"): void {
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = color;
  const step = box.height / 7;
  COLUMN.forEach((k, i) => {
    ctx.beginPath();
    ctx.arc(box.x + box.width / 2, box.y + step * (i + 0.5 + (i > 2 ? 1 : 0)), step * 0.38, 0, Math.PI * 2);
    if (keys.has(k)) ctx.fill();
    else ctx.stroke();
  });
  ctx.restore();
}
