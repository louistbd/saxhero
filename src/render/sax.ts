/** Le grand sax alto, couché dans son étui. Le décor est mis en cache ; seules les clés sont redessinées. */
import { SAX_KEYS, type SaxKey } from "../core/keys";
import { brassColor, drawBall, drawRod, drawTube, tubePath } from "./brass";
import { FONTS, PALETTE, withAlpha } from "./palette";
import { keyAtPoint, saxGeometry, type KeyShape, type Point, type SaxGeometry } from "./sax-geometry";
import type { Box, SaxRenderer, SaxView } from "./types";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const MAIN: readonly SaxKey[] = ["g1", "g2", "g3", "d1", "d2", "d3"];

export function createSaxRenderer(): SaxRenderer {
  let cache: { id: string; canvas: HTMLCanvasElement } | undefined;
  let geometry: { id: string; value: SaxGeometry } | undefined;

  const geometryFor = (box: Box): SaxGeometry => {
    const id = `${box.x},${box.y},${box.width},${box.height}`;
    if (geometry?.id !== id) geometry = { id, value: saxGeometry(box) };
    return geometry.value;
  };

  return {
    draw(ctx, box, view) {
      if (box.width < 1 || box.height < 1) return;
      const m = ctx.getTransform();
      // Au moins le double : le décor fin est lissé en étant réduit.
      const ratio = Math.min(3, Math.max(2, Math.hypot(m.a, m.b)));
      const id = `${box.width}×${box.height}×${ratio}`;
      if (cache?.id !== id) cache = { id, canvas: renderCase(box, ratio) };
      ctx.drawImage(cache.canvas, box.x, box.y, box.width, box.height);

      const g = geometryFor(box);
      ctx.save();
      ctx.translate(g.originX, g.originY);
      ctx.scale(g.scale, g.scale);
      if (view.blowing) drawBreath(ctx, g, view);
      for (const key of SAX_KEYS) drawKey(ctx, key, g.keys[key], view);
      ctx.restore();
    },
    keyAt: (x, y, box) => keyAtPoint(geometryFor(box), x, y),
  };
}

// ---------------------------------------------------------------- décor fixe

function layer(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext("2d")!];
}

function renderCase(box: Box, ratio: number): HTMLCanvasElement {
  const [canvas, ctx] = layer(box.width * ratio, box.height * ratio);
  const g = saxGeometry({ ...box, x: 0, y: 0 });
  const toUnits = (c: Ctx): void => c.setTransform(ratio * g.scale, 0, 0, ratio * g.scale, g.originX * ratio, g.originY * ratio);

  drawVelvet(ctx, canvas.width, canvas.height, ratio * g.scale);
  drawRecess(ctx, canvas, g, toUnits, ratio * g.scale);
  drawEdge(ctx, canvas.width, ratio * g.scale);
  toUnits(ctx);
  drawInstrument(ctx, g, ratio * g.scale);
  return canvas;
}

/** Velours bleu roi : dégradé de lampe, poil brossé et grain. */
function drawVelvet(ctx: Ctx, w: number, h: number, px: number): void {
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#2540A6");
  base.addColorStop(0.45, PALETTE.velours);
  base.addColorStop(1, "#131F66");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const random = seeded(7);
  for (let i = 0; i < 26; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = (60 + random() * 130) * px;
    const patch = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const light = random() > 0.5;
    patch.addColorStop(0, light ? "rgba(92,122,232,0.13)" : "rgba(6,10,48,0.18)");
    patch.addColorStop(1, light ? "rgba(92,122,232,0)" : "rgba(6,10,48,0)");
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5 + random() * 0.4);
    ctx.scale(1, 0.34);
    ctx.fillStyle = patch;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }
  drawNap(ctx, w, h, px);
}

