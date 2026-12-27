/**
 * Le grand sax alto, debout. L'instrument est une image faite d'après un modèle 3D ; chaque clé enfoncée
 * a la sienne. On n'y ajoute que ce qui dépend du jeu : clé attendue, clé enfoncée, souffle, et les lettres si on en donne.
 */
import { soundingPitch } from "../core/fingerings";
import { SAX_KEYS, type Fingering, type SaxKey } from "../core/keys";
import { drawLettering, letteringWidth } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import { KEY_PIECES, SAX_IMAGE, SAX_SHADOW } from "./sax-data";
import { grown, keyAtPoint, PEARLS, saxGeometry, type KeyShape, type Point, type SaxGeometry } from "./sax-geometry";
import { loadSax, saxImages, type SaxImages } from "./sax-images";
import type { Box, SaxRenderer, SaxView } from "./types";
import { layer } from "./layers";

type Ctx = CanvasRenderingContext2D;
type State = "attendue" | "enfoncee";

/** De quel côté écrire la lettre des clés trop petites pour la porter : toujours vers le velours. */
const LEFT: readonly SaxKey[] = ["octave", "coteMi", "coteDo", "coteSib", "faDieseAigu", "faDieseTrille", "cleMib", "cleDo"];

export function createSaxRenderer(): SaxRenderer {
  loadSax().catch((e: unknown) => console.warn("Images du sax non chargées", e));
  let geometry: SaxGeometry | undefined;
  let boxId = "";
  const [, shadow] = layer(1, 1);
  // Deux calques réutilisés : l'image à sa taille d'origine, puis à celle de l'écran.
  const [work, workCtx] = layer(1, 1);
  const [instrument, instrumentCtx] = layer(1, 1);
  /** Clés enfoncées dans l'image assemblée. */
  let drawn: string | undefined;

  function measure(box: Box): SaxGeometry {
    const id = [box.x, box.y, box.width, box.height].join();
    if (!geometry || id !== boxId) {
      geometry = saxGeometry(box);
      boxId = id;
    }
    return geometry;
  }

  return {
    get ready() { return saxImages(1) !== undefined; },
    draw(ctx, box, view) {
      const g = measure(box);
      const { place } = g;
      const ratio = ctx.getTransform().a;
      // Au tout premier affichage, la colonne n'a pas encore de taille : jamais de calque vide.
      const [w, h] = [Math.max(1, Math.round(place.width * ratio)), Math.max(1, Math.round(place.height * ratio))];
      const images = saxImages(h);
      if (images) {
        const [sw, sh] = [Math.round(w * SAX_SHADOW.width), Math.round(h * SAX_SHADOW.height)];
        if (shadow.canvas.width !== sw || shadow.canvas.height !== sh) {
          shadow.canvas.width = sw;
          shadow.canvas.height = sh;
          shadow.imageSmoothingQuality = "high";
          shadow.drawImage(images.shadow, 0, 0, sw, sh);
          drawn = undefined;
        }
        const id = SAX_KEYS.filter((k) => view.pressed.has(k)).join();
        if (id !== drawn) {
          drawn = id;
          assemble(workCtx, images, view.pressed);
          instrument.width = w;
          instrument.height = h;
          instrumentCtx.imageSmoothingQuality = "high";
          instrumentCtx.drawImage(work, 0, 0, w, h);
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(shadow.canvas, place.x, place.y, place.width * SAX_SHADOW.width, place.height * SAX_SHADOW.height);
        ctx.restore();
        ctx.drawImage(instrument, place.x, place.y, place.width, place.height);
      }
      if (view.blowing) drawBreath(ctx, g, view.calm ? 0 : view.clock);
      const states = keyStates(view);
      for (const [key, state] of states) (state === "attendue" ? drawLit : drawSunk)(ctx, g, g.keys[key]);
      drawLetters(ctx, g, view, states);
    },
    keyAt: (x, y, box) => keyAtPoint(measure(box), x, y),
  };
}

/** L'instrument avec ses clés enfoncées : on perce l'image au repos et on y pose la clé descendue. */
function assemble(ctx: Ctx, { rest, keys, reduced: k }: SaxImages, pressed: Fingering): void {
  ctx.canvas.width = SAX_IMAGE.width / k;
  ctx.canvas.height = SAX_IMAGE.height / k;
  ctx.drawImage(rest, 0, 0);
  for (const key of SAX_KEYS)
    if (pressed.has(key))
      for (const piece of KEY_PIECES[key]) {
        const [sx, sy, w, h, x, y] = piece.map((v) => v / k) as [number, number, number, number, number, number];
        ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(keys, sx + w + 4 / k, sy, w, h, x, y, w, h);
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(keys, sx, sy, w, h, x, y, w, h);
      }
}

/** Ce que montre chaque clé. La bonne note par un autre doigté est bonne : plus rien n'est attendu. */
export function keyStates({ pressed, expected }: Pick<SaxView, "pressed" | "expected">): Map<SaxKey, State> {
  const right = expected !== undefined && soundingPitch(pressed) === soundingPitch(expected);
  const states = new Map<SaxKey, State>();
  for (const key of SAX_KEYS) {
    if (pressed.has(key)) states.set(key, "enfoncee");
    else if (expected?.has(key) && !right) states.set(key, "attendue");
  }
  return states;
}

function trace(ctx: Ctx, points: readonly Point[]): void {
  // Coins adoucis : la courbe passe par le milieu des côtés.
  const mid = (i: number): Point => {
    const a = points[i % points.length]!;
    const b = points[(i + 1) % points.length]!;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  ctx.beginPath();
  ctx.moveTo(mid(0).x, mid(0).y);
  for (let i = 1; i <= points.length; i++) {
    const p = points[i % points.length]!;
    ctx.quadraticCurveTo(p.x, p.y, mid(i).x, mid(i).y);
  }
  ctx.closePath();
}

/** Clé attendue : elle s'éclaire, blanche et nette, avec un halo discret. */
function drawLit(ctx: Ctx, g: SaxGeometry, { outline }: KeyShape): void {
  const unit = Math.max(0.8, g.place.height / 690);
  ctx.save();
  trace(ctx, grown(outline, 0.8 * unit));
  ctx.fillStyle = "#FFFDF5";
  ctx.shadowColor = "rgba(255,248,226,0.85)";
  ctx.shadowBlur = 9 * unit * ctx.getTransform().a;
  ctx.fill();
  ctx.restore();
}

const SUNK = "#1C1408";

/** Clé enfoncée : l'image la montre descendue, une ombre au bord du haut la met en creux. */
function drawSunk(ctx: Ctx, g: SaxGeometry, { pressed }: KeyShape): void {
  const unit = Math.max(0.8, g.place.height / 690);
  const ratio = ctx.getTransform().a;
  ctx.save();
  trace(ctx, pressed);
  ctx.fillStyle = withAlpha(SUNK, 0.28);
  ctx.fill();
  ctx.clip();
  ctx.shadowColor = withAlpha(SUNK, 0.95);
  ctx.shadowBlur = 5 * unit * ratio;
  ctx.shadowOffsetX = 1.4 * unit * ratio;
  ctx.shadowOffsetY = 2.6 * unit * ratio;
  trace(ctx, grown(pressed, 1.5 * unit));
  ctx.lineWidth = 3 * unit;
  ctx.stroke();
  ctx.restore();
}

function drawLetters(ctx: Ctx, g: SaxGeometry, view: SaxView, states: ReadonlyMap<SaxKey, State>): void {
  const size = Math.max(12, g.place.height * 0.0205);
  for (const key of SAX_KEYS) {
    const text = view.labels.get(key);
    if (!text) continue;
    const shape = g.keys[key];
    if (PEARLS.includes(key)) {
      const at = states.has(key) && states.get(key) !== "attendue" ? middleOf(shape.pressed) : shape.centre;
      const fit = Math.min(size, (shape.inner * 1.9 * size) / letteringWidth(ctx, text, size));
      ctx.fillStyle = states.get(key) === "enfoncee" ? PALETTE.nacre : PALETTE.encre;
      drawLettering(ctx, text, at.x, at.y + fit * 0.33, fit, "center");
    } else if (states.has(key) || key === "octave") {
      // Les deux petites clés côte à côte : la seconde lettre se pousse si la première est là.
      const pushed = key === "doDieseGrave" && states.has("siGrave") ? size * 1.3 : 0;
      drawSideLetter(ctx, g, key, shape, text, size * 1.12, pushed, view.ink ?? PALETTE.nacre);
    }
  }
}

/** Clés dont la voisine gêne : leur lettre s'écrit au-delà. */
const BEYOND: Partial<Record<SaxKey, SaxKey>> = { doDieseGrave: "siGrave", faFourche: "paumeMib" };

function drawSideLetter(ctx: Ctx, g: SaxGeometry, key: SaxKey, shape: KeyShape, text: string, size: number, pushed: number, ink: string): void {
  const left = LEFT.includes(key);
  const xs = [shape, g.keys[BEYOND[key] ?? key]].flatMap((s) => s.outline.map((p) => p.x));
  const gap = g.place.height * 0.013;
  // Un point ou une apostrophe serait illisible à la taille d'une lettre.
  const real = /^[^\p{L}\p{N}]$/u.test(text) ? size * 1.6 : size;
  ctx.save();
  ctx.fillStyle = ink;
  ctx.strokeStyle = PALETTE.encre;
  drawLettering(ctx, text, left ? Math.min(...xs) - gap : Math.max(...xs) + gap + pushed, shape.centre.y + size * 0.33, real, left ? "right" : "left", size * 0.14);
  ctx.restore();
}

function middleOf(points: readonly Point[]): Point {
  const sum = points.reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** Le souffle : le fond du pavillon se réchauffe, sans vaciller en mode calme (`clock` = 0). */
function drawBreath(ctx: Ctx, g: SaxGeometry, clock: number): void {
  const c = middleOf(g.bell);
  const radius = g.place.height * 0.12;
  const strength = 0.5 + 0.08 * Math.sin(clock * 6);
  ctx.save();
  trace(ctx, g.bell);
  ctx.clip();
  ctx.globalCompositeOperation = "screen";
  const light = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, radius);
  light.addColorStop(0, withAlpha("#FFE7B0", strength));
  light.addColorStop(1, withAlpha("#F2B24A", 0));
  ctx.fillStyle = light;
  ctx.fillRect(c.x - radius, c.y - radius, radius * 2, radius * 2);
  ctx.restore();
}
