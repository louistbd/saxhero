/** Le décor vivant autour de la partition : la scène, le canard, le public, et tout ce qui saute aux yeux. */
import type { InstrumentId } from "../core/instruments";
import { HATS, HERO, TRUMPETER, type HeroAct } from "./heros-data";
import { seeded } from "./layers";
import { decorOf, deepOf, inkOf } from "./inks";
import { drawLettering, letteringWidth } from "./lettering";
import { mix, PALETTE, withAlpha } from "./palette";
import { pictures, posesOf } from "./pictures";
import { drawNoteHead } from "./staff";
import type { Box, NoteResult } from "./types";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const { encre: INK } = PALETTE;

/** Le canard et son instrument. Les deux planches ont les mêmes cases et les mêmes poses, donc les mêmes chapeaux. */
const PLAYERS: Readonly<Record<InstrumentId, { readonly file: string; readonly right: number; readonly bellX: number; readonly bellY: number }>> = { sax: HERO, trompette: TRUMPETER };

/** Le décor est-il prêt à être montré ? */
export const decorReady = (song: string): boolean => pictures.settled(decorOf(song) ?? "");
/** Prépare les images d'un morceau, le canard et le chapeau porté avant de jouer. Au calme, les petites planches suffisent. */
export async function loadScene({ instrument, calm }: { readonly instrument: InstrumentId; readonly calm: boolean }, song: string, hat = ""): Promise<void> {
  const sheets = [PLAYERS[instrument].file, HATS[hat]?.file ?? ""];
  await Promise.all([decorOf(song) ?? "", ...sheets.map(posesOf), ...(calm ? [] : sheets)].map((path) => pictures.load(path)));
}

export interface SceneView {
  readonly song: string;
  /** Temps musical, en temps entiers et fractions. */
  readonly beat: number;
  /** Multiplicateur, de 1 à 4. */
  readonly level: number;
  readonly calm: boolean;
  /** Le décor vu dans un miroir. */
  readonly mirror?: boolean;
}

/** De 1, juste sur le temps, à 0. */
export const pulseOf = (beat: number): number => {
  const phase = beat - Math.floor(beat);
  return (1 - phase) ** 3;
};

/** Morceaux où il neige. */
const SNOWY: ReadonlySet<string> = new Set(["jingle"]);
/** La neige tombe devant le décor, derrière la partition et le canard. Les gros flocons vont plus vite. */
function drawSnow(ctx: Ctx, box: Box, beat: number): void {
  const random = seeded(1224);
  ctx.fillStyle = withAlpha("#FFFFFF", 0.85);
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const size = 0.0016 + random() ** 2 * 0.0068;
    const lane = random();
    const fall = (((random() + beat * size * 5) % 1) + 1) % 1;
    const r = size * box.height;
    const x = box.x + lane * box.width + Math.sin(beat * 0.5 + i) * r * 4;
    const y = box.y + fall * (box.height + r * 2) - r;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
}

/** Le décor le soir : dans l'ombre et l'encre du morceau, pour que le canard et la partition soient seuls en pleine lumière. */
let evening: { readonly img: ImageBitmap; readonly ink: string; readonly canvas: HTMLCanvasElement } | undefined;
function atNight(img: ImageBitmap, ink: string): HTMLCanvasElement {
  if (evening?.img === img && evening.ink === ink) return evening.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  const paint = (mode: GlobalCompositeOperation, alpha: number, color: string | CanvasGradient): void => {
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, img.width, img.height);
  };
  ctx.drawImage(img, 0, 0);
  paint("color", 0.72, ink);
  paint("multiply", 1, mix(ink, INK, 0.5));
  const dusk = ctx.createLinearGradient(0, 0, 0, img.height);
  dusk.addColorStop(0, withAlpha(INK, 0.72));
  dusk.addColorStop(0.45, withAlpha(INK, 0.16));
  dusk.addColorStop(1, withAlpha(INK, 0.3));
  paint("source-over", 1, dusk);
  evening = { img, ink, canvas };
  return canvas;
}

