/** Version provisoire du sax : une rangée de clés. */
import { KEY_INFO, SAX_KEYS } from "../core/keys";
import type { Box, SaxRenderer } from "./types";

const place = (i: number, box: Box): { x: number; y: number } => ({
  x: box.x + ((i % 12) + 0.5) * (box.width / 12),
  y: box.y + (i < 12 ? 0.3 : 0.7) * box.height,
});

export function createSaxRenderer(): SaxRenderer {
  return {
    draw(ctx, box, view) {
      ctx.save();
      ctx.textAlign = "center";
      SAX_KEYS.forEach((k, i) => {
        const { x, y } = place(i, box);
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.fillStyle = view.pressed.has(k) ? "#D9A441" : "#F3EEE6";
        ctx.fill();
        if (view.expected?.has(k)) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#58C2A4";
          ctx.stroke();
        }
        ctx.fillStyle = "#0C1440";
        ctx.fillText(view.labels.get(k) ?? "", x, y + 4);
        ctx.fillStyle = "#F3EEE6";
        ctx.fillText(KEY_INFO[k].short, x, y + 36);
      });
      ctx.restore();
    },
    keyAt(px, py, box) {
      return SAX_KEYS.find((_, i) => {
        const { x, y } = place(i, box);
        return Math.hypot(px - x, py - y) < 22;
      });
    },
  };
}
