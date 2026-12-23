/** La portée défilante, gravée en nacre sur la doublure du couvercle. */
import { primaryFingering } from "../core/fingerings";
import { frenchName, midiToPitch, staffDegree, type Pitch } from "../core/pitch";
import { keyAlter, type Accidental, type Timeline } from "../core/notation";
import { brassColor, drawBall } from "./brass";
import { drawFingering } from "./diagram";
import { SMALL } from "./diagram-layout";
import { drawLettering, letteringWidth } from "./lettering";
import { FONTS, PALETTE, withAlpha } from "./palette";
import {
  degreeY, HEAD, layoutStaff, ledgerDegrees, staffMetrics,
  type Barline, type BeamGroup, type Glyph, type StaffLayout, type StaffMetrics, type Tie, type Triplet,
} from "./staff-layout";
import type { Box, StaffRenderer, StaffView } from "./types";
import { drawNap, layer, seeded } from "./velvet";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const G_CLEF = "\uE050";
const HEADS: Record<number, string> = { 1: "\uE0A2", 2: "\uE0A3" };
const BLACK_HEAD = "\uE0A4";
const RESTS: Record<number, string> = { 1: "\uE4E3", 2: "\uE4E4", 4: "\uE4E5", 8: "\uE4E6", 16: "\uE4E7", 32: "\uE4E8" };
const FLAGS_UP = ["", "\uE240", "\uE242", "\uE244"];
const FLAGS_DOWN = ["", "\uE241", "\uE243", "\uE245"];
const ACCIDENTALS: Record<Accidental, readonly [glyph: string, width: number]> = {
  flat: ["\uE260", 0.9], natural: ["\uE261", 0.67], sharp: ["\uE262", 1],
};
const DOT = "\uE1E7";
const THREE = "\uE883";
const digit = (n: number): string => String.fromCharCode(0xe080 + n);

/** Degrés de l'armure en clé de sol. */
const SHARP_DEGREES = [38, 35, 39, 36, 33, 37, 34];
const FLAT_DEGREES = [34, 37, 33, 36, 32, 35, 31];

type NoteState = "à venir" | "réussie" | "ratée";
const STATE_COLOR: Record<NoteState, string> = {
  "à venir": PALETTE.nacre, "réussie": PALETTE.vertDeGris, "ratée": PALETTE.feutre,
};
const SPARKS = { parfait: 12, bien: 7, juste: 3 } as const;
const HALO_SECONDS = 0.45;
const COUAC_SECONDS = 0.35;

interface Frame {
  readonly ctx: Ctx;
  readonly box: Box;
  readonly view: StaffView;
  readonly m: StaffMetrics;
  readonly layout: StaffLayout;
  readonly playX: number;
  /** Abscisse à l'écran d'une position du morceau. */
  readonly toX: (x: number) => number;
  readonly right: number;
}