/** Poil du velours : de courts brins clairs et sombres. */
function drawNap(ctx: Ctx, w: number, h: number, px: number): void {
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

/** Le logement moulé : une empreinte plus large que le sax, creusée dans le velours. */
function drawRecess(ctx: Ctx, canvas: HTMLCanvasElement, g: SaxGeometry, toUnits: (c: Ctx) => void, px: number): void {
  const { width: w, height: h } = canvas;
  const [mask, m] = layer(w, h);
  toUnits(m);
  m.fillStyle = m.strokeStyle = "#000";
  m.lineJoin = m.lineCap = "round";
  m.lineWidth = 24;
  for (const tube of [g.neck, g.body, g.bow, g.bell]) {
    const p = tubePath(tube);
    m.fill(p);
    m.stroke(p);
  }
  const { from, angle, length } = g.mouthpiece;
  m.lineWidth = 50;
  m.beginPath();
  m.moveTo(from.x, from.y);
  m.lineTo(from.x + Math.cos(angle) * length * 0.86, from.y + Math.sin(angle) * length * 0.86);
  m.stroke();
  m.lineWidth = 17;
  for (const k of SAX_KEYS) {
    m.beginPath();
    keyPath(m, g.keys[k]);
    m.fill();
    m.stroke();
  }
  // Chaque clé rejoint le corps par un passage : une seule empreinte, pas des îlots.
  for (const k of SAX_KEYS) {
    const key = g.keys[k];
    const foot = g.onBody(along(g, key), 0);
    m.lineWidth = Math.min(key.hw, 24) * 2 + 17;
    m.lineCap = "butt";
    m.beginPath();
    m.moveTo(key.x, key.y);
    m.lineTo(foot.x, foot.y);
    m.stroke();
  }
  // Les touches voisines partagent la même rainure.
  m.lineCap = "round";
  for (const group of [["paumeFa", "paumeMib", "paumeRe"], ["coteMi", "coteDo", "coteSib", "faDieseTrille", "faDieseAigu", "cleMib", "cleDo"]] as const) {
    m.lineWidth = 47;
    m.beginPath();
    for (const key of group) m.lineTo(g.keys[key].x, g.keys[key].y);
    m.stroke();
    for (const key of [group[group.length - 1]!, group[0]!]) {
      const foot = g.onBody(along(g, g.keys[key]), 0);
      m.lineTo(foot.x, foot.y);
    }
    m.fill();
  }
  // Entre le corps et le pavillon, le fond reste creux.
  const mouth = g.bell.at(-1)!;
  m.beginPath();
  for (const s of [g.onBody(along(g, mouth), 0), ...g.bow, mouth]) m.lineTo(s.x, s.y);
  m.fill();

  const [floor, f] = layer(w, h);
  f.drawImage(mask, 0, 0);
  f.globalCompositeOperation = "source-in";
  const depth = f.createLinearGradient(0, 0, 0, h);
  depth.addColorStop(0, "#111C5E");
  depth.addColorStop(1, "#1A2C80");
  f.fillStyle = depth;
  f.fillRect(0, 0, w, h);
  f.globalCompositeOperation = "source-atop";
  drawNap(f, w, h, px);
  // Ombre du bord supérieur, portée dans le creux : on ombre le négatif du masque.
  const [negative, n] = layer(w + 200, h + 200);
  n.fillRect(0, 0, w + 200, h + 200);
  n.globalCompositeOperation = "destination-out";
  n.drawImage(mask, 100, 100);
  f.shadowColor = "rgba(3,5,30,0.95)";
  f.shadowBlur = 16 * px;
  f.shadowOffsetY = 7 * px;
  f.shadowOffsetX = 3 * px;
  f.drawImage(negative, -100, -100);

  // Lèvre éclairée, en bas de l'empreinte.
  const [lip, l] = layer(w, h);
  l.drawImage(mask, 0, 0);
  l.globalCompositeOperation = "source-in";
  l.fillStyle = "#4A68D8";
  l.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.filter = `blur(${1.1 * px}px)`;
  ctx.drawImage(lip, 0.6 * px, 2.2 * px);
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  ctx.drawImage(floor, 0, 0);
  ctx.restore();
}

/** Bord de l'étui : cuir piqué et deux charnières, là où le couvercle rejoint le fond. */
function drawEdge(ctx: Ctx, w: number, px: number): void {
  const t = 5 * px;
  const leather = ctx.createLinearGradient(0, 0, 0, t);
  leather.addColorStop(0, "#5A3627");
  leather.addColorStop(0.5, PALETTE.cuir);
  leather.addColorStop(1, "#1C0E0A");
  ctx.save();
  ctx.shadowColor = "rgba(3,5,30,0.8)";
  ctx.shadowBlur = 6 * px;
  ctx.shadowOffsetY = 2 * px;
  ctx.fillStyle = leather;
  ctx.fillRect(0, 0, w, t);
  ctx.restore();
  ctx.strokeStyle = "rgba(226,190,140,0.55)";
  ctx.lineWidth = 0.8 * px;
  ctx.setLineDash([4 * px, 2.6 * px]);
  ctx.beginPath();
  ctx.moveTo(0, t * 0.55);
  ctx.lineTo(w, t * 0.55);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const x of [34 * px, w - 34 * px]) drawHinge(ctx, x, px);
}

