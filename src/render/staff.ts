/** Version provisoire de la portée défilante. */
import { frenchName, midiToPitch, staffDegree } from "../core/pitch";
import type { StaffRenderer } from "./types";

export function createStaffRenderer(): StaffRenderer {
  return {
    draw(ctx, box, view) {
      const gap = 12;
      const playX = box.x + box.width * 0.24;
      const bottom = box.y + box.height * 0.45;
      const y = (degree: number): number => bottom - ((degree - 30) * gap) / 2;
      ctx.save();
      ctx.strokeStyle = "#D9A441";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(box.x, bottom - i * gap);
        ctx.lineTo(box.x + box.width, bottom - i * gap);
        ctx.stroke();
      }
      ctx.fillRect(playX, box.y, 1, box.height);
      ctx.textAlign = "center";
      view.timeline.notes.forEach((n, i) => {
        const x = playX + (n.start - view.time) * view.pixelsPerSecond;
        if (x < box.x - 400 || x > box.x + box.width) return;
        const pitch = view.timeline.score.notes[i]!.pitch;
        const outcome = view.results.get(i)?.outcome;
        ctx.fillStyle = outcome === "raté" ? "#E4574B" : outcome ? "#58C2A4" : "#F3EEE6";
        ctx.globalAlpha = 0.3;
        ctx.fillRect(x, y(staffDegree(pitch)) - 4, (n.end - n.start) * view.pixelsPerSecond - 4, 8);
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.ellipse(x, y(staffDegree(pitch)), 8, 6, -0.3, 0, Math.PI * 2);
        ctx.fill();
        if (view.showNames) ctx.fillText(frenchName(pitch), x, bottom + 50);
      });
      const mine = y(staffDegree(midiToPitch(view.player.midi)));
      ctx.strokeStyle = "#F6D98A";
      ctx.beginPath();
      ctx.arc(playX, mine, view.player.blowing ? 12 : 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },
  };
}