export function createStaffRenderer(): StaffRenderer {
  let engraved: { timeline: Timeline; pps: number; gap: number; layout: StaffLayout; spelling: Map<number, Pitch> } | undefined;
  let lining: { id: string; canvas: HTMLCanvasElement; fixed: HTMLCanvasElement } | undefined;
  let markerY: number | undefined;

  return {
    draw(ctx, box, view) {
      if (box.width < 1 || box.height < 1) return;
      const m = staffMetrics(box, view.showNames, view.showFingerings);
      if (!engraved || engraved.timeline !== view.timeline || engraved.pps !== view.pixelsPerSecond || engraved.gap !== m.gap) {
        engraved = {
          timeline: view.timeline, pps: view.pixelsPerSecond, gap: m.gap,
          layout: layoutStaff(view.timeline, view.pixelsPerSecond, m.gap),
          spelling: new Map(view.timeline.score.notes.map((n) => [n.midi, n.pitch])),
        };
      }
      const { song } = view.timeline.score;
      const fixedWidth = m.gap * (1 + 3.1 + Math.abs(song.fifths) + (song.fifths ? 0.6 : 0) + 2.4);
      const playX = Math.round(Math.max(box.x + box.width * 0.24, box.x + fixedWidth + m.gap * 5));

      const t = ctx.getTransform();
      const ratio = Math.min(3, Math.hypot(t.a, t.b) || 1);
      const id = `${box.width}×${box.height}×${ratio}×${fixedWidth}`;
      if (lining?.id !== id) lining = { id, ...renderLining(box, ratio, fixedWidth, m.gap) };

      const frame: Frame = {
        ctx, box, view, m, layout: engraved.layout, playX, right: box.x + box.width,
        toX: (x) => playX + x - view.time * view.pixelsPerSecond,
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.clip();
      ctx.drawImage(lining.canvas, box.x, box.y, box.width, box.height);
      drawStaffLines(frame, box.x, frame.right);
      drawPlayBar(frame);
      drawRibbons(frame);
      drawBarlines(frame);
      drawNotes(frame);
      drawLabels(frame);
      if (view.loop) {
        drawLoop(frame, view.loop);
        drawPlayBar(frame); // reste visible quand elle est hors du passage
      }
      // Clé et armure fixes : la doublure repasse par-dessus ce qui a défilé.
      ctx.drawImage(lining.fixed, box.x, box.y, box.width, box.height);
      drawStaffLines(frame, box.x, box.x + fixedWidth + m.gap);
      drawSignature(frame);
      if (!view.calm) drawCelebrations(frame);
      markerY = drawMarker(frame, engraved.spelling, markerY);
      ctx.restore();
    },
  };
}

function renderLining(box: Box, ratio: number, fixedWidth: number, gap: number): { canvas: HTMLCanvasElement; fixed: HTMLCanvasElement } {
  const [canvas, ctx] = layer(box.width * ratio, box.height * ratio);
  const { width: w, height: h } = canvas;
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#0A1138");
  base.addColorStop(0.45, "#101A54");
  base.addColorStop(1, PALETTE.nuit);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.3;
  drawNap(ctx, w, h, ratio);
  ctx.globalAlpha = 1;

  const [fixed, f] = layer(w, h);
  f.drawImage(canvas, 0, 0);
  f.globalCompositeOperation = "destination-in";
  const fade = f.createLinearGradient(fixedWidth * ratio, 0, (fixedWidth + gap * 2.5) * ratio, 0);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  f.fillStyle = fade;
  f.fillRect(0, 0, w, h);
  return { canvas, fixed };
}

const music = (gap: number): string => `${gap * 4}px ${FONTS.musique}`;

function glyphAt({ ctx, m }: Frame, glyph: string, x: number, y: number, scale = 1): void {
  ctx.font = music(m.gap * scale);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(glyph, x, y);
}

function drawStaffLines({ ctx, m }: Frame, from: number, to: number): void {
  ctx.fillStyle = withAlpha(PALETTE.laiton, 0.8);
  const thick = Math.max(1, m.gap * 0.085);
  for (let i = 0; i < 5; i++) ctx.fillRect(from, m.bottom - i * m.gap - thick / 2, to - from, thick);
}

function drawSignature(f: Frame): void {
  const { ctx, box, m, view } = f;
  const { fifths, beats, beatUnit } = view.timeline.score.song;
  ctx.fillStyle = PALETTE.reflet;
  let x = box.x + m.gap;
  glyphAt(f, G_CLEF, x, m.bottom - m.gap);
  x += m.gap * 3.1;
  const [glyph] = ACCIDENTALS[fifths > 0 ? "sharp" : "flat"];
  const degrees = fifths > 0 ? SHARP_DEGREES : FLAT_DEGREES;
  for (let i = 0; i < Math.abs(fifths); i++) {
    glyphAt(f, glyph, x, m.bottom + degreeY(degrees[i]!, m.gap));
    x += m.gap;
  }
  if (fifths) x += m.gap * 0.6;
  for (const [n, line] of [[beats, 3], [beatUnit, 1]] as const) {
    const digits = [...String(n)].map((d) => digit(Number(d)));
    glyphAt(f, digits.join(""), x + (digits.length === 1 ? 0 : -m.gap * 0.6), m.bottom - line * m.gap);
  }
}

/** La barre de jeu : une tringle de laiton. */
function drawPlayBar({ ctx, box, m, playX }: Frame): void {
  const top = box.y + 9;
  const end = m.bottom + m.gap * 2.3;
  const glow = ctx.createLinearGradient(playX - 34, 0, playX + 34, 0);
  glow.addColorStop(0, withAlpha(PALETTE.laiton, 0));
  glow.addColorStop(0.5, withAlpha(PALETTE.laiton, 0.2));
  glow.addColorStop(1, withAlpha(PALETTE.laiton, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(playX - 34, box.y, 68, box.height);
  const rod = ctx.createLinearGradient(playX - 2.2, 0, playX + 2.2, 0);
  for (const [at, up] of [[0, 0.1], [0.35, 0.56], [0.7, 0.05], [1, -0.4]] as const) rod.addColorStop(at, brassColor(up));
  ctx.fillStyle = rod;
  ctx.fillRect(playX - 2.2, top, 4.4, end - top);
  drawBall(ctx, playX, top, 4.6);
  drawBall(ctx, playX, end, 4.6);
}

const stateOf = (view: StaffView, note: number | undefined): NoteState => {
  const outcome = note === undefined ? undefined : view.results.get(note)?.outcome;
  return outcome === undefined ? "à venir" : outcome === "raté" ? "ratée" : "réussie";
};

/** Durée à tenir : pleine quand la note est réussie, vide et pointillée quand elle est ratée. */
function drawRibbons({ ctx, box, view, m, playX, toX, right }: Frame): void {
  const h = m.gap * 0.62;
  for (const n of view.timeline.notes) {
    const x = toX(n.start * view.pixelsPerSecond);
    const end = toX(n.end * view.pixelsPerSecond) - m.gap * 0.5;
    if (end < box.x || x > right || end <= x) continue;
    const y = m.bottom + degreeY(staffDegree(view.timeline.score.notes[n.index]!.pitch), m.gap);
    const state = stateOf(view, n.index);
    const color = STATE_COLOR[state];
    ctx.beginPath();
    ctx.roundRect(x, y - h / 2, end - x, h, h / 2);
    if (state === "ratée") {
      ctx.strokeStyle = withAlpha(color, 0.7);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    ctx.fillStyle = withAlpha(color, state === "réussie" ? 0.34 : 0.17);
    ctx.fill();
    if (state === "réussie" && x < playX) {
      // Part déjà tenue.
      ctx.beginPath();
      ctx.roundRect(x, y - h / 2, Math.min(end, playX) - x, h, h / 2);
      ctx.fillStyle = withAlpha(color, 0.6);
      ctx.fill();
    }
  }
}

function drawBarlines(f: Frame): void {
  const { ctx, box, view, m, layout, right } = f;
  const top = m.bottom - 4 * m.gap;
  for (const b of layout.barlines) {
    const x = f.toX(b.x);
    if (x < box.x - 20 || x > right + 20) continue;
    if (view.loop && isLoopEdge(b, view)) continue; // remplacée par une barre de reprise
    ctx.fillStyle = withAlpha(PALETTE.laiton, 0.85);
    if (b.final) {
      ctx.fillRect(x - m.gap * 0.45, top, m.gap * 0.14, 4 * m.gap);
      ctx.fillRect(x, top, m.gap * 0.5, 4 * m.gap);
    } else ctx.fillRect(x, top, Math.max(1, m.gap * 0.12), 4 * m.gap);
  }
}

function isLoopEdge(b: Barline, view: StaffView): boolean {
  const { score } = view.timeline;
  const tick = score.measures[b.measure]?.tick ?? score.ticks;
  const at = view.timeline.seconds(tick);
  return Math.abs(at - view.loop!.from) < 0.01 || Math.abs(at - view.loop!.to) < 0.01;
}

function drawNotes(f: Frame): void {
  const { ctx, box, layout, right } = f;
  const seen = (from: number, to: number): boolean => f.toX(to) > box.x - 60 && f.toX(from) < right + 60;
  ctx.lineCap = "butt";
  for (const t of layout.ties) if (seen(t.from.x, t.to.x)) drawTie(f, t);
  for (const g of layout.glyphs) if (seen(g.x, g.x)) drawGlyph(f, g);
  for (const g of layout.groups) if (seen(g.glyphs[0]!.x, g.glyphs.at(-1)!.x)) drawBeams(f, g);
  for (const t of layout.triplets) if (seen(t.x1, t.x2)) drawTriplet(f, t);
}

function drawGlyph(f: Frame, g: Glyph): void {
  const { ctx, m, view } = f;
  const { gap } = m;
  const x = f.toX(g.x);
  const y = m.bottom + g.y;
  const { symbol } = g;
  if (symbol.kind === "rest") {
    ctx.fillStyle = withAlpha(PALETTE.nacre, 0.75);
    const width = symbol.value <= 2 ? 1.13 : 1;
    glyphAt(f, RESTS[symbol.value]!, x - (width * gap) / 2, symbol.value === 1 ? y - gap : y);
    if (symbol.dotted) glyphAt(f, DOT, x + gap * 0.8, y - gap / 2);
    return;
  }
  const state = stateOf(view, symbol.note);
  const color = STATE_COLOR[state];
  const half = symbol.value === 1 ? 0.844 : HEAD;

  ctx.fillStyle = withAlpha(PALETTE.laiton, 0.9);
  for (const d of ledgerDegrees(g.degree))
    ctx.fillRect(x - gap * (half + 0.4), m.bottom + degreeY(d, gap) - gap * 0.07, gap * (half + 0.4) * 2, gap * 0.14);

  ctx.fillStyle = color;
  if (g.stem) {
    const w = Math.max(1.2, gap * 0.12);
    const top = Math.min(g.stem.y1, g.stem.y2);
    ctx.fillRect(f.toX(g.stem.x1) - w / 2, m.bottom + top, w, Math.abs(g.stem.y2 - g.stem.y1));
    if (g.flags) glyphAt(f, (g.up ? FLAGS_UP : FLAGS_DOWN)[g.flags]!, f.toX(g.stem.x1) - w / 2, m.bottom + g.stem.y2);
  }
  glyphAt(f, HEADS[symbol.value] ?? BLACK_HEAD, x - half * gap, y);
  if (g.accidental) {
    const [glyph, width] = ACCIDENTALS[g.accidental];
    glyphAt(f, glyph, x - (half + width + 0.25) * gap, y);
  }
  if (symbol.dotted) glyphAt(f, DOT, x + (half + 0.35) * gap, g.degree % 2 === 0 ? y - gap / 2 : y);

  // La forme change aussi, pas seulement la couleur.
  if (state === "réussie") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, gap * 0.12);
    ctx.beginPath();
    ctx.ellipse(x, y, gap * (half + 0.36), gap * 0.86, 0, 0, TAU);
    ctx.stroke();
  } else if (state === "ratée") {
    ctx.lineCap = "round";
    const s = gap * 0.82;
    for (const [width, stroke] of [[gap * 0.5, PALETTE.nuit], [gap * 0.22, color]] as const) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - s, y - s);
      ctx.lineTo(x + s, y + s);
      ctx.moveTo(x + s, y - s);
      ctx.lineTo(x - s, y + s);
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  }
}

function drawBeams({ ctx, m, view, toX }: Frame, group: BeamGroup): void {
  const states = new Set(group.glyphs.map((g) => stateOf(view, g.symbol.note)));
  ctx.fillStyle = states.size === 1 ? STATE_COLOR[[...states][0]!] : PALETTE.nacre;
  const thick = m.gap * 0.5 * (group.up ? 1 : -1);
  const overlap = m.gap * 0.06;
  for (const b of group.beams) {
    ctx.beginPath();
    ctx.moveTo(toX(b.x1) - overlap, m.bottom + b.y1);
    ctx.lineTo(toX(b.x2) + overlap, m.bottom + b.y2);
    ctx.lineTo(toX(b.x2) + overlap, m.bottom + b.y2 + thick);
    ctx.lineTo(toX(b.x1) - overlap, m.bottom + b.y1 + thick);
    ctx.fill();
  }
}

function drawTie(f: Frame, { from, to, above }: Tie): void {
  const { ctx, m, view } = f;
  const { gap } = m;
  const sign = above ? -1 : 1;
  const x1 = f.toX(from.x) + gap * 0.35;
  const x2 = f.toX(to.x) - gap * 0.35;
  const y = m.bottom + from.y + sign * gap * 0.75;
  const bend = sign * Math.min(gap * 1.5, gap * 0.5 + (x2 - x1) * 0.06);
  const c1 = x1 + (x2 - x1) * 0.25;
  const c2 = x2 - (x2 - x1) * 0.25;
  ctx.fillStyle = STATE_COLOR[stateOf(view, from.symbol.note)];
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.bezierCurveTo(c1, y + bend, c2, y + bend, x2, y);
  ctx.bezierCurveTo(c2, y + bend + sign * gap * 0.26, c1, y + bend + sign * gap * 0.26, x1, y);
  ctx.fill();
}

function drawTriplet(f: Frame, t: Triplet): void {
  const { ctx, m } = f;
  const { gap } = m;
  const x1 = f.toX(t.x1);
  const x2 = f.toX(t.x2);
  const y = m.bottom + t.y;
  const mid = (x1 + x2) / 2;
  ctx.fillStyle = PALETTE.nacre;
  glyphAt(f, THREE, mid - gap * 0.55, y + gap * 0.6);
  if (!t.bracket) return;
  const hook = (t.above ? 1 : -1) * gap * 0.6;
  ctx.strokeStyle = PALETTE.nacre;
  ctx.lineWidth = Math.max(1, gap * 0.12);
  ctx.beginPath();
  ctx.moveTo(x1, y + hook);
  ctx.lineTo(x1, y);
  ctx.lineTo(mid - gap, y);
  ctx.moveTo(mid + gap, y);
  ctx.lineTo(x2, y);
  ctx.lineTo(x2, y + hook);
  ctx.stroke();
}

/** Nom et schéma de doigté, alignés sous chaque note. */
function drawLabels({ ctx, box, view, m, layout, toX, right }: Frame): void {
  if (!view.showNames && !view.showFingerings) return;
  for (const n of view.timeline.notes) {
    const x = toX(n.start * view.pixelsPerSecond);
    if (x < box.x - 40 || x > right + 40) continue;
    const slot = layout.slots[n.index]!;
    const state = stateOf(view, n.index);
    const isNext = n.index === view.next && state === "à venir";
    ctx.globalAlpha = isNext || state !== "à venir" ? 1 : 0.8;
    const color = isNext ? PALETTE.reflet : STATE_COLOR[state];
    if (view.showNames) {
      const name = frenchName(view.timeline.score.notes[n.index]!.pitch);
      const size = Math.min(m.nameSize, (slot - 5) / letteringWidth(ctx, name, 1));
      if (size > 4) {
        ctx.fillStyle = color;
        drawLettering(ctx, name, x, m.nameY, size);
      }
    }
    if (view.showFingerings && n.index < (view.fingeringsHiddenFrom ?? Infinity)) {
      const width = Math.min((m.diagramHeight * SMALL.width) / SMALL.height, slot - 6);
      if (width > 4)
        drawFingering(ctx, { x: x - width / 2, y: m.diagramY, width, height: m.diagramHeight }, primaryFingering(n.midi), color);
    }
  }
  ctx.globalAlpha = 1;
}

/** Passage en boucle : barres de reprise, et le reste du morceau dans l'ombre. */
function drawLoop({ ctx, box, view, m, layout, toX, right }: Frame, loop: { from: number; to: number }): void {
  const { gap } = m;
  const edge = (at: number): number => {
    const near = layout.barlines.find((b) => {
      const { score } = view.timeline;
      return Math.abs(view.timeline.seconds(score.measures[b.measure]?.tick ?? score.ticks) - at) < 0.01;
    });
    return toX(near?.x ?? at * view.pixelsPerSecond - gap);
  };
  const from = edge(loop.from) - gap * 0.9; // place des deux points avant la première note
  const to = edge(loop.to);
  ctx.fillStyle = withAlpha(PALETTE.nuit, 0.68);
  if (from > box.x) ctx.fillRect(box.x, box.y, Math.min(from, right) - box.x, box.height);
  if (to < right) ctx.fillRect(Math.max(to, box.x), box.y, right - Math.max(to, box.x), box.height);
  ctx.fillStyle = PALETTE.reflet;
  const top = m.bottom - 4 * gap;
  for (const [x, dir] of [[from, 1], [to, -1]] as const) {
    if (x < box.x - 20 || x > right + 20) continue;
    ctx.fillRect(dir > 0 ? x - gap * 0.5 : x, top, gap * 0.5, 4 * gap);
    ctx.fillRect(x + dir * gap * 0.35 - gap * 0.07, top, gap * 0.14, 4 * gap);
    for (const line of [1.5, 2.5]) {
      ctx.beginPath();
      ctx.arc(x + dir * gap * 0.8, m.bottom - line * gap, gap * 0.2, 0, TAU);
      ctx.fill();
    }
  }
}

/** Halo et étincelles de laiton quand une note est réussie. */
function drawCelebrations({ ctx, view, m, playX }: Frame): void {
  for (const [index, r] of view.results) {
    const age = view.time - r.at;
    if (r.outcome === "raté" || age < 0 || age > HALO_SECONDS) continue;
    const note = view.timeline.score.notes[index];
    if (!note) continue;
    const y = m.bottom + degreeY(staffDegree(note.pitch), m.gap);
    const t = age / HALO_SECONDS;
    const ease = 1 - (1 - t) ** 3;
    ctx.strokeStyle = withAlpha(PALETTE.vertDeGris, 0.8 * (1 - t));
    ctx.lineWidth = 3 * (1 - t) + 0.5;
    ctx.beginPath();
    ctx.arc(playX, y, m.gap * (1 + 1.7 * ease), 0, TAU);
    ctx.stroke();
    const random = seeded(index * 97 + 13);
    ctx.lineCap = "round";
    for (let i = 0; i < SPARKS[r.outcome]; i++) {
      const angle = ((i + random() * 0.8) / SPARKS[r.outcome]) * TAU;
      const reach = m.gap * (1.8 + random() * 2.6);
      const d = reach * ease;
      const tail = m.gap * 0.7 * (1 - t);
      const sx = playX + Math.cos(angle) * d;
      const sy = y + Math.sin(angle) * d + 26 * t * t;
      ctx.strokeStyle = withAlpha(i % 3 ? PALETTE.reflet : "#FFFFFF", 1 - t * t);
      ctx.lineWidth = 2 * (1 - t) + 0.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - Math.cos(angle) * tail, sy - Math.sin(angle) * tail);
      ctx.stroke();
    }
  }
  ctx.lineCap = "butt";
}

