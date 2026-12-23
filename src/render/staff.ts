/** La partition géante : une bande de papier où les notes arrivent vers la ligne de jeu. */
import { primaryFingering } from "../core/fingerings";
import type { SaxKey } from "../core/keys";
import { frenchName, midiToPitch, staffDegree, type Pitch } from "../core/pitch";
import { keyAlter, type Accidental, type Timeline } from "../core/notation";
import { layer } from "./layers";
import { drawLettering, letteringWidth } from "./lettering";
import { FONTS, mix, PALETTE, withAlpha } from "./palette";
import {
  degreeY, extraKey, layoutStaff, ledgerDegrees, staffMetrics, staffReach,
  type BeamGroup, type Glyph, type StaffLayout, type StaffMetrics, type Tie, type Triplet,
} from "./staff-layout";
import type { Box, StaffRenderer, StaffView } from "./types";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const { encre: INK, papier: PAPER } = PALETTE;

const G_CLEF = "\uE050";
const RESTS: Record<number, string> = { 1: "\uE4E3", 2: "\uE4E4", 4: "\uE4E5", 8: "\uE4E6", 16: "\uE4E7", 32: "\uE4E8" };
const FLAGS_UP = ["", "\uE240", "\uE242", "\uE244"];
const FLAGS_DOWN = ["", "\uE241", "\uE243", "\uE245"];
const ACCIDENTALS: Record<Accidental, readonly [glyph: string, width: number]> = {
  flat: ["\uE260", 0.9], natural: ["\uE261", 0.67], sharp: ["\uE262", 1],
};
const THREE = "\uE883";
const digit = (n: number): string => String.fromCharCode(0xe080 + n);

/** Degrés de l'armure en clé de sol. */
const SHARP_DEGREES = [38, 35, 39, 36, 33, 37, 34];
const FLAT_DEGREES = [34, 37, 33, 36, 32, 35, 31];

/** Vitesse de défilement, en interlignes par seconde : assez lente pour lire, assez large pour les notes serrées. */
const SLOWEST = 15;
const FASTEST = 27;
/** Écart voulu entre deux notes voisines, en interlignes. */
const MIN_GAP = 2.3;
/** Traîne de ce qui vient d'être joué, en secondes. */
const TRAIL = 0.9;

type NoteState = "à venir" | "réussie" | "ratée";
type Trace = { readonly t: number; readonly y: number; readonly right: boolean };

interface Engraved {
  readonly timeline: Timeline;
  readonly gap: number;
  readonly pps: number;
  readonly layout: StaffLayout;
  readonly spelling: Map<number, Pitch>;
  readonly columns: Map<string, HTMLCanvasElement>;
}
interface Frame {
  readonly ctx: Ctx;
  readonly box: Box;
  readonly view: StaffView;
  readonly m: StaffMetrics;
  readonly e: Engraved;
  readonly playX: number;
  /** Abscisse à l'écran d'une position du morceau. */
  readonly toX: (x: number) => number;
  readonly right: number;
}

/** La couleur dit s'il faut la barre d'octave. */
export const noteColor = (midi: number): string => (primaryFingering(midi).has("octave") ? PALETTE.aigu : PALETTE.grave);