/** Charnière de laiton : un canon à trois nœuds et une feuille vissée. */
function drawHinge(ctx: Ctx, x: number, px: number): void {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(px, px);
  const leaf = ctx.createLinearGradient(0, 4, 0, 16);
  leaf.addColorStop(0, brassColor(0.3));
  leaf.addColorStop(1, brassColor(-0.1));
  shadowed(ctx, px, 4, 1, 3, 0.8, () => {
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.roundRect(-22, 3, 44, 13, 2.5);
    ctx.fill();
  });
  for (const sx of [-14, 0, 14]) {
    drawBall(ctx, sx, 11, 2.4);
    ctx.strokeStyle = "rgba(50,24,6,0.8)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(sx - 1.7, 12);
    ctx.lineTo(sx + 1.7, 10);
    ctx.stroke();
  }
  drawTube(ctx, [{ x: -22, y: 3, angle: 0, radius: 3.6 }, { x: 22, y: 3, angle: 0, radius: 3.6 }]);
  ctx.fillStyle = "rgba(40,18,4,0.8)";
  for (const sx of [-7.5, 7.5]) ctx.fillRect(sx - 0.4, -0.6, 0.8, 7.2);
  ctx.restore();
}

function drawInstrument(ctx: Ctx, g: SaxGeometry, px: number): void {
  const tubes = [g.neck, g.body, g.bow, g.bell].map(tubePath);
  // Ombre de l'instrument sur le velours.
  ctx.save();
  ctx.shadowColor = "rgba(2,3,24,0.9)";
  ctx.shadowBlur = 13 * px;
  ctx.shadowOffsetX = 4 * px;
  ctx.shadowOffsetY = 9 * px;
  ctx.fillStyle = "#3a2410";
  for (const p of tubes) ctx.fill(p);
  ctx.restore();

  drawMouthpiece(ctx, g, px);
  drawTube(ctx, g.neck);
  drawNeckFittings(ctx, g);
  drawTube(ctx, g.body);
  drawTube(ctx, g.bow);
  drawTube(ctx, g.bell);
  drawBands(ctx, g);
  drawEngraving(ctx, g);
  drawBellMouth(ctx, g);
  drawMechanism(ctx, g, px);
}

function shadowed(ctx: Ctx, px: number, blur: number, dx: number, dy: number, alpha: number, draw: () => void): void {
  ctx.save();
  ctx.shadowColor = `rgba(20,8,4,${alpha})`;
  ctx.shadowBlur = blur * px;
  ctx.shadowOffsetX = dx * px;
  ctx.shadowOffsetY = dy * px;
  draw();
  ctx.restore();
}