const BEAM = { width: 512, height: 512, soft: 36 } as const;
let beam: { readonly ink: string; readonly canvas: HTMLCanvasElement } | undefined;
/** Le faisceau, peint une fois pour toutes : une pile de cônes de plus en plus étroits, pour un bord doux. */
function beamOf(ink: string): HTMLCanvasElement {
  if (beam?.ink === ink) return beam.canvas;
  const canvas = document.createElement("canvas");
  const { width, height, soft } = BEAM;
  Object.assign(canvas, { width, height });
  const ctx = canvas.getContext("2d")!;
  const from = width * 0.76;
  ctx.fillStyle = withAlpha(ink, 0.02);
  for (let i = 0; i < soft; i++) {
    const k = 1 - (0.62 * i) / soft;
    ctx.beginPath();
    ctx.moveTo(from - width * 0.07 * k, 0);
    ctx.lineTo(from + width * 0.07 * k, 0);
    ctx.lineTo(width * (0.5 + 0.48 * k), height);
    ctx.lineTo(width * (0.5 - 0.48 * k), height);
    ctx.fill();
  }
  const fade = ctx.createLinearGradient(0, 0, 0, height);
  fade.addColorStop(0, withAlpha(INK, 1));
  fade.addColorStop(1, withAlpha(INK, 0.22));
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  beam = { ink, canvas };
  return canvas;
}

/** Le projecteur : son faisceau, qui tombe sur le canard, et son rond de lumière au sol. En jeu, `low` : le rond seulement, la partition cache le reste. */
export function drawSpotlight(ctx: Ctx, song: string, x: number, floor: number, size: number, low = false): void {
  const ink = inkOf(song);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  if (!low) ctx.drawImage(beamOf(ink), x - size * 0.8, 0, size * 1.6, floor);
  ctx.translate(x, floor);
  ctx.scale(1, 0.17);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.8);
  pool.addColorStop(0, withAlpha(ink, 0.8));
  pool.addColorStop(0.7, withAlpha(ink, 0.4));
  pool.addColorStop(1, withAlpha(ink, 0));
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.8, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** La scène, et sa lumière qui monte avec la série. */
export function drawBackdrop(ctx: Ctx, box: Box, view: SceneView): void {
  const { x, y, width, height } = box;
  const img = pictures.get(decorOf(view.song) ?? "");
  if (img) {
    const zoom = Math.max(width / img.width, height / img.height) * (view.calm ? 1 : 1.015 + pulseOf(view.beat) * 0.006);
    const [w, h] = [img.width * zoom, img.height * zoom];
    ctx.save();
    if (view.mirror) { ctx.translate(2 * x + width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(atNight(img, inkOf(view.song)), x + (width - w) / 2, y + (height - h) / 2, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = deepOf(inkOf(view.song));
    ctx.fillRect(x, y, width, height);
  }
  if (SNOWY.has(view.song) && !view.calm) drawSnow(ctx, box, view.beat);
  if (view.level < 2 || view.calm) return;
  // Des rayons de fête tournent derrière le canard.
  const [cx, cy] = [x + width * 0.14, y + height * 0.72];
  const reach = Math.hypot(width, height);
  const turn = view.beat * 0.045;
  ctx.fillStyle = withAlpha(view.level === 4 ? PALETTE.or : PALETTE.nacre, [0, 0, 0.09, 0.15, 0.3][view.level]!);
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = turn + (i / 14) * TAU;
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, reach, a, a + TAU / 28);
  }
  ctx.fill();
}

export interface HeroView {
  readonly instrument: InstrumentId;
  readonly act: HeroAct;
  readonly beat: number;
  /** Secondes depuis le début d'un geste bref (couac), pour le jouer une fois. */
  readonly since?: number;
  readonly blowing?: boolean;
  readonly calm: boolean;
  readonly hat?: HatView;
}

export interface HatView {
  readonly id: string;
  /** Le morceau a été réussi au rang S : le chapeau scintille. */
  readonly shiny: boolean;
  /** Chapeau qu'on vient de quitter, et secondes depuis le changement (négatif : pas encore). */
  readonly change?: { readonly from: string; readonly since: number };
}
/** Le nouveau chapeau tombe du ciel et touche la tête à cet instant, en secondes. */
export const HAT_LANDING = 0.42;

/** Une case des planches, la même pour le canard et son chapeau. `still` : dans les petites, celles du jeu calme. */
interface Cell { readonly still: boolean; readonly column: number; readonly row: number }
const sheetOf = (file: string, { still }: Pick<Cell, "still">): ImageBitmap | undefined => pictures.get(still ? posesOf(file) : file);

const hatBoxes = new Map<string, Box>();
/** Où est vraiment le chapeau dans sa case : mesuré une fois, sur une copie quatre fois plus petite. */
function hatBox(id: string, img: ImageBitmap, { still, column, row }: Cell): Box {
  const key = `${id}|${still}|${column}|${row}`;
  const known = hatBoxes.get(key);
  if (known) return known;
  const { width, height } = HATS[id]!;
  const k = 4;
  const [w, h] = [Math.floor(width / k), Math.floor(height / k)];
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, column * width, row * height, width, height, 0, 0, width / k, height / k);
  const { data } = ctx.getImageData(0, 0, w, h);
  let [left, top, right, bottom] = [w, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! < 40) continue;
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
  const box = right > left ? { x: left * k, y: top * k, width: (right - left) * k, height: (bottom - top) * k } : { x: 0, y: 0, width, height };
  hatBoxes.set(key, box);
  return box;
}

