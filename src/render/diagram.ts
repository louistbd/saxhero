/** Schéma de doigté vertical, comme dans les méthodes : plein = fermé, creux = ouvert. */
import { KEY_INFO, type Fingering } from "../core/keys";
import { diagramLayout, FAMILIES, LARGE, type DiagramShape } from "./diagram-layout";
import { drawLettering, letteringWidth } from "./lettering";
import type { Box } from "./types";

/** `inside` : couleur des lettres dans une clé fermée. */
export function drawFingering(ctx: CanvasRenderingContext2D, box: Box, keys: Fingering, color: string, inside = "#ffffff"): void {
  const layout = diagramLayout(box.height);
  const detailed = layout === LARGE;
  const k = Math.min(box.width / layout.width, box.height / layout.height);
  const alpha = ctx.globalAlpha;
  ctx.save();
  ctx.translate(box.x + (box.width - layout.width * k) / 2, box.y + (box.height - layout.height * k) / 2);
  ctx.scale(k, k);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = detailed ? 1.6 : 1.1;

  const { divider } = layout;
  ctx.globalAlpha = alpha * 0.7;
  ctx.beginPath();
  ctx.moveTo(divider.x - divider.hw, divider.y);
  ctx.lineTo(divider.x + divider.hw, divider.y);
  ctx.stroke();

  for (const s of layout.shapes) {
    const closed = keys.has(s.key);
    const main = s.round && s.key !== "bis";
    if (closed) {
      ctx.globalAlpha = alpha;
      outline(ctx, s, 0);
      ctx.fill();
    } else if (main) {
      ctx.globalAlpha = alpha * (detailed ? 0.8 : 0.75);
      outline(ctx, s, ctx.lineWidth / 2);
      ctx.stroke();
    } else if (detailed || FAMILIES.some((f) => f.includes(s.key) && f.some((other) => keys.has(other)))) {
      ctx.globalAlpha = alpha * (detailed ? 0.4 : 0.3);
      outline(ctx, s, detailed ? 0.8 : 0);
      if (detailed) ctx.stroke();
      else ctx.fill();
    }
    if (detailed && !main) {
      const text = KEY_INFO[s.key].short;
      const size = Math.min(12, ((s.hw * 2 - 3.5) / letteringWidth(ctx, text, 1)));
      if (!closed && k < 0.75) continue; // trop petit : seules les clés enfoncées gardent leur nom
      ctx.globalAlpha = alpha * (closed ? 1 : 0.6);
      ctx.fillStyle = closed ? inside : color;
      drawLettering(ctx, text, s.x, s.y + size * 0.32, size);
      ctx.fillStyle = color;
    }
  }
  ctx.restore();
}

function outline(ctx: CanvasRenderingContext2D, s: DiagramShape, inset: number): void {
  ctx.beginPath();
  if (s.round) ctx.arc(s.x, s.y, s.hw - inset, 0, Math.PI * 2);
  else ctx.roundRect(s.x - s.hw + inset, s.y - s.hh + inset, (s.hw - inset) * 2, (s.hh - inset) * 2, Math.min(s.hw, s.hh) * 0.5);
}
