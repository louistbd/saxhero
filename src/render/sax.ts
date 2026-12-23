/**
 * Le grand sax alto, debout. L'instrument est une image faite d'après un modèle 3D ; chaque clé enfoncée
 * a la sienne. On n'y ajoute que ce qui dépend du jeu : ombre, clé attendue, juste ou fausse, lettres, souffle.
 */
import { soundingPitch } from "../core/fingerings";
import { SAX_KEYS, type Fingering, type SaxKey } from "../core/keys";
import { drawLettering, letteringWidth } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import { KEY_PIECES, SAX_IMAGE } from "./sax-data";
import { grown, keyAtPoint, PEARLS, saxGeometry, type KeyShape, type Point, type SaxGeometry } from "./sax-geometry";
import { loadSax, saxImages, type SaxImages } from "./sax-images";
import type { Box, SaxRenderer, SaxView } from "./types";
import { layer } from "./velvet";

type Ctx = CanvasRenderingContext2D;
type State = "attendue" | "juste" | "fausse" | "enfoncee";

/** De quel côté écrire la lettre des clés trop petites pour la porter : toujours vers le velours. */
const LEFT: readonly SaxKey[] = ["octave", "coteMi", "coteDo", "coteSib", "faDieseAigu", "faDieseTrille", "cleMib", "cleDo"];

export function createSaxRenderer(): SaxRenderer {
  loadSax().catch((e: unknown) => console.warn("Images du sax non chargées", e));
  let geometry: SaxGeometry | undefined;
  let boxId = "";
  let shadow: HTMLCanvasElement | undefined;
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
      shadow = undefined;
    }
    return geometry;
  }

  return {
    draw(ctx, box, view) {
      const g = measure(box);
      const { place } = g;
      const ratio = ctx.getTransform().a;
      // Au tout premier affichage, la colonne n'a pas encore de taille : jamais de calque vide.
      const [w, h] = [Math.max(1, Math.round(place.width * ratio)), Math.max(1, Math.round(place.height * ratio))];
      const images = saxImages(h);
      if (images) {
        if (shadow?.width !== w || shadow.height !== h) {
          shadow = castShadow(images.rest, w, h);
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
        ctx.drawImage(shadow, place.x, place.y, place.width, place.height);
        ctx.drawImage(instrument, place.x, place.y, place.width, place.height);
      }
      if (view.blowing) drawBreath(ctx, g, view.calm ? 0 : view.clock);
      const states = keyStates(view);
      for (const [key, state] of states) if (state !== "attendue") drawKeyState(ctx, g, key, state);
      // Les clés attendues par-dessus : c'est ce que le joueur cherche.
      for (const [key, state] of states) if (state === "attendue") drawKeyState(ctx, g, key, state);
      drawLetters(ctx, g, view, states);
    },
    keyAt: (x, y, box) => keyAtPoint(measure(box), x, y),
  };
}