export function createStaffRenderer(): StaffRenderer {
  let e: Engraved | undefined;
  let markerY: number | undefined;
  let trail: Trace[] = [];

  return {
    draw(ctx, box, view) {
      const { timeline } = view;
      const m = staffMetrics(box, staffReach(timeline), view.showNames, view.showFingerings);
      if (!e || e.timeline !== timeline || e.gap !== m.gap) {
        const { notes, speed } = timeline;
        const tight = notes.reduce((g, n, i) => (i ? Math.min(g, (n.start - notes[i - 1]!.start) * speed) : g), 1);
        const pps = Math.min(FASTEST, Math.max(SLOWEST, MIN_GAP / tight)) * speed * m.gap;
        e = {
          timeline, gap: m.gap, pps, layout: layoutStaff(timeline, pps, m.gap),
          spelling: new Map(timeline.score.notes.map((n) => [n.midi, n.pitch])), columns: new Map(),
        };
        trail = [];
      }
      const engraved = e;
      const { song } = timeline.score;
      const fixedWidth = m.gap * (1.2 + 3.1 + Math.abs(song.fifths) + (song.fifths ? 0.6 : 0) + 2.4);
      const playX = Math.round(Math.max(box.x + box.width * 0.27, box.x + fixedWidth + m.gap * 3.4));
      const f: Frame = { ctx, box, view, m, e, playX, right: box.x + box.width, toX: (x) => playX + x - view.time * engraved.pps };

      ctx.save();
      drawPaper(f);
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.clip();
      drawPlayLine(f);
      drawStaffLines(f, box.x, f.right);
      drawBarlines(f);
      drawTails(f);
      drawNotes(f);
      drawLabels(f);
      if (view.loop) drawLoop(f, view.loop);
      // Ce qui est passé s'efface sous la clé et l'armure, qui ne bougent pas.
      const fade = ctx.createLinearGradient(box.x + fixedWidth, 0, playX - m.gap * 1.2, 0);
      fade.addColorStop(0, PAPER);
      fade.addColorStop(1, withAlpha(PAPER, 0));
      ctx.fillStyle = fade;
      ctx.fillRect(box.x, box.y, playX - m.gap * 1.2 - box.x, box.height);
      drawStaffLines(f, box.x, box.x + fixedWidth + m.gap);
      drawSignature(f);
      markerY = drawMarker(f, engraved.spelling, markerY, trail);
      ctx.restore();
      return {
        playX, gap: m.gap,
        noteY: (index) => m.bottom + degreeY(staffDegree(timeline.score.notes[index]!.pitch), m.gap),
      };
    },
  };
}

/** Le papier, son ombre et ses deux gros traits. En feu, la bordure passe à l'or. */
function drawPaper({ ctx, box, view, m }: Frame): void {
  const edge = m.gap * 0.34;
  ctx.fillStyle = withAlpha(INK, 0.35);
  ctx.fillRect(box.x, box.y + box.height, box.width, m.gap * 0.85);
  ctx.fillStyle = PAPER;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  if (view.level > 1) {
    ctx.fillStyle = PALETTE.or;
    const glow = edge * (view.level * 0.5 + (view.calm ? 0 : view.pulse * 0.5));
    ctx.fillRect(box.x, box.y, box.width, glow + edge / 2);
    ctx.fillRect(box.x, box.y + box.height - glow - edge / 2, box.width, glow + edge / 2);
  }
  ctx.fillStyle = INK;
  ctx.fillRect(box.x, box.y - edge / 2, box.width, edge);
  ctx.fillRect(box.x, box.y + box.height - edge / 2, box.width, edge);
}