/** Bec en ébonite, ligature et anche, puis le liège du bocal. */
function drawMouthpiece(ctx: Ctx, g: SaxGeometry, px: number): void {
  const { from, angle, length } = g.mouthpiece;
  ctx.save();
  ctx.translate(from.x, from.y);
  ctx.rotate(angle);
  const across = (stops: readonly (readonly [number, string])[], r: number): CanvasGradient => {
    // L'axe pointe vers le bas : le côté éclairé (à gauche) est à +y.
    const s = ctx.createLinearGradient(0, r, 0, -r);
    for (const [at, color] of stops) s.addColorStop(at, color);
    return s;
  };
  ctx.fillStyle = across([[0, "#6B4A2C"], [0.3, "#D6AE7C"], [0.6, "#B98A56"], [1, "#4E331C"]], 10);
  ctx.fillRect(-3, -9.5, 24, 19);

  const start = 14;
  const outline = new Path2D();
  outline.moveTo(start, -14.5);
  outline.lineTo(start + 4, -15.5);
  outline.lineTo(length * 0.62, -15);
  // Table de l'anche presque droite, dessus en biseau vers la pointe.
  outline.quadraticCurveTo(length * 0.82, -14.5, length, -11.5);
  outline.quadraticCurveTo(length + 1.5, -9.5, length - 1, -8.5);
  outline.quadraticCurveTo(length * 0.8, 4, length * 0.66, 14);
  outline.quadraticCurveTo(length * 0.6, 15.5, length * 0.52, 15.5);
  outline.lineTo(start + 4, 15.5);
  outline.lineTo(start, 14.5);
  outline.closePath();
  shadowed(ctx, px, 12, 4, 8, 0.9, () => {
    ctx.fillStyle = "#0B0A10";
    ctx.fill(outline);
  });
  ctx.fillStyle = across(
    [[0, "#08070C"], [0.14, "#2A2833"], [0.24, "#B9BACB"], [0.31, "#4B4958"], [0.5, "#17151E"], [0.85, "#0A090E"], [0.95, "#2B3566"], [1, "#0A0A12"]], 15.5,
  );
  ctx.fill(outline);
  // Anche, visible du côté opposé au biseau.
  ctx.fillStyle = across([[0, "#C9A96C"], [1, "#E9D4A0"]], 15);
  ctx.beginPath();
  ctx.moveTo(38, -15.6);
  ctx.lineTo(length * 0.78, -15.2);
  ctx.lineTo(length - 1, -11.8);
  ctx.lineTo(length * 0.7, -12);
  ctx.lineTo(38, -11.5);
  ctx.fill();
  // Filets d'or du bec.
  ctx.strokeStyle = withAlpha(PALETTE.laiton, 0.8);
  ctx.lineWidth = 0.9;
  for (const x of [start + 7, start + 9.5]) {
    ctx.beginPath();
    ctx.moveTo(x, -15.3);
    ctx.lineTo(x, 15.3);
    ctx.stroke();
  }
  ctx.restore();

  // Ligature : une bague de laiton à deux vis.
  const at = (d: number, side = 0): Point => ({
    x: from.x + Math.cos(angle) * d - Math.sin(angle) * side,
    y: from.y + Math.sin(angle) * d + Math.cos(angle) * side,
  });
  const ring = (a: number, b: number, r: number): void =>
    drawTube(ctx, [a, b].map((d) => ({ ...at(d), angle, radius: r })));
  ring(37, 60, 16.8);
  ring(37, 39.5, 17.8);
  ring(57.5, 60, 17.8);
  for (const d of [42.5, 54.5]) {
    drawRod(ctx, at(d, -17), at(d, -25), 1.7);
    const head = at(d, -26);
    drawBall(ctx, head.x, head.y, 3.6);
  }
}

/** Bague du bocal, pontet de la clé d'octave. */
function drawNeckFittings(ctx: Ctx, g: SaxGeometry): void {
  const band = (i: number, j: number, extra: number): void =>
    drawTube(ctx, g.neck.slice(i, j + 1).map((s) => ({ ...s, radius: s.radius + extra })));
  band(73, 80, 1.4);
  // Clé d'octave du bocal : une longue tige courbe posée sur un petit tampon.
  const line = [12, 20, 28, 36, 44, 50].map((i) => {
    const s = g.neck[i]!;
    const lift = s.radius + 4;
    return { x: s.x + Math.sin(s.angle) * -lift, y: s.y + Math.cos(s.angle) * lift };
  });
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [width, color, dy] of [[4.6, "#4A2C10", 0.8], [3.4, "#C48D34", 0], [1.3, "#FBE7AE", -0.8]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    line.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dy) : ctx.moveTo(p.x, p.y + dy)));
    ctx.stroke();
  }
  ctx.restore();
  const pad = line.at(-1)!;
  drawBall(ctx, pad.x, pad.y, 5);
}

/** Bagues qui réunissent les pièces : bocal, culasse, pavillon. */
function drawBands(ctx: Ctx, g: SaxGeometry): void {
  const band = (sections: readonly { x: number; y: number; angle: number; radius: number }[], extra: number): void =>
    drawTube(ctx, sections.map((s) => ({ ...s, radius: s.radius + extra })));
  const edge = (s: { x: number; y: number; angle: number; radius: number }, extra: number): void => {
    ctx.strokeStyle = "rgba(48,24,6,0.65)";
    ctx.lineWidth = 0.9;
    const r = s.radius + extra;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.sin(s.angle) * r, s.y - Math.cos(s.angle) * r);
    ctx.lineTo(s.x - Math.sin(s.angle) * r, s.y + Math.cos(s.angle) * r);
    ctx.stroke();
  };
  const ring = (s: readonly { x: number; y: number; angle: number; radius: number }[], extra: number): void => {
    band(s, extra);
    edge(s[0]!, extra);
    edge(s.at(-1)!, extra);
  };
  const length = Math.hypot(g.body.at(-1)!.x - g.body[0]!.x, g.body.at(-1)!.y - g.body[0]!.y);
  const at = (t: number): { x: number; y: number; angle: number; radius: number } =>
    ({ ...g.onBody(t, 0), angle: g.bodyAngle, radius: g.bodyRadius(t) });
  const d = (units: number): number => units / length;
  ring([at(d(-12)), at(d(4))], 3);
  ring([at(d(-15)), at(d(-11))], 5);
  // Vis de serrage du bocal.
  const screw = g.onBody(d(-6), -22);
  drawRod(ctx, g.onBody(d(-6), -14), screw, 2);
  drawBall(ctx, screw.x, screw.y, 4.4);
  ring([at(1 - d(9)), at(1)], 2.2);
  ring(g.bell.slice(0, 5), 2.2);
}