/** Le chapeau, dans le repère du canard : pieds en (0, 0). */
function drawHat(ctx: Ctx, id: string, cell: Cell, scale: number, height: number, shine: number | undefined): void {
  const sheet = HATS[id];
  const img = sheet && sheetOf(sheet.file, cell);
  if (!img) return;
  const [w, h] = [sheet.width, sheet.height];
  const [x, y] = [(sheet.x - HERO.footX) * scale, (sheet.y - HERO.footY) * scale];
  ctx.drawImage(img, cell.column * w, cell.row * h, w, h, x, y, w * scale, h * scale);
  if (shine === undefined) return;
  const box = hatBox(id, img, cell);
  const [left, top] = [x + box.x * scale, y + box.y * scale];
  for (let i = 0; i < 6; i++) {
    // Chaque étoile s'allume à son tour, sur deux temps.
    const t = (((shine / 2 + i / 6) % 1) + 1) % 1;
    const size = Math.sin(t * Math.PI) ** 2 * height * [0.05, 0.03, 0.042][i % 3]!;
    star(ctx, left + box.width * scale * [0.02, 0.5, 0.96, 0.2, 0.78, 1.02][i]!, top + box.height * scale * [0.5, -0.04, 0.3, 0.08, 0.66, 0.8][i]!, size, t, i % 2 ? PALETTE.or : "#FFF3B8");
  }
}

const ICON = { width: 280, height: 210 } as const;
/** Dessine un chapeau seul dans son canevas, en entier. À gagner, on n'en voit que l'ombre. */
export async function paintHat(canvas: HTMLCanvasElement, id: string, owned: boolean): Promise<void> {
  const sheet = HATS[id];
  if (!sheet) return;
  const img = await pictures.load(posesOf(sheet.file));
  const ctx = canvas.getContext("2d");
  if (!img || !ctx) return;
  const box = hatBox(id, img, { still: true, column: 0, row: 0 });
  canvas.width = ICON.width;
  canvas.height = ICON.height;
  const zoom = Math.min(ICON.width / box.width, ICON.height / box.height) * 0.96;
  const [w, h] = [box.width * zoom, box.height * zoom];
  ctx.drawImage(img, box.x, box.y, box.width, box.height, (ICON.width - w) / 2, (ICON.height - h) / 2, w, h);
  if (owned) return;
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "source-over";
}
/** L'image de ce chapeau est-elle prête à être portée ? */
export const hatReady = (id: string): boolean => pictures.settled(posesOf(HATS[id]?.file ?? ""));