function glyphAt({ ctx, m }: Frame, glyph: string, x: number, y: number, scale = 1): void {
  ctx.font = `${m.gap * 4 * scale}px ${FONTS.musique}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(glyph, x, y);
}

function drawStaffLines({ ctx, m }: Frame, from: number, to: number): void {
  ctx.fillStyle = mix(PAPER, INK, 0.62);
  const thick = Math.max(1.5, m.gap * 0.1);
  for (let i = 0; i < 5; i++) ctx.fillRect(from, m.bottom - i * m.gap - thick / 2, to - from, thick);
}

function drawSignature(f: Frame): void {
  const { ctx, box, m, view } = f;
  const { fifths, beats, beatUnit } = view.timeline.score.song;
  ctx.fillStyle = INK;
  let x = box.x + m.gap * 1.2;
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

/** Là où il faut jouer : une colonne de lumière qui bat avec le morceau. */
function drawPlayLine({ ctx, box, view, m, playX }: Frame): void {
  const half = m.gap * (1.15 + (view.calm ? 0 : view.pulse * 0.18));
  ctx.fillStyle = withAlpha(PALETTE.or, 0.45 + (view.calm ? 0 : view.pulse * 0.25));
  ctx.fillRect(playX - half, box.y, half * 2, box.height);
  ctx.fillStyle = INK;
  const w = Math.max(2, m.gap * 0.13);
  ctx.fillRect(playX - half - w / 2, box.y, w, box.height);
  ctx.fillRect(playX + half - w / 2, box.y, w, box.height);
}

const stateOf = (view: StaffView, note: number | undefined): NoteState => {
  const outcome = note === undefined ? undefined : view.results.get(note)?.outcome;
  return outcome === undefined ? "à venir" : outcome === "raté" ? "ratée" : "réussie";
};
const SPENT = mix(PAPER, INK, 0.28);

/** Durée à tenir : une queue colorée derrière la note. Elle se consume pendant qu'on la joue. */
function drawTails({ ctx, box, view, m, e, playX, toX, right }: Frame): void {
  const height = m.gap * 0.66;
  const line = Math.max(1.5, m.gap * 0.12);
  for (const n of view.timeline.notes) {
    const start = toX(n.start * e.pps);
    const end = toX(n.end * e.pps) - m.gap * 0.45;
    if (end < box.x || start > right || end - start < m.gap * 1.1) continue;
    const state = stateOf(view, n.index);
    const from = state === "réussie" ? Math.max(start, playX) : start;
    if (end <= from) continue;
    const y = m.bottom + degreeY(staffDegree(view.timeline.score.notes[n.index]!.pitch), m.gap);
    const playing = state === "réussie" && start < playX && view.player.blowing && view.player.right;
    ctx.beginPath();
    ctx.roundRect(from, y - height / 2, end - from, height, height / 2);
    ctx.fillStyle = state === "ratée" ? SPENT : playing ? PALETTE.or : mix(PAPER, noteColor(n.midi), 0.55);
    ctx.fill();
    ctx.strokeStyle = state === "ratée" ? SPENT : INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

function drawBarlines(f: Frame): void {
  const { ctx, box, view, m, e, right } = f;
  const top = m.bottom - 4 * m.gap;
  for (const b of e.layout.barlines) {
    const x = f.toX(b.x);
    if (x < box.x - 20 || x > right + 20) continue;
    ctx.fillStyle = INK;
    ctx.fillRect(x, top, Math.max(2, m.gap * (b.final ? 0.5 : 0.15)), 4 * m.gap);
    if (b.final) ctx.fillRect(x - m.gap * 0.45, top, m.gap * 0.15, 4 * m.gap);
    if (b.final || (view.loop && view.timeline.seconds(view.timeline.score.measures[b.measure]!.tick) < view.loop.from - 0.01)) continue;
    ctx.fillStyle = withAlpha(INK, 0.4);
    drawLettering(ctx, String(b.measure + 1), x + m.gap * 0.1, box.y + m.gap * 1.05, m.gap * 0.72, "center");
  }
}

function drawNotes(f: Frame): void {
  const { box, right } = f;
  const { layout } = f.e;
  const seen = (from: number, to: number): boolean => f.toX(to) > box.x - 60 && f.toX(from) < right + 60;
  for (const t of layout.ties) if (seen(t.from.x, t.to.x)) drawTie(f, t);
  for (const g of layout.glyphs) if (seen(g.x, g.x)) drawStem(f, g);
  for (const g of layout.groups) if (seen(g.glyphs[0]!.x, g.glyphs.at(-1)!.x)) drawBeams(f, g);
  for (const g of layout.glyphs) if (seen(g.x, g.x)) drawHead(f, g);
  for (const t of layout.triplets) if (seen(t.x1, t.x2)) drawTriplet(f, t);
}

const inkOf = (view: StaffView, note: number | undefined): string => (stateOf(view, note) === "à venir" ? INK : SPENT);

function drawStem(f: Frame, g: Glyph): void {
  const { ctx, m, view } = f;
  const { gap } = m;
  const x = f.toX(g.x);
  const { symbol } = g;
  if (symbol.kind === "rest") {
    ctx.fillStyle = withAlpha(INK, 0.55);
    const width = symbol.value <= 2 ? 1.13 : 1;
    const y = m.bottom + g.y;
    glyphAt(f, RESTS[symbol.value]!, x - (width * gap) / 2, symbol.value === 1 ? y - gap : y);
    if (symbol.dotted) dot(ctx, x + gap * 1.05, y - gap / 2, gap * 0.2);
    return;
  }
  ctx.fillStyle = INK;
  for (const d of ledgerDegrees(g.degree))
    ctx.fillRect(x - gap * 1.15, m.bottom + degreeY(d, gap) - gap * 0.08, gap * 2.3, gap * 0.16);
  if (!g.stem) return;
  ctx.fillStyle = inkOf(view, symbol.note);
  const w = Math.max(2, gap * 0.2);
  const top = Math.min(g.stem.y1, g.stem.y2);
  ctx.fillRect(f.toX(g.stem.x1) - w / 2, m.bottom + top, w, Math.abs(g.stem.y2 - g.stem.y1));
  if (!g.flags) return;
  const flag = (g.up ? FLAGS_UP : FLAGS_DOWN)[g.flags]!;
  const [fx, fy] = [f.toX(g.stem.x1) - w / 2, m.bottom + g.stem.y2];
  glyphAt(f, flag, fx, fy);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = gap * 0.12;
  ctx.lineJoin = "round";
  ctx.strokeText(flag, fx, fy);
}

function dot(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Tête ronde et brillante, au trait épais. La prochaine grossit un peu. */
function drawHead(f: Frame, g: Glyph): void {
  const { ctx, m, view } = f;
  const { symbol } = g;
  if (symbol.kind === "rest" || symbol.note === undefined) return;
  const x = f.toX(g.x);
  const y = m.bottom + g.y;
  const state = stateOf(view, symbol.note);
  const { midi } = view.timeline.notes[symbol.note]!;
  const next = symbol.note === view.next;
  const size = m.gap * (next && !view.calm ? 1.12 + view.pulse * 0.1 : next ? 1.12 : 1);
  drawNoteHead(ctx, x, y, size, state === "à venir" ? noteColor(midi) : SPENT, symbol.value, state === "à venir" ? INK : mix(SPENT, INK, 0.25));
  const line = inkOf(view, symbol.note);
  ctx.fillStyle = line;
  if (symbol.dotted) dot(ctx, x + m.gap * 1.15, g.degree % 2 === 0 ? y - m.gap / 2 : y, m.gap * 0.21);
  if (g.accidental) {
    const [glyph, width] = ACCIDENTALS[g.accidental];
    glyphAt(f, glyph, x - (0.95 + width) * m.gap, y, 1.1);
  }
}

/** Une tête de note, seule : la même sert quand elle s'envole. `value` : 1 ronde, 2 blanche, 4 et plus noire. */
export function drawNoteHead(ctx: Ctx, x: number, y: number, gap: number, color: string, value: number, line: string = INK): void {
  const rx = gap * (value === 1 ? 0.95 : 0.8);
  const ry = gap * 0.61;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(value === 1 ? 0 : -0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = gap * 0.2;
  ctx.stroke();
  if (value <= 2) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.5, ry * 0.42, 0, 0, TAU);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.lineWidth = gap * 0.12;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-rx * 0.28, -ry * 0.38, rx * 0.34, ry * 0.17, 0, 0, TAU);
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fill();
  }
  ctx.restore();
}

function drawBeams({ ctx, m, view, toX }: Frame, group: BeamGroup): void {
  const spent = group.glyphs.every((g) => stateOf(view, g.symbol.note) !== "à venir");
  ctx.fillStyle = spent ? SPENT : INK;
  const thick = m.gap * 0.56 * (group.up ? 1 : -1);
  const overlap = m.gap * 0.1;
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
  const y = m.bottom + from.y + sign * gap * 0.95;
  const bend = sign * Math.min(gap * 1.5, gap * 0.5 + (x2 - x1) * 0.06);
  const c1 = x1 + (x2 - x1) * 0.25;
  const c2 = x2 - (x2 - x1) * 0.25;
  ctx.fillStyle = inkOf(view, from.symbol.note);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.bezierCurveTo(c1, y + bend, c2, y + bend, x2, y);
  ctx.bezierCurveTo(c2, y + bend + sign * gap * 0.34, c1, y + bend + sign * gap * 0.34, x1, y);
  ctx.fill();
}

function drawTriplet(f: Frame, t: Triplet): void {
  const { ctx, m } = f;
  const { gap } = m;
  const x1 = f.toX(t.x1);
  const x2 = f.toX(t.x2);
  const y = m.bottom + t.y;
  const mid = (x1 + x2) / 2;
  ctx.fillStyle = INK;
  glyphAt(f, THREE, mid - gap * 0.55, y + gap * 0.6);
  if (!t.bracket) return;
  const hook = (t.above ? 1 : -1) * gap * 0.6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, gap * 0.14);
  ctx.beginPath();
  ctx.moveTo(x1, y + hook);
  ctx.lineTo(x1, y);
  ctx.lineTo(mid - gap, y);
  ctx.moveTo(mid + gap, y);
  ctx.lineTo(x2, y);
  ctx.lineTo(x2, y + hook);
  ctx.stroke();
}

const LEFT: readonly SaxKey[] = ["g1", "g2", "g3"];
const RIGHT: readonly SaxKey[] = ["d1", "d2", "d3"];

/** Nom de la note et touches à enfoncer, alignés sous elle. */
function drawLabels(f: Frame): void {
  const { ctx, box, view, m, e, toX, right } = f;
  if (!m.nameSize && !m.row) return;
  for (const n of view.timeline.notes) {
    const x = toX(n.start * e.pps);
    if (x < box.x - 40 || x > right + 40) continue;
    const slot = e.layout.slots[n.index]!;
    const state = stateOf(view, n.index);
    const next = n.index === view.next && state === "à venir";
    const color = noteColor(n.midi);
    ctx.globalAlpha = state === "à venir" ? 1 : 0.25;
    if (m.nameSize) {
      const name = frenchName(view.timeline.score.notes[n.index]!.pitch);
      const size = Math.min(m.nameSize * (next ? 1.2 : 1), (slot - 4) / letteringWidth(ctx, name, 1));
      ctx.fillStyle = state === "à venir" ? color : INK;
      ctx.strokeStyle = INK;
      if (size > 5) drawLettering(ctx, name, x, m.nameY, size, "center", next ? size * 0.09 : 0);
    }
    if (m.row && n.index < (view.fingeringsHiddenFrom ?? Infinity)) {
      const width = Math.min(m.row * 1.05, slot - 3);
      if (width > 5) {
        const column = fingerColumn(f, n.midi, color, width);
        ctx.drawImage(column, x - width / 2 - 2, m.fingersY - 2, width + 4, m.row * m.rows + 4);
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Colonne de doigts, gardée en image : barre d'octave, deux fois trois doigts, puis la clé en plus. */
function fingerColumn({ e, m, view }: Frame, midi: number, color: string, width: number): HTMLCanvasElement {
  const id = `${midi}:${Math.round(width)}`;
  const known = e.columns.get(id);
  if (known) return known;
  const scale = 2;
  const { row } = m;
  const [canvas, ctx] = layer((width + 4) * scale, (row * m.rows + 4) * scale);
  ctx.scale(scale, scale);
  ctx.translate(2, 2);
  const keys = primaryFingering(midi);
  const line = Math.max(1.2, row * 0.09);
  const r = Math.min(row * 0.46, width / 2) - line / 2;
  const mid = width / 2;
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  const letter = (text: string, y: number, fill: string, size = r * 1.35): void => {
    ctx.fillStyle = fill;
    const fit = Math.min(size, (width * 0.86) / Math.max(0.01, letteringWidth(ctx, text, 1)));
    drawLettering(ctx, text, mid, y + fit * 0.36, fit);
  };
  const top = staffReach(view.timeline).octave * row;
  if (keys.has("octave")) {
    ctx.beginPath();
    ctx.roundRect(line / 2, row * 0.14, width - line, row * 0.72, row * 0.3);
    ctx.fillStyle = PALETTE.or;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(width * 0.24, row * 0.52, width * 0.52, line);
    ctx.fillRect(width * 0.24, row * 0.36, line, row * 0.16 + line);
    ctx.fillRect(width * 0.76 - line, row * 0.36, line, row * 0.16 + line);
  }
  const touchBis = keys.has("bis");
  [...LEFT, undefined, ...RIGHT].forEach((key, i) => {
    if (!key) return;
    const y = top + row * (0.5 + (i > 3 ? i - 0.65 : i));
    // Le bis se prend du même doigt que la première clé : sa lettre prend la place.
    const shown = key === "g1" && touchBis ? "bis" : key;
    const down = keys.has(shown);
    ctx.beginPath();
    ctx.arc(mid, y, down ? r : r * 0.42, 0, TAU);
    ctx.fillStyle = down ? color : withAlpha(INK, 0.12);
    ctx.fill();
    if (!down) return;
    ctx.stroke();
    letter(view.labels.get(shown) ?? "", y, PALETTE.nacre);
  });
  const extra = extraKey(keys);
  if (extra) {
    const y = top + row * 6.85;
    ctx.beginPath();
    ctx.roundRect(mid - r, y - r, r * 2, r * 2, r * 0.45);
    ctx.fillStyle = PALETTE.or;
    ctx.fill();
    ctx.stroke();
    letter(view.labels.get(extra) ?? "", y, INK);
  }
  e.columns.set(id, canvas);
  return canvas;
}

/** Passage en boucle : le reste du morceau dans l'ombre. */
function drawLoop({ ctx, box, m, e, toX, right }: Frame, loop: { from: number; to: number }): void {
  const from = toX(loop.from * e.pps) - m.gap * 1.6;
  const to = toX(loop.to * e.pps) - m.gap * 0.6;
  ctx.fillStyle = withAlpha(mix(PAPER, INK, 0.5), 0.6);
  if (from > box.x) ctx.fillRect(box.x, box.y, Math.min(from, right) - box.x, box.height);
  if (to < right) ctx.fillRect(Math.max(to, box.x), box.y, right - Math.max(to, box.x), box.height);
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

/** Le repère du joueur : il monte et descend avec ses doigts, et laisse une traîne quand le sax sonne. */
function drawMarker(f: Frame, spelling: ReadonlyMap<number, Pitch>, previous: number | undefined, trail: Trace[]): number {
  const { ctx, view, m, e, playX } = f;
  const { gap } = m;
  const { midi, blowing, right } = view.player;
  const pitch = spell(midi, spelling, view.timeline.score.song.fifths);
  const target = degreeY(staffDegree(pitch), gap);
  // La moitié du chemin à chaque image : arrivé en 4 images, sans lire d'horloge.
  const rel = previous === undefined || view.calm || Math.abs(target - previous) < 0.5 ? target : previous + (target - previous) * 0.55;
  const y = m.bottom + rel;

  if (trail.length && (view.time < trail.at(-1)!.t || !blowing && view.time - trail.at(-1)!.t > TRAIL)) trail.length = 0;
  if (blowing) trail.push({ t: view.time, y: rel, right });
  while (trail.length && view.time - trail[0]!.t > TRAIL) trail.shift();
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    const [a, b] = [trail[i - 1]!, trail[i]!];
    if (b.t - a.t > 0.12) continue;
    ctx.strokeStyle = withAlpha(b.right ? PALETTE.or : PALETTE.canard, 1 - (view.time - b.t) / TRAIL);
    ctx.lineWidth = gap * 0.62;
    ctx.beginPath();
    ctx.moveTo(playX - (view.time - a.t) * e.pps, m.bottom + a.y);
    ctx.lineTo(playX - (view.time - b.t) * e.pps, m.bottom + b.y);
    ctx.stroke();
  }
  ctx.lineCap = "butt";

  // Anneau creux, pour laisser voir la note qui arrive dedans.
  const color = !blowing ? PALETTE.nacre : right ? PALETTE.or : PALETTE.canard;
  const r = gap * (1.02 + (blowing && !view.calm ? 0.1 + view.pulse * 0.06 : 0));
  ctx.beginPath();
  ctx.arc(playX, y, r, 0, TAU);
  ctx.strokeStyle = INK;
  ctx.lineWidth = gap * 0.56;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = gap * 0.28;
  ctx.stroke();

  // Ce que donnent les doigts, dans une bulle à gauche.
  const name = frenchName(pitch);
  const size = Math.max(15, gap * 1.15);
  const width = letteringWidth(ctx, name, size) + size * 0.9;
  const height = size * 1.45;
  const left = playX - r - gap * 0.75 - width;
  ctx.beginPath();
  ctx.moveTo(left + width - 1, y - height * 0.2);
  ctx.lineTo(left + width + gap * 0.42, y);
  ctx.lineTo(left + width - 1, y + height * 0.2);
  ctx.roundRect(left, y - height / 2, width, height, height * 0.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = gap * 0.3;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = blowing && !right ? PALETTE.nacre : INK;
  drawLettering(ctx, name, left + width / 2, y + size * 0.36, size);
  return rel;
}