/** Gravure florale sur le pavillon. */
function drawEngraving(ctx: Ctx, g: SaxGeometry): void {
  const s = g.bell[112]!;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(g.bodyAngle);
  ctx.scale(0.78, 0.95);
  ctx.lineCap = "round";
  const scroll = (dir: number, flip: number): void => {
    ctx.save();
    ctx.scale(dir, flip);
    ctx.beginPath();
    ctx.moveTo(2, 1);
    ctx.bezierCurveTo(12, -12, 30, -13, 33, -3);
    ctx.bezierCurveTo(34, 5, 24, 7, 22, 1);
    ctx.bezierCurveTo(21, -4, 27, -5, 28, -1);
    ctx.moveTo(14, -7);
    ctx.bezierCurveTo(16, -17, 26, -21, 34, -17);
    ctx.bezierCurveTo(28, -15, 24, -13, 20, -9);
    ctx.moveTo(33, -5);
    ctx.bezierCurveTo(40, -9, 47, -8, 52, -3);
    ctx.bezierCurveTo(46, -3, 40, -1, 34, 1);
    ctx.stroke();
    ctx.restore();
  };
  for (const [color, width, shift] of [["rgba(255,240,196,0.5)", 0.9, 0.8], ["rgba(70,36,8,0.72)", 0.95, 0]] as const) {
    ctx.save();
    ctx.translate(0, shift);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const [dir, flip] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) scroll(dir, flip);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * TAU);
      ctx.beginPath();
      ctx.ellipse(5.2, 0, 4, 2, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

function bellMouth(g: SaxGeometry): { x: number; y: number; angle: number; hw: number; hh: number } {
  const s = g.bell.at(-1)!;
  return { x: s.x, y: s.y, angle: g.bodyAngle, hw: 21, hh: s.radius };
}

/** L'ouverture du pavillon, vue de trois quarts : bord roulé, intérieur sombre qui s'éclaire. */
function drawBellMouth(ctx: Ctx, g: SaxGeometry): void {
  const m = bellMouth(g);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  const rim = ctx.createLinearGradient(0, -m.hh, 0, m.hh);
  for (const [at, up] of [[0, 0.5], [0.05, 0.57], [0.2, 0.3], [0.45, 0.05], [0.7, -0.4], [0.88, -0.6], [0.96, 0.1], [1, 0.45]] as const)
    rim.addColorStop(at, brassColor(up));
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(0, 0, m.hw + 1.5, m.hh + 2, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,30,8,0.8)";
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0.5, 0, m.hw - 2.2, m.hh - 3, 0, 0, TAU);
  ctx.save();
  ctx.clip();
  // Intérieur : le haut est dans l'ombre, le bas reçoit la lampe.
  const inside = ctx.createLinearGradient(0, -m.hh, 0, m.hh);
  for (const [at, color] of [[0, "#3A2008"], [0.25, "#6E4314"], [0.55, "#A86F25"], [0.78, "#E3B254"], [0.88, "#FBE6A8"], [0.95, "#D39A3C"], [1, "#8A561B"]] as const)
    inside.addColorStop(at, color);
  ctx.fillStyle = inside;
  ctx.fillRect(-m.hw, -m.hh, m.hw * 2, m.hh * 2);
  ctx.translate(7, 0);
  ctx.scale(0.36, 1);
  const throat = ctx.createRadialGradient(0, -4, 6, 0, -4, m.hh * 0.86);
  throat.addColorStop(0, "rgba(14,6,3,1)");
  throat.addColorStop(0.45, "rgba(26,12,5,0.94)");
  throat.addColorStop(0.75, "rgba(50,26,8,0.5)");
  throat.addColorStop(1, "rgba(60,30,8,0)");
  ctx.fillStyle = throat;
  ctx.fillRect(-200, -200, 400, 400);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,240,196,0.7)";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, m.hw + 0.6, m.hh + 1, 0, Math.PI * 0.75, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

