/** Le décor vivant autour de la partition : la scène, le canard, le public, et tout ce qui saute aux yeux. */
import { publicFile } from "../files";
import { CROWD, DECORS, HERO, type HeroAct } from "./heros-data";
import { seeded } from "./layers";
import { drawLettering } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import { drawNoteHead } from "./staff";
import type { Box, NoteResult } from "./types";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const { encre: INK } = PALETTE;

const images = new Map<string, HTMLImageElement>();
/** Une image de `public`, prête ou en route. */
function picture(path: string): HTMLImageElement | undefined {
  if (!path) return undefined;
  let img = images.get(path);
  if (!img) {
    img = new Image();
    img.src = publicFile(path);
    images.set(path, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : undefined;
}
/** Prépare les images d'un morceau avant de le jouer. */
export async function loadScene(song: string): Promise<void> {
  const paths = [DECORS[song] ?? "", HERO.file, CROWD.file].filter(Boolean);
  await Promise.all(paths.map(async (path) => {
    picture(path);
    await images.get(path)!.decode().catch(() => undefined);
  }));
}

export interface SceneView {
  readonly song: string;
  /** Temps musical, en temps entiers et fractions. */
  readonly beat: number;
  /** Multiplicateur, de 1 à 4. */
  readonly level: number;
  readonly calm: boolean;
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

/** La scène, et sa lumière qui monte avec la série. */
export function drawBackdrop(ctx: Ctx, box: Box, view: SceneView): void {
  const { x, y, width, height } = box;
  const img = picture(DECORS[view.song] ?? "");
  if (img) {
    const zoom = Math.max(width / img.naturalWidth, height / img.naturalHeight) * (view.calm ? 1 : 1.015 + pulseOf(view.beat) * 0.006);
    const [w, h] = [img.naturalWidth * zoom, img.naturalHeight * zoom];
    ctx.drawImage(img, x + (width - w) / 2, y + (height - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#4A2BB8";
    ctx.fillRect(x, y, width, height);
  }
  if (SNOWY.has(view.song) && !view.calm) drawSnow(ctx, box, view.beat);
  if (view.level < 2) return;
  // Des rayons de fête tournent derrière le canard.
  const [cx, cy] = [x + width * 0.14, y + height * 0.72];
  const reach = Math.hypot(width, height);
  const turn = view.calm ? 0 : view.beat * 0.045;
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
  readonly act: HeroAct;
  readonly beat: number;
  /** Secondes depuis le début d'un geste bref (couac), pour le jouer une fois. */
  readonly since?: number;
  readonly blowing?: boolean;
  readonly calm: boolean;
}

/** Le canard, pieds posés en (x, y). Il se tasse et s'étire sur le temps. */
export function drawHero(ctx: Ctx, x: number, y: number, height: number, view: HeroView): void {
  const img = picture(HERO.file);
  if (!img) return;
  const act = HERO.acts[view.act];
  const scale = height / HERO.tall;
  const step = view.calm ? 0 : view.since === undefined ? Math.floor((view.beat / act.beats) * act.frames) : Math.min(act.frames - 1, Math.floor((view.since / 0.45) * act.frames));
  const frame = act.first + (((step % act.frames) + act.frames) % act.frames);
  const [sx, sy] = [(frame % HERO.columns) * HERO.width, Math.floor(frame / HERO.columns) * HERO.height];
  const bounce = view.calm ? 0 : pulseOf(view.beat);
  const puff = view.blowing && !view.calm ? 0.012 : 0;
  ctx.save();
  ctx.translate(x, y);
  if (view.act === "couac" && view.since !== undefined && !view.calm) ctx.rotate(Math.sin(view.since * 60) * 0.05 * Math.max(0, 1 - view.since * 2.4));
  ctx.scale(1 + bounce * 0.03 + puff, 1 - bounce * 0.035 + puff);
  ctx.drawImage(img, sx, sy, HERO.width, HERO.height, -HERO.footX * scale, -HERO.footY * scale, HERO.width * scale, HERO.height * scale);
  ctx.restore();
}

/** Où sort le son : le pavillon, pour un canard posé en (x, y). */
export const bellOf = (x: number, y: number, height: number): readonly [number, number] => [
  x + (HERO.bellX - HERO.footX) * (height / HERO.tall), y + (HERO.bellY - HERO.footY) * (height / HERO.tall),
];

/** Le public : une rangée de canetons qui rebondissent, chacun à sa façon. */
export function drawCrowd(ctx: Ctx, box: Box, view: SceneView): void {
  const img = picture(CROWD.file);
  if (!img) return;
  const height = box.height;
  const scale = height / CROWD.height;
  const width = CROWD.width * scale;
  const step = width * 0.86;
  const random = seeded(41);
  const count = Math.ceil(box.width / step) + 1;
  for (let i = 0; i < count; i++) {
    const kind = Math.floor(random() * CROWD.kinds);
    const lag = random() * 0.22;
    const tall = 0.84 + random() * 0.22;
    const x = box.x + i * step - width * 0.3 + random() * step * 0.2;
    // En feu, ils sautent sur tous les temps ; sinon ils se balancent un temps sur deux.
    const pace = view.level >= 3 ? 1 : 0.5;
    const swing = view.calm ? 0 : Math.abs(Math.sin((view.beat * pace + lag) * Math.PI));
    const jump = swing * height * [0, 0.07, 0.11, 0.2, 0.34][view.level]!;
    const frame = view.calm ? 0 : Math.floor(((view.beat + lag * 2) % 1) * CROWD.frames);
    ctx.drawImage(img, frame * CROWD.width, kind * CROWD.height, CROWD.width, CROWD.height,
      x, box.y + box.height - height * tall - jump + height * 0.12, width * tall, height * tall);
  }
}

const BURST = 0.5;
const FLY = 0.55;
const CONFETTI = ["#FF5A3D", "#1698F5", "#FFC727", "#22C46E", "#A143F0", "#FFFFFF"] as const;

/** Une note réussie éclate et s'envole vers le compteur. */
export function drawHits(ctx: Ctx, results: ReadonlyMap<number, NoteResult>, time: number, place: (note: number) => { x: number; y: number; color: string }, gap: number, goal: readonly [number, number], calm: boolean): void {
  if (calm) return;
  for (const [note, r] of results) {
    const age = time - r.at;
    if (r.outcome === "raté" || age < 0 || age > Math.max(BURST, FLY)) continue;
    const { x, y, color } = place(note);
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
        star(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d + gap * 2.4 * t * t, gap * (perfect ? 0.52 : 0.36) * (1 - t * 0.8), a + t * 4, i % 3 ? PALETTE.or : color);
      }
    }
    if (age < FLY) {
      const t = age / FLY;
      const k = t * t * (3 - 2 * t);
      const [gx, gy] = goal;
      const fx = x + (gx - x) * k;
      const fy = y + (gy - y) * k - Math.sin(k * Math.PI) * gap * 5;
      drawNoteHead(ctx, fx, fy, gap * (1.5 - 0.8 * k), color, 4);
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
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = r * 0.42;
  ctx.stroke();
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
    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.07;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) * 4;
  ctx.translate(x + size * 0.9, y - size * (0.7 + (calm ? 0 : t * 0.8)));
  ctx.rotate(-0.14);
  ctx.scale(pop, pop);
  ctx.strokeStyle = INK;
  ctx.fillStyle = "#E3B8FF";
  drawLettering(ctx, "Couac !", 0, 0, size, "center", size * 0.14);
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