const ACTS = Object.keys(HERO.acts) as readonly HeroAct[];
/** La case à montrer. Au calme, ou tant que les grandes planches arrivent, le canard et son chapeau gardent la pose. */
function cellOf(view: HeroView): Cell {
  const sheets = [PLAYERS[view.instrument].file, (view.hat && HATS[view.hat.id]?.file) ?? ""];
  if (view.calm || !sheets.map((file) => pictures.settled(file)).every(Boolean)) return { still: true, column: ACTS.indexOf(view.act), row: 0 };
  const act = HERO.acts[view.act];
  const step = view.since === undefined ? Math.floor((view.beat / act.beats) * act.frames) : Math.min(act.frames - 1, Math.floor((view.since / 0.45) * act.frames));
  const frame = act.first + (((step % act.frames) + act.frames) % act.frames);
  return { still: false, column: frame % HERO.columns, row: Math.floor(frame / HERO.columns) };
}

/** Le canard, pieds posés en (x, y). Il se tasse et s'étire sur le temps. */
export function drawHero(ctx: Ctx, x: number, y: number, height: number, view: HeroView): void {
  const cell = cellOf(view);
  const img = sheetOf(PLAYERS[view.instrument].file, cell);
  // On attend le chapeau pour ne jamais montrer le canard tête nue.
  if (!img || (view.hat && !hatReady(view.hat.id))) return;
  const scale = height / HERO.tall;
  const bounce = view.calm ? 0 : pulseOf(view.beat);
  const puff = view.blowing && !view.calm ? 0.012 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (view.act === "couac" && view.since !== undefined && !view.calm) ctx.rotate(Math.sin(view.since * 60) * 0.05 * Math.max(0, 1 - view.since * 2.4));
  ctx.scale(1 + bounce * 0.03 + puff, 1 - bounce * 0.035 + puff);
  ctx.drawImage(img, cell.column * HERO.width, cell.row * HERO.height, HERO.width, HERO.height, -HERO.footX * scale, -HERO.footY * scale, HERO.width * scale, HERO.height * scale);
  if (view.hat) {
    const { id, shiny, change } = view.hat;
    const since = change ? change.since : Infinity;
    if (since < 0) drawHat(ctx, change!.from, cell, scale, height, undefined);
    else {
      // L'ancien s'envole en tournant, le nouveau tombe et rebondit un peu.
      if (since < 0.8) {
        ctx.save();
        ctx.translate(-since * height * 1.1, (since * since * 3.4 - since * 2.1) * height);
        ctx.translate(0, -height * 0.85);
        ctx.rotate(-since * 7);
        ctx.translate(0, height * 0.85);
        drawHat(ctx, change!.from, cell, scale, height, undefined);
        ctx.restore();
      }
      const fall = Math.min(1, since / HAT_LANDING);
      const hop = since > HAT_LANDING && since < HAT_LANDING + 0.26 ? Math.sin(((since - HAT_LANDING) / 0.26) * Math.PI) * 0.045 : 0;
      ctx.translate(0, -height * ((1 - fall * fall) * 1.3 + hop));
      drawHat(ctx, id, cell, scale, height, shiny ? (view.calm ? 0.5 : view.beat) : undefined);
    }
  }
  ctx.restore();
}

/** Où sort le son : le pavillon, pour un canard posé en (x, y). */
export const bellOf = (instrument: InstrumentId, x: number, y: number, height: number): readonly [number, number] => [
  x + (PLAYERS[instrument].bellX - HERO.footX) * (height / HERO.tall), y + (PLAYERS[instrument].bellY - HERO.footY) * (height / HERO.tall),
];
/** Le bord droit du canard quand il joue. */
export const rightOf = (instrument: InstrumentId, x: number, height: number): number => x + (PLAYERS[instrument].right - HERO.footX) * (height / HERO.tall);

const BURST = 0.5;
const FLY = 0.55;
const CONFETTI = [PALETTE.grave, PALETTE.aigu, PALETTE.or, PALETTE.juste, PALETTE.canard, PALETTE.nacre] as const;