/** Grand tampon à cuvette : disque bombé, moulure et centre. */
function drawCup(ctx: Ctx, x: number, y: number, r: number, px: number): void {
  shadowed(ctx, px, 5, 1.5, 3.5, 0.75, () => {
    ctx.fillStyle = "#5C3812";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  });
  // Laiton tourné : les reflets rayonnent autour du centre.
  spun(ctx, x, y, r, 1);
  ctx.strokeStyle = "rgba(58,28,6,0.75)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, 0, TAU);
  ctx.stroke();
  spun(ctx, x, y, r * 0.78, 0.86);
  ctx.strokeStyle = "rgba(255,238,190,0.55)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, r - 0.6, Math.PI * 0.95, Math.PI * 1.75);
  ctx.stroke();
}

function spun(ctx: Ctx, x: number, y: number, r: number, shade: number): void {
  const g = ctx.createConicGradient(-Math.PI * 0.86, x, y);
  for (const [at, up] of [[0, 0.05], [0.1, 0.5], [0.14, 0.58], [0.2, 0.4], [0.32, -0.05], [0.45, -0.36], [0.55, -0.1], [0.63, 0.3], [0.67, 0.42], [0.74, 0.1], [0.88, -0.3], [1, 0.05]] as const)
    g.addColorStop(at, brassColor(up, shade));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Garde de tampon : un fil de laiton porté par trois pieds. */
function drawGuard(ctx: Ctx, x: number, y: number, r: number, px: number): void {
  const feet = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6].map((a) => ({
    x: x + Math.cos(a) * (r + 7), y: y + Math.sin(a) * (r + 7),
  }));
  for (const f of feet) shadowed(ctx, px, 2, 1, 2.5, 0.7, () => drawRod(ctx, { x, y }, f, 1.9));
  for (const f of feet) drawBall(ctx, f.x, f.y, 3.6);
  drawBall(ctx, x, y, 5.4);
}

/** Tringles, colonnettes, bras et tampons fixes. */
function drawMechanism(ctx: Ctx, g: SaxGeometry, px: number): void {
  const k = g.keys;
  const edge = (t: number, side: number, extra: number): Point => g.onBody(t, side * (g.bodyRadius(t) + extra));
  const rod = (a: Point, b: Point, r: number): void =>
    shadowed(ctx, px, 3, 1, 3, 0.7, () => drawRod(ctx, a, b, r));
  const post = (t: number, side: number, extra: number): void => {
    const p = edge(t, side, extra);
    drawRod(ctx, edge(t, side, -6), p, 1.8);
    drawBall(ctx, p.x, p.y, 3.4);
  };

  // Tampons du pavillon (si et si♭ graves) et de la culasse (do grave), sous leur garde.
  const bellCup = (i: number, r: number): Point => {
    const s = g.bell[i]!;
    drawCup(ctx, s.x, s.y + 3, r, px);
    return s;
  };
  const bow = g.bow[94]!;
  for (const [p, r] of [[bellCup(26, 27), 27], [bellCup(72, 27), 27], [{ x: bow.x - 5, y: bow.y }, 26]] as const) {
    if (p !== undefined && r === 26) drawCup(ctx, p.x, p.y, r, px);
    drawGuard(ctx, p.x, p.y + (r === 27 ? 3 : 0), r, px);
  }
  // Entretoise entre le corps et le pavillon.
  const s = g.bell[78]!;
  const t = along(g, s);
  const mid = { x: (s.x + edge(t, 1, 0).x) / 2, y: (s.y + s.radius + edge(t, 1, 0).y) / 2 };
  rod({ x: s.x, y: s.y + s.radius - 5 }, edge(t, 1, -6), 3.2);
  drawBall(ctx, mid.x, mid.y, 5.5);

  // Tringles le long du corps, une de chaque côté.
  rod(edge(0.02, 1, 1), edge(0.37, 1, 1), 2.4);
  rod(edge(0.52, 1, 1), edge(0.97, 1, 1), 2.6);
  rod(edge(0.05, -1, 1), edge(0.36, -1, 1), 2.4);
  rod(edge(0.38, -1, 1), edge(0.98, -1, 1), 2.6);

  // Bras vers les clés posées à côté du corps.
  const reach = (key: SaxKey, side: number, r = 2.8): void => {
    const p = k[key];
    const t = along(g, p);
    const foot = edge(t, side, 0);
    const angle = Math.atan2(p.y - foot.y, p.x - foot.x);
    // Le bras s'élargit vers la touche.
    shadowed(ctx, px, 3, 1, 3, 0.7, () =>
      drawTube(ctx, [{ ...foot, angle, radius: r }, { x: p.x, y: p.y, angle, radius: Math.min(r * 3.4, p.hw * 0.8) }]));
  };
  for (const key of ["paumeFa", "paumeMib", "paumeRe"] as const) reach(key, 1);
  for (const key of ["octave", "coteMi", "coteDo", "coteSib", "faDieseTrille", "faDieseAigu", "cleMib", "cleDo"] as const) reach(key, -1);
  for (const key of ["solDiese", "siGrave", "siBemolGrave"] as const) reach(key, 1, 3.2);

  for (const t of [0.02, 0.145, 0.27, 0.37, 0.52, 0.64, 0.745, 0.86, 0.97]) post(t, 1, 1);
  for (const t of [0.05, 0.13, 0.24, 0.36, 0.445, 0.535, 0.63, 0.72, 0.815, 0.905, 0.98]) post(t, -1, 1);

  // Tampons : sous les nacres principales, puis ceux que ferme le mécanisme.
  for (const [t, r] of [[0.1, 24.5], [0.24, 26], [0.335, 27], [0.59, 31], [0.685, 32], [0.78, 33], [0.418, 22], [0.498, 24], [0.884, 31]] as const) {
    const p = g.onBody(t, 0);
    drawCup(ctx, p.x, p.y, r, px);
  }
}

