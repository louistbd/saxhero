/** Le laiton verni : un reflet d'atelier calculé selon l'orientation de la surface. */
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
