/** Velours, calques hors écran et hasard reproductible. */
type Ctx = CanvasRenderingContext2D;

export function layer(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext("2d")!];
}

/** Poil du velours : de courts brins clairs et sombres. */
export function drawNap(ctx: Ctx, w: number, h: number, px: number): void {
  const size = 256;
  const [tile, t] = layer(size, size);
  const random = seeded(23);
  for (let i = 0; i < 9000; i++) {
    const x = random() * size;
    const y = random() * size;
    t.strokeStyle = random() > 0.5 ? `rgba(130,155,255,${0.05 + random() * 0.09})` : `rgba(4,7,40,${0.06 + random() * 0.14})`;
    t.lineWidth = 0.6 + random() * 0.6;
    t.beginPath();
    t.moveTo(x, y);
    t.lineTo(x + 1.4, y - 2.4 - random() * 1.6);
    t.stroke();
  }
  const pattern = ctx.createPattern(tile, "repeat")!;
  pattern.setTransform(new DOMMatrix().scale(Math.max(1, px * 0.9)));
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
}

export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