/** Position d'une clé le long du corps, de 0 à 1. */
function along(g: SaxGeometry, p: Point): number {
  const a = g.onBody(0, 0);
  const b = g.onBody(1, 0);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
}

// ---------------------------------------------------------------- parties mobiles

function keyPath(ctx: Ctx, k: KeyShape, grow = 0): void {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);
  ctx.roundRect(-k.hw - grow, -k.hh - grow, (k.hw + grow) * 2, (k.hh + grow) * 2, Math.max(0, k.corner + grow));
  ctx.restore();
}

/** Quand on souffle : la gorge du pavillon rougeoie et l'air s'en échappe. */
function drawBreath(ctx: Ctx, g: SaxGeometry, view: SaxView): void {
  const m = bellMouth(g);
  const beat = view.calm ? 0.5 : 0.5 + 0.5 * Math.sin(view.clock * 9);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  ctx.globalCompositeOperation = "screen";
  ctx.save();
  ctx.scale(m.hw / m.hh, 1);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, m.hh);
  glow.addColorStop(0, withAlpha(PALETTE.reflet, 0.75 + 0.15 * beat));
  glow.addColorStop(0.5, withAlpha(PALETTE.laiton, 0.5));
  glow.addColorStop(1, withAlpha(PALETTE.laiton, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, m.hh, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const phase = view.calm ? (i + 0.6) / 3 : (view.clock * 1.1 + i / 3) % 1;
    ctx.strokeStyle = withAlpha(PALETTE.reflet, 0.34 * Math.sin(phase * Math.PI));
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-4 - phase * 22, 0, m.hw * 0.9, m.hh * (0.62 + phase * 0.34), 0, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKey(ctx: Ctx, id: SaxKey, k: KeyShape, view: SaxView): void {
  const pressed = view.pressed.has(id);
  const expected = view.expected?.has(id) ?? false;
  const done = pressed && expected;
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);

  const shape = (grow: number, dx = 0, dy = 0): void => {
    ctx.beginPath();
    ctx.roundRect(-k.hw - grow + dx, -k.hh - grow + dy, (k.hw + grow) * 2, (k.hh + grow) * 2, Math.max(0, k.corner + grow));
  };

  // Ombre portée : longue au repos, presque nulle quand la clé touche le corps.
  ctx.fillStyle = "rgba(14,6,12,0.30)";
  if (pressed) {
    shape(0.5, 0, 1);
    ctx.fill();
  } else
    for (const [grow, d] of [[1.6, 4.6], [0.4, 3.4], [-0.6, 2.4]] as const) {
      shape(grow, d * 0.4, d);
      ctx.fill();
    }

  if (expected && !done) {
    // À enfoncer : un anneau lumineux détaché de la clé.
    const pulse = view.calm ? 0.6 : 0.5 + 0.5 * Math.sin(view.clock * 6);
    for (const [width, alpha] of [[11, 0.16 + 0.12 * pulse], [7, 0.3 + 0.15 * pulse]] as const) {
      shape(3.4);
      ctx.strokeStyle = withAlpha(PALETTE.reflet, alpha);
      ctx.lineWidth = width;
      ctx.stroke();
    }
    shape(3.6);
    ctx.strokeStyle = PALETTE.nuit;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#FFF3C4";
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
  if (done) {
    shape(3);
    ctx.strokeStyle = withAlpha(PALETTE.vertDeGris, 0.4);
    ctx.lineWidth = 9;
    ctx.stroke();
  }

  const sink = pressed ? 0.93 : 1;
  ctx.scale(sink, sink);
  if (k.kind === "nacre") drawPearl(ctx, k, pressed, done);
  else drawPlate(ctx, k, pressed, done, shape);

  if (pressed) {
    // Enfoncée : bord sombre à l'intérieur, en haut, et cerclage épais.
    shape(0.5);
    ctx.strokeStyle = done ? PALETTE.vertDeGris : "#FFE9A6";
    ctx.lineWidth = done ? 4.6 : 2.6;
    ctx.stroke();
  }
  ctx.restore();

  const label = view.labels.get(id);
  if (label) drawLabel(ctx, k, label, MAIN.includes(id));
}

function drawPearl(ctx: Ctx, k: KeyShape, pressed: boolean, done: boolean): void {
  const r = k.hw;
  const ring = ctx.createLinearGradient(0, -r, 0, r);
  for (const [at, up] of [[0, 0.56], [0.25, 0.3], [0.6, -0.1], [0.85, -0.42], [1, 0.1]] as const)
    ring.addColorStop(at, brassColor(up));
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  const inner = r * 0.86;
  const base = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, inner);
  const colors = done ? ["#F1FFF9", "#BFEFDF", "#7FD6BC"] : pressed ? ["#FFFBE8", "#FCE7A6", "#EDBE5C"] : ["#FFFFFF", PALETTE.nacre, "#CFC8CF"];
  base.addColorStop(0, colors[0]!);
  base.addColorStop(0.55, colors[1]!);
  base.addColorStop(1, colors[2]!);
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(0, 0, inner, 0, TAU);
  ctx.fill();
  if (pressed) return;
  // Irisation : trois voiles rose, vert et bleu.
  for (const [x, y, color] of [[-0.45, 0.4, "255,190,210"], [0.5, 0.25, "170,225,210"], [0.3, -0.5, "185,200,250"]] as const) {
    const veil = ctx.createRadialGradient(x * r, y * r, 0, x * r, y * r, r * 0.6);
    veil.addColorStop(0, `rgba(${color},0.5)`);
    veil.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = veil;
    ctx.beginPath();
    ctx.arc(0, 0, inner, 0, TAU);
    ctx.fill();
  }
}

function drawPlate(ctx: Ctx, k: KeyShape, pressed: boolean, done: boolean, shape: (grow: number) => void): void {
  const bevel = ctx.createLinearGradient(0, -k.hh, 0, k.hh);
  for (const [at, up] of [[0, 0.56], [0.3, 0.3], [0.75, -0.25], [1, -0.5]] as const) bevel.addColorStop(at, brassColor(up));
  ctx.fillStyle = bevel;
  shape(0);
  ctx.fill();
  const face = ctx.createLinearGradient(-k.hw * 0.3, -k.hh, k.hw * 0.3, k.hh);
  const colors = done ? ["#D9FFF1", "#A3E6D1", "#6CCDB0"] : pressed ? ["#FFF6D2", "#FCDD8C", "#F0BD55"] : ["#F3CB74", "#D9A441", "#B67E2E"];
  face.addColorStop(0, colors[0]!);
  face.addColorStop(0.5, colors[1]!);
  face.addColorStop(1, colors[2]!);
  ctx.fillStyle = face;
  shape(-2.2);
  ctx.fill();
}

function drawLabel(ctx: Ctx, k: KeyShape, label: string, large: boolean): void {
  const room = k.hw * 1.55;
  let size = large ? 24 : Math.min(21, k.hh * 1.3);
  ctx.font = `800 ${size}px ${FONTS.texte}, sans-serif`;
  const width = ctx.measureText(label).width;
  if (width > room) {
    size *= room / width;
    ctx.font = `800 ${size}px ${FONTS.texte}, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PALETTE.encre;
  // Centré sur la hauteur réelle du signe : « : » et « < » ne flottent pas.
  const m = ctx.measureText(label);
  ctx.fillText(label, k.x, k.y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
}

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

