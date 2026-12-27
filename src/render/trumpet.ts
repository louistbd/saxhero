/** La grande trompette de la tablature : une image faite d'après un modèle 3D (tools/trompette-3d.py). Ses boutons descendent avec les doigts. */
import { isLip, VALVES, type Fingering, type Key } from "../core/keys";
import { layer } from "./layers";
import { drawLettering, letteringWidth } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import { openPicture } from "./pictures";
import { TRUMPET } from "./trompette-data";
import type { Box } from "./types";

type Ctx = CanvasRenderingContext2D;
export interface TrumpetView {
  readonly pressed: Fingering;
  readonly expected: Fingering;
  /** Les doigts donnent la bonne note : plus rien n'est attendu. */
  readonly right: boolean;
  readonly blowing: boolean;
  /** Lettre du clavier de chaque touche. */
  readonly labels: ReadonlyMap<Key, string>;
}

export interface TrumpetRenderer {
  draw(ctx: Ctx, box: Box, view: TrumpetView): void;
  /** L'image de l'instrument est là. */
  readonly ready: boolean;
}

export function createTrumpetRenderer(): TrumpetRenderer {
  let image: ImageBitmap | undefined;
  openPicture(TRUMPET.file).then((it) => { image = it; }, (e: unknown) => console.warn("Image de la trompette non chargée", e));
  // Deux calques réutilisés : l'instrument avec ses boutons, puis le même avec son ombre, à la taille de l'écran.
  const [work, workCtx] = layer(TRUMPET.width, TRUMPET.height);
  const [shown, shownCtx] = layer(1, 1);
  let drawn = "";

  return {
    get ready() { return image !== undefined; },
    draw(ctx, box, view) {
      const k = Math.min(box.width / TRUMPET.width, box.height / TRUMPET.height);
      const [x, y] = [box.x + (box.width - TRUMPET.width * k) / 2, box.y];
      const at = (p: { readonly x: number; readonly y: number }): readonly [number, number] => [x + p.x * k, y + p.y * k];
      const ratio = ctx.getTransform().a;
      const [w, h] = [Math.round(TRUMPET.width * k * ratio), Math.round(TRUMPET.height * k * ratio)];
      if (image && w > 0 && h > 0) {
        const margin = Math.round(h * 0.12);
        const id = `${w}|${VALVES.map((v) => view.pressed.has(v)).join()}`;
        if (id !== drawn) {
          drawn = id;
          assemble(workCtx, image, view.pressed);
          shown.width = w + margin;
          shown.height = h + margin;
          shownCtx.shadowColor = withAlpha(PALETTE.encre, 0.5);
          shownCtx.shadowBlur = margin * 0.5;
          shownCtx.shadowOffsetX = margin * 0.3;
          shownCtx.shadowOffsetY = margin * 0.45;
          shownCtx.imageSmoothingQuality = "high";
          shownCtx.drawImage(work, 0, 0, w, h);
        }
        ctx.drawImage(shown, x, y, shown.width / ratio, shown.height / ratio);
      }
      if (view.blowing) drawSound(ctx, ...at(TRUMPET.bell), TRUMPET.height * k);
      const size = Math.max(18, TRUMPET.height * k * 0.108);
      VALVES.forEach((valve, i) => {
        const down = view.pressed.has(valve);
        const [bx, by] = at((down ? TRUMPET.down : TRUMPET.up)[i]!);
        token(ctx, bx, by - size * 0.95, size, view.labels.get(valve) ?? "", down ? (view.right || view.expected.has(valve) ? PALETTE.juste : PALETTE.canard) : view.expected.has(valve) && !view.right ? PALETTE.or : PALETTE.papier);
      });
      const lip = [...view.pressed].find(isLip);
      const wanted = [...view.expected].find(isLip);
      const [mx, my] = at(TRUMPET.mouth);
      if (lip ?? wanted) token(ctx, mx + size * 0.6, my - size * 1.9, size, view.labels.get((lip ?? wanted)!) ?? "", lip ? (view.right || lip === wanted ? PALETTE.juste : PALETTE.canard) : PALETTE.or);
    },
  };
}

/** L'instrument, ses boutons baissés pris dans la bande du dessous. */
function assemble(ctx: Ctx, image: ImageBitmap, pressed: Fingering): void {
  const { width, height, top, low, left, right } = TRUMPET;
  const each = (right - left) / VALVES.length;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height, 0, 0, width, height);
  VALVES.forEach((valve, i) => {
    if (!pressed.has(valve)) return;
    const from = Math.round(each * i);
    const wide = Math.round(each * (i + 1)) - from;
    ctx.clearRect(left + from, top, wide, low - top);
    ctx.drawImage(image, from, height, wide, low - top, left + from, top, wide, low - top);
  });
}

/** Une touche du clavier, ronde, ou plus large si son nom est long. */
function token(ctx: Ctx, x: number, y: number, size: number, text: string, color: string): void {
  const letter = size * 0.72;
  const wide = Math.max(size, letteringWidth(ctx, text, letter) + size * 0.5);
  ctx.beginPath();
  ctx.roundRect(x - wide / 2, y - size / 2, wide, size, size * 0.36);
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.encre;
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.encre;
  drawLettering(ctx, text, x, y + letter * 0.34, letter);
}

/** Le son sort du pavillon. */
function drawSound(ctx: Ctx, x: number, y: number, height: number): void {
  ctx.save();
  ctx.lineCap = "round";
  for (const [i, reach] of [0.12, 0.2, 0.28].entries()) {
    ctx.beginPath();
    ctx.ellipse(x + height * 0.02, y, height * reach * 0.62, height * (0.2 + reach * 0.5), 0, -0.9, 0.9);
    ctx.strokeStyle = withAlpha("#ffffff", 0.95 - i * 0.25);
    ctx.lineWidth = height * 0.018;
    ctx.stroke();
  }
  ctx.restore();
}