/** Ombre portée, douce, vers le bas à droite : le sax est posé sur le velours. */
function castShadow(rest: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const [canvas, ctx] = layer(w, h);
  // L'image est dessinée hors du calque : seule son ombre y tombe.
  for (const [blur, dx, dy, alpha] of [[0.022, 0.012, 0.016, 0.5], [0.006, 0.004, 0.005, 0.55]] as const) {
    ctx.shadowColor = `rgba(3,6,34,${alpha})`;
    ctx.shadowBlur = blur * h;
    ctx.shadowOffsetX = 2 * w + dx * h;
    ctx.shadowOffsetY = dy * h;
    ctx.drawImage(rest, -2 * w, 0, w, h);
  }
  return canvas;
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

/** Même règle que le clavier dessiné : la bonne note par un autre doigté est juste, et l'index attend le bis sans faute. */
export function keyStates({ pressed, expected }: Pick<SaxView, "pressed" | "expected">): Map<SaxKey, State> {
  const right = expected !== undefined && soundingPitch(pressed) === soundingPitch(expected);
  const states = new Map<SaxKey, State>();
  for (const key of SAX_KEYS) {
    if (pressed.has(key)) states.set(key, !expected ? "enfoncee" : right || expected.has(key) ? "juste" : "fausse");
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

const COLOR: Record<State, string> = { attendue: "#FFF3C9", juste: PALETTE.vertDeGris, fausse: PALETTE.feutre, enfoncee: PALETTE.reflet };

function drawKeyState(ctx: Ctx, g: SaxGeometry, key: SaxKey, state: State): void {
  const unit = Math.max(0.8, g.place.height / 690);
  const color = COLOR[state];
  const shape = g.keys[key];
  ctx.save();
  if (state === "attendue") {
    // Un anneau lumineux, détaché de la touche ; un liseré de nuit l'écarte du laiton.
    trace(ctx, grown(shape.outline, 3 * unit));
    ctx.lineWidth = 5.4 * unit;
    ctx.strokeStyle = withAlpha(PALETTE.nuit, 0.8);
    ctx.stroke();
    ctx.shadowColor = PALETTE.reflet;
    ctx.shadowBlur = 9 * unit * ctx.getTransform().a;
    ctx.lineWidth = 2.8 * unit;
  } else {
    trace(ctx, shape.pressed);
    ctx.fillStyle = withAlpha(color, state === "enfoncee" ? 0.3 : 0.6);
    ctx.fill();
    // Le bord du haut fait de l'ombre : la touche est en creux.
    ctx.save();
    ctx.clip();
    ctx.shadowColor = withAlpha(PALETTE.nuit, 0.85);
    ctx.shadowBlur = 3.5 * unit * ctx.getTransform().a;
    ctx.shadowOffsetY = 2 * unit * ctx.getTransform().a;
    trace(ctx, grown(shape.pressed, 1.5 * unit));
    ctx.lineWidth = 3 * unit;
    ctx.stroke();
    ctx.restore();
    trace(ctx, grown(shape.pressed, 2.4 * unit));
    ctx.lineWidth = 3.4 * unit;
    ctx.strokeStyle = withAlpha(PALETTE.nuit, 0.8);
    ctx.stroke();
    trace(ctx, grown(shape.pressed, 1.2 * unit));
    ctx.lineWidth = (state === "enfoncee" ? 1.8 : 2.8) * unit;
    if (state === "fausse") ctx.setLineDash([3.6 * unit, 2.8 * unit]);
  }
  ctx.strokeStyle = color;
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
      const fit = Math.min(size, (shape.inner * 1.9 * size) / letteringWidth(ctx, text, size, 800));
      ctx.fillStyle = PALETTE.encre;
      drawLettering(ctx, text, at.x, at.y + fit * 0.33, fit, "center", 800);
    } else if (states.has(key) || key === "octave") {
      // Les deux petites clés côte à côte : la seconde lettre se pousse si la première est là.
      const pushed = key === "doDieseGrave" && states.has("siGrave") ? size * 1.3 : 0;
      drawSideLetter(ctx, g, key, shape, text, size * 1.12, pushed);
    }
  }
}

/** Clés dont la voisine gêne : leur lettre s'écrit au-delà. */
const BEYOND: Partial<Record<SaxKey, SaxKey>> = { doDieseGrave: "siGrave", faFourche: "paumeMib" };

function drawSideLetter(ctx: Ctx, g: SaxGeometry, key: SaxKey, shape: KeyShape, text: string, size: number, pushed: number): void {
  const left = LEFT.includes(key);
  const xs = [shape, g.keys[BEYOND[key] ?? key]].flatMap((s) => s.outline.map((p) => p.x));
  const gap = g.place.height * 0.013;
  // Un point ou une apostrophe serait illisible à la taille d'une lettre.
  const real = /^[^\p{L}\p{N}]$/u.test(text) ? size * 1.6 : size;
  ctx.save();
  ctx.shadowColor = PALETTE.nuit;
  ctx.shadowBlur = 5 * ctx.getTransform().a;
  ctx.fillStyle = PALETTE.nacre;
  drawLettering(ctx, text, left ? Math.min(...xs) - gap : Math.max(...xs) + gap + pushed, shape.centre.y + size * 0.33, real, left ? "right" : "left", 800);
  ctx.restore();
}

function middleOf(points: readonly Point[]): Point {
  const sum = points.reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** Le souffle sort du pavillon : une lueur chaude, qui respire sauf en mode calme (`clock` = 0). */
function drawBreath(ctx: Ctx, g: SaxGeometry, clock: number): void {
  const c = middleOf(g.bell);
  const radius = g.place.height * 0.12;
  const pulse = 0.8 + 0.2 * Math.sin(clock * 7);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const [r, alpha, inside] of [[radius, 0.8, true], [radius * 1.6, 0.3, false]] as const) {
    ctx.save();
    if (inside) { trace(ctx, g.bell); ctx.clip(); }
    const light = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
    light.addColorStop(0, withAlpha("#FFE7B0", alpha * pulse));
    light.addColorStop(0.5, withAlpha("#F2B24A", alpha * 0.45 * pulse));
    light.addColorStop(1, withAlpha("#F2B24A", 0));
    ctx.fillStyle = light;
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    ctx.restore();
  }
  ctx.restore();
}