/** L'orthographe du morceau d'abord, pour que l'anneau tombe sur la note écrite ; sinon celle de l'armure. */
function spell(midi: number, spelling: ReadonlyMap<number, Pitch>, fifths: number): Pitch {
  const known = spelling.get(midi);
  if (known) return known;
  const usual = midiToPitch(midi);
  if (fifths < 0 && usual.alter === 1) {
    const above = midiToPitch(midi + 1);
    if (above.alter === 0 && keyAlter(fifths, above.step) === -1) return { ...above, alter: -1 };
  }
  return usual;
}

/** Anneau « la note que je joue », avec son nom. Renvoie sa hauteur pour glisser à l'image suivante. */
function drawMarker(f: Frame, spelling: ReadonlyMap<number, Pitch>, previous: number | undefined): number {
  const { ctx, view, m, playX } = f;
  const { gap } = m;
  const { midi, blowing } = view.player;
  const pitch = spell(midi, spelling, view.timeline.score.song.fifths);
  const degree = staffDegree(pitch);
  const target = degreeY(degree, gap);
  // La moitié du chemin à chaque image : arrivé en 4 images, sans lire d'horloge.
  const rel = previous === undefined || view.calm || Math.abs(target - previous) < 0.5 ? target : previous + (target - previous) * 0.55;

  const couac = view.couacs.reduce((age, at) => {
    const a = view.time - at;
    return a >= 0 && a < age ? a : age;
  }, Infinity);
  const upset = couac < COUAC_SECONDS;
  const fading = upset ? 1 - couac / COUAC_SECONDS : 0;
  const x = playX + (upset && !view.calm ? Math.sin(couac * 75) * 4 * fading : 0);
  const y = m.bottom + rel;
  const color = upset ? PALETTE.feutre : PALETTE.reflet;
  const r = gap * 1.02;

  ctx.fillStyle = withAlpha(PALETTE.reflet, 0.8);
  if (rel === target)
    for (const d of ledgerDegrees(degree)) ctx.fillRect(x - gap * 1.5, m.bottom + degreeY(d, gap) - 0.8, gap * 3, 1.6);

  if (blowing) {
    const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.1);
    glow.addColorStop(0, withAlpha(color, 0.55));
    glow.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = withAlpha(color, 0.82);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = PALETTE.nuit;
  ctx.lineWidth = gap * 0.42;
  ctx.stroke();
  if (upset) ctx.strokeStyle = color;
  else {
    const ring = ctx.createLinearGradient(x, y - r, x, y + r);
    for (const [at, up] of [[0, 0.56], [0.35, 0.35], [0.7, 0.1], [1, 0.46]] as const) ring.addColorStop(at, brassColor(up));
    ctx.strokeStyle = ring;
  }
  ctx.lineWidth = gap * 0.26;
  ctx.stroke();

  if (upset) {
    // Un couac : trois éclats de travers, visibles aussi sans couleur ni mouvement.
    ctx.strokeStyle = withAlpha(color, 0.4 + 0.6 * fading);
    ctx.lineWidth = gap * 0.18;
    ctx.beginPath();
    for (const a of [-0.9, -0.35, 0.2]) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.moveTo(x + c * r * 1.4, y + s * r * 1.4);
      ctx.lineTo(x + c * r * 1.75 - s * 3, y + s * r * 1.75 + c * 3);
      ctx.lineTo(x + c * r * 2.2, y + s * r * 2.2);
    }
    ctx.stroke();
  }

  // Son nom, sur une plaquette à gauche.
  const name = frenchName(pitch);
  const size = Math.max(16, gap * 1.25);
  const width = letteringWidth(ctx, name, size, 800) + size * 0.8;
  const height = size * 1.3;
  const left = x - r - gap * 0.6 - width;
  ctx.beginPath();
  ctx.roundRect(left, y - height / 2, width, height, height * 0.3);
  ctx.fillStyle = blowing ? color : PALETTE.nuit;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = blowing ? PALETTE.nuit : color;
  drawLettering(ctx, name, left + width / 2, y + size * 0.31, size, "center", 800);
  return rel;
}