/** Une note réussie éclate et s'envole vers le compteur. */
export function drawHits(ctx: Ctx, results: ReadonlyMap<number, NoteResult>, time: number, place: (note: number) => { x: number; y: number }, gap: number, goal: readonly [number, number], calm: boolean): void {
  if (calm) return;
  for (const [note, r] of results) {
    const age = time - r.at;
    if (r.outcome === "raté" || age < 0 || age > Math.max(BURST, FLY)) continue;
    const { x, y } = place(note);
    const perfect = r.outcome === "parfait";
    if (age < BURST) {
      const t = age / BURST;
      const ease = 1 - (1 - t) ** 3;
      ctx.strokeStyle = withAlpha(perfect ? PALETTE.or : PALETTE.nacre, 1 - t);
      ctx.lineWidth = gap * 0.55 * (1 - t);
      ctx.beginPath();
      ctx.arc(x, y, gap * (1 + 2.4 * ease), 0, TAU);
      ctx.stroke();
      const random = seeded(note * 97 + 13);
      const count = perfect ? 11 : 6;
      for (let i = 0; i < count; i++) {
        const a = ((i + random() * 0.8) / count) * TAU;
        const d = gap * (2.2 + random() * 3) * ease;
        star(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d + gap * 2.4 * t * t, gap * (perfect ? 0.52 : 0.36) * (1 - t * 0.8), a + t * 4, PALETTE.or);
      }
    }
    if (age < FLY) {
      const t = age / FLY;
      const k = t * t * (3 - 2 * t);
      const [gx, gy] = goal;
      const fx = x + (gx - x) * k;
      const fy = y + (gy - y) * k - Math.sin(k * Math.PI) * gap * 5;
      drawNoteHead(ctx, fx, fy, gap * (1.5 - 0.8 * k), PALETTE.or, 4);
    }
  }
}

function star(ctx: Ctx, x: number, y: number, r: number, turn: number, color: string): void {
  if (r < 0.6) return;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (i / 10) * TAU;
    const d = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fillStyle = color;
  ctx.fill();
}

const QUACK = 0.7;
/** Une fausse note : « Couac ! » sort du pavillon, avec des plumes. */
export function drawQuack(ctx: Ctx, [x, y]: readonly [number, number], age: number, size: number, seed: number, calm: boolean): void {
  if (age < 0 || age > QUACK) return;
  const t = age / QUACK;
  const pop = calm ? 1 : Math.min(1, t * 7) * (1 + 0.25 * Math.exp(-t * 14) * Math.sin(t * 40));
  const random = seeded(seed * 31 + 7);
  if (!calm) for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.15 + random() * 0.7);
    const d = size * (1.4 + random() * 2.6) * (1 - (1 - t) ** 3);
    ctx.save();
    ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + size * 2.4 * t * t);
    ctx.rotate(random() * TAU + t * 5);
    ctx.globalAlpha = 1 - t ** 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.34, size * 0.13, 0, 0, TAU);
    ctx.fillStyle = PALETTE.nacre;
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) * 4;
  ctx.translate(x + size * 0.9, y - size * (0.7 + (calm ? 0 : t * 0.8)));
  ctx.rotate(-0.14);
  ctx.scale(pop, pop);
  // Une étiquette penchée, comme les boutons : on la lit même devant la partition.
  const [half, up, down] = [letteringWidth(ctx, "Couac !", size) / 2 + size * 0.3, size * 0.98, size * 0.34];
  ctx.fillStyle = PALETTE.canard;
  ctx.beginPath();
  ctx.moveTo(-half + size * 0.1, -up);
  ctx.lineTo(half + size * 0.1, -up);
  ctx.lineTo(half - size * 0.1, down);
  ctx.lineTo(-half - size * 0.1, down);
  ctx.fill();
  ctx.fillStyle = PALETTE.nacre;
  drawLettering(ctx, "Couac !", 0, 0, size);
  ctx.restore();
}

/** Des confettis : pluie sans fin de `beat`, plus ou moins serrée. */
export function drawConfetti(ctx: Ctx, box: Box, beat: number, amount: number): void {
  const random = seeded(977);
  for (let i = 0; i < amount; i++) {
    const lane = random() * box.width;
    const speed = 0.11 + random() * 0.12;
    const fall = (random() + beat * speed) % 1;
    const size = 7 + random() * 9;
    ctx.save();
    ctx.translate(box.x + lane + Math.sin(beat * 1.6 + i) * 22, box.y + fall * (box.height + 60) - 30);
    ctx.rotate(beat * (1 + random() * 2) + i);
    ctx.scale(1, Math.cos(beat * 3 + i * 1.7));
    ctx.fillStyle = CONFETTI[i % CONFETTI.length]!;
    ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);
    ctx.restore();
  }
}
