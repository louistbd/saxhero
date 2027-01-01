/** La partition à imprimer : une image par ligne, assez fine pour le papier. Les notes sont gravées comme dans le jeu, tout en noir. */
import type { Harmony } from "../core/chorus";
import { usualFingering, type Instrument } from "../core/instruments";
import { VALVES, type Key } from "../core/keys";
import type { Score } from "../core/notation";
import { frenchName } from "../core/pitch";
import { layer } from "./layers";
import { drawLettering, letteringWidth } from "./lettering";
import { PALETTE, withAlpha } from "./palette";
import { layPaper, type Paper, type PaperLine } from "./paper-layout";
import { bigNumber, drawBeams, drawHead, drawSignature, drawStaffLines, drawStem, drawTie, drawTriplet, glyphAt, type Frame } from "./staff";
import { extraKeys, layoutStaff, type StaffLayout } from "./staff-layout";

type Ctx = CanvasRenderingContext2D;
const INK = PALETTE.encre;
const TAU = Math.PI * 2;
/** Pixels par interligne : près de 300 points par pouce sur une feuille A4. */
const GAP = 20;
/** Au-delà de tant de lignes, une image moins fine suffit : un très long morceau ne doit pas remplir la mémoire. */
const MANY = 40;
const COARSE = 12;
/** Largeur de la page, en interlignes : 190 mm, avec une portée de 7 mm. Le reste est dans la même mesure. */
const WIDE = 108;
/** Avant la première note d'une ligne, une fois la clé et l'armure posées. Et le chiffrage de la mesure, sur la première. */
const MARGIN = 2.6;
const METER = 2.4;
/** Le nom d'une partie du morceau, la rangée des accords ou du numéro de mesure, les noms des notes. */
const SECTION = 2.4;
const CHORDS = 2;
const NUMBER = 1.4;
const NAMES = 1.6;
const NAME_SIZE = 1.35;
const CLEF = 1.8;
/** Une rangée de doigts et le rayon de ses ronds. Les pistons sont plus gros : ils portent leur numéro. */
const FINGERS = { sax: { row: 0.96, r: 0.38 }, trompette: { row: 1.4, r: 0.6 } } as const;
const LEFT: readonly Key[] = ["g1", "g2", "g3"];
const RIGHT: readonly Key[] = ["d1", "d2", "d3"];
/** Entre les deux mains, en rangées. */
const HANDS_APART = 0.4;
/** Le nom d'une petite clé, et l'air au-dessus du premier. */
const KEY_NAME = 1.2;
const KEY_AIR = 0.3;

export interface PaperView {
  readonly instrument: Instrument;
  /** Ce qui s'écrit pour chaque clé. */
  readonly labels: ReadonlyMap<Key, string>;
  readonly showNames: boolean;
  readonly showFingerings: boolean;
  /** Les accords, dans le ton du joueur. Absent : la page n'en montre pas. */
  readonly chords?: readonly Harmony[] | undefined;
}
/** Ce que les doigtés d'une ligne demandent : la barre d'octave, et les petites clés, l'une sous l'autre. */
interface Rows { readonly octave: 0 | 1; readonly extra: number }

/** Toutes les lignes du morceau, de haut en bas. Chaque image fait toute la largeur de la page. */
export function printedLines(score: Score, view: PaperView): HTMLCanvasElement[] {
  const { fifths } = score.song;
  const start = 1.2 + 3.1 + Math.abs(fifths) + (fifths ? 0.6 : 0) + MARGIN;
  const paper = layPaper(score, { first: WIDE - start - METER - 0.3, others: WIDE - start - 0.3 });
  const gap = paper.lines.length > MANY ? COARSE : GAP;
  const layout = layoutStaff(paper.timeline, gap, gap);
  return paper.lines.map((_, i) => drawLine({ paper, layout, gap, view }, i, start + (i ? 0 : METER)));
}

interface Page { readonly paper: Paper; readonly layout: StaffLayout; readonly gap: number; readonly view: PaperView }

function drawLine({ paper, layout: whole, gap, view }: Page, index: number, start: number): HTMLCanvasElement {
  const { timeline, lines } = paper;
  const line = lines[index]!;
  const inside = (x: number): boolean => x > line.from * gap - 1 && x < (line.from + line.end) * gap + 1;
  const layout = {
    glyphs: whole.glyphs.filter((g) => inside(g.x)), groups: whole.groups.filter((g) => inside(g.glyphs[0]!.x)),
    ties: whole.ties.filter((t) => inside(t.from.x) || inside(t.to.x)), triplets: whole.triplets.filter((t) => inside((t.x1 + t.x2) / 2)),
  };
  /** Les notes à jouer : une note tenue ne se nomme qu'une fois. */
  const notes = timeline.notes.filter((n) => inside(n.start * gap));
  const fingerings = view.showFingerings ? notes.map((n) => usualFingering(view.instrument, n.midi)) : [];
  const rows: Rows = { octave: fingerings.some((keys) => keys.has("octave")) ? 1 : 0, extra: Math.max(0, ...fingerings.map((keys) => extraKeys(keys).length)) };
  const { row } = FINGERS[view.instrument.id];
  const hands = view.instrument.id === "sax" ? 6 + HANDS_APART : 3;

  // De haut en bas, en interlignes.
  const chords = view.chords ? chordsOn(paper, line, view.chords) : [];
  const head = (line.section ? SECTION : 0) + (chords.length ? CHORDS : index ? NUMBER : 0.4);
  const names = view.showNames && notes.length ? NAMES : 0;
  const fingers = fingerings.length ? row * (rows.octave + hands) + (rows.extra ? KEY_AIR + KEY_NAME * rows.extra : 0) + 0.5 : 0;
  const room = roomOf(layout, line, gap);
  // Sans rien dessous, la clé de sol a besoin de sa place : elle descend sous la portée.
  const [above, below] = [room.above, names + fingers ? room.below : Math.max(CLEF, room.below)];
  const bottom = head + above + 4;
  const [canvas, ctx] = layer(WIDE * gap, (bottom + below + names + fingers + 0.3) * gap);

  const toX = (x: number): number => start * gap + x - line.from * gap;
  const f: Frame = {
    ctx, printed: true, playX: 0, right: canvas.width, toX, box: { x: 0, y: 0, width: canvas.width, height: canvas.height },
    m: { gap, bottom: bottom * gap, nameY: 0, nameSize: 0, fingersY: 0, row: 0, rows: 0 },
    view: { timeline, time: 0, results: new Map(), next: -1, player: { midi: 0, blowing: false, right: false }, fixed: true, ...view, chords: undefined },
    e: { timeline, gap, pps: gap, hidden: undefined, layout: whole, spelling: new Map(), rows: { octave: 0, hands: 0, extra: 0 }, columns: new Map() },
  };
  const end = toX((line.from + line.end) * gap);

  drawStaffLines(f, 0, end);
  drawSignature(f, index === 0);
  drawBarlines(f, paper, index, end);
  for (const t of layout.ties) {
    // Une liaison qui passe à la ligne : une moitié au bout de l'une, l'autre au début de la suivante.
    const [from, to] = [Math.max(t.from.x, (line.from - 2.2) * gap), Math.min(t.to.x, (line.from + line.end - 0.2) * gap)];
    drawTie(f, { above: t.above, from: { ...t.from, x: from }, to: { x: to } });
  }
  for (const g of layout.glyphs) drawStem(f, g);
  for (const g of layout.groups) drawBeams(f, g);
  for (const g of layout.glyphs) drawHead(f, g);
  for (const t of layout.triplets) drawTriplet(f, t);
  line.bars.forEach((b, k) => { if (b.count > 1) drawSilence(f, toX((line.from + b.x) * gap), toX((line.from + (line.bars[k + 1]?.x ?? line.end)) * gap), b.count); });

  ctx.fillStyle = INK;
  notes.forEach((n, i) => {
    const x = toX(n.start * gap);
    const slot = whole.slots[n.index]!;
    if (names) {
      const name = frenchName(timeline.score.notes[n.index]!.pitch);
      const size = Math.min(NAME_SIZE * gap, (slot - gap * 0.2) / letteringWidth(ctx, name, 1));
      drawLettering(ctx, name, x, (bottom + below + NAMES * 0.8) * gap, size);
    }
    if (fingers) drawFingers(ctx, view, fingerings[i]!, rows, x, (bottom + below + names + 0.35) * gap, gap, slot);
  });
  if (line.section) drawLettering(ctx, line.section, 0, gap * 1.55, gap * 1.55, "left");
  const y = (head - 0.55) * gap;
  chords.forEach((c, i) => {
    const x = toX(c.x * gap) - gap * 0.7;
    const room = (i + 1 < chords.length ? toX(chords[i + 1]!.x * gap) - gap * 0.7 : end + gap * 2) - x - gap * 0.5;
    drawLettering(ctx, c.name, x, y, Math.min(gap * 1.45, room / letteringWidth(ctx, c.name, 1)), "left");
  });
  ctx.fillStyle = withAlpha(INK, 0.6);
  if (index) drawLettering(ctx, String(line.bars[0]!.measure + 1), 0, y, gap * 1.05, "left");
  return canvas;
}

/** Ce que les notes d'une ligne demandent au-dessus et au-dessous de la portée, en interlignes. */
function roomOf({ glyphs, ties, triplets }: Pick<StaffLayout, "glyphs" | "ties" | "triplets">, { bars }: PaperLine, gap: number): { above: number; below: number } {
  const marks = [
    ...glyphs.flatMap((g) => [g.stem?.y2 ?? g.y, ...(g.symbol.kind === "note" ? [-1, 1].map((side) => g.y + side * (g.accidental ? 1.5 : 0.6) * gap) : [])]),
    ...ties.map((t) => t.from.y + (t.above ? -1 : 1) * 2.2 * gap), ...triplets.flatMap((t) => [t.y - 0.95 * gap, t.y + 0.7 * gap]),
  ].map((y) => y / gap);
  const silence = bars.some((b) => b.count > 1);
  return { above: Math.max(silence ? 2.4 : 0.8, -4 - Math.min(-4, ...marks) + 0.4), below: Math.max(1, ...marks.map((y) => y + 0.3)) };
}

/** Une partie du morceau finit par deux traits fins, le morceau par un trait épais. */
function drawBarlines({ ctx, m, toX }: Frame, { timeline, lines }: Paper, index: number, end: number): void {
  const { gap } = m;
  const line = lines[index]!;
  const next = lines[index + 1];
  const thin = gap * 0.15;
  const bar = (x: number, width: number): void => ctx.fillRect(x - width / 2, m.bottom - 4 * gap, width, 4 * gap);
  ctx.fillStyle = INK;
  for (const b of line.bars.slice(1)) {
    const signed = timeline.score.symbols.find((s) => s.measure === b.measure)?.accidental;
    bar(toX((line.from + b.x) * gap) - gap * (signed ? 2.4 : 1.5), thin);
  }
  if (next) bar(end - thin / 2, thin); else bar(end - gap * 0.25, gap * 0.5);
  if (!next || next.section) bar(end - gap * (next ? 0.55 : 0.95), thin);
}

/** Plusieurs mesures à compter : un gros trait, et leur nombre au-dessus. */
function drawSilence(f: Frame, from: number, to: number, count: number): void {
  const { ctx, m: { gap, bottom } } = f;
  const [left, right] = [from, to - gap * 2.4];
  ctx.fillStyle = INK;
  ctx.fillRect(left, bottom - 2.45 * gap, right - left, gap * 0.9);
  for (const x of [left, right]) ctx.fillRect(x - gap * 0.1, bottom - 3 * gap, gap * 0.2, gap * 2);
  const digits = bigNumber(count);
  glyphAt(f, digits, (left + right) / 2 - digits.length * gap * 0.9, bottom - 5.6 * gap);
}

/** Le nom de chaque accord, là où il commence. Celui qui dure se rappelle au début de la ligne ; personne ne joue pendant les mesures à compter. */
function chordsOn({ timeline }: Paper, line: PaperLine, chords: readonly Harmony[]): { readonly name: string; readonly x: number }[] {
  const heard = line.bars.filter((b) => b.count === 1).map((b) => timeline.score.measures[b.measure]!);
  return chords.flatMap((c) => {
    const first = heard.find((bar) => bar.tick + bar.ticks > c.tick && bar.tick < c.tick + c.ticks);
    return first ? [{ name: c.name, x: timeline.seconds(Math.max(c.tick, first.tick)) }] : [];
  });
}

/**
 * Un doigté comme dans les tablatures : un rond par doigt, plein s'il est posé. La clé d'octave est une barre au-dessus,
 * la clé bis un point entre les deux premiers ronds, et les petites clés portent leur nom.
 */
function drawFingers(ctx: Ctx, { instrument, labels }: PaperView, keys: ReadonlySet<Key>, rows: Rows, x: number, y: number, gap: number, slot: number): void {
  const size = FINGERS[instrument.id];
  const [row, r] = [size.row * gap, size.r * gap];
  const circle = (key: Key, at: number): void => {
    const down = keys.has(key);
    ctx.beginPath();
    ctx.arc(x, at, r, 0, TAU);
    if (down) ctx.fill();
    ctx.stroke();
    const label = down && instrument.id === "trompette" ? labels.get(key) : undefined;
    if (!label) return;
    ctx.fillStyle = PALETTE.nacre;
    drawLettering(ctx, label, x, at + r * 0.55, r * 1.55);
    ctx.fillStyle = INK;
  };
  ctx.strokeStyle = INK;
  ctx.lineWidth = gap * 0.08;
  const top = y + rows.octave * row;
  if (instrument.id === "trompette") return VALVES.forEach((valve, i) => circle(valve, top + row * (i + 0.5)));
  if (keys.has("octave")) {
    ctx.beginPath();
    ctx.roundRect(x - gap * 0.55, y + row * 0.12, gap * 1.1, row * 0.5, row * 0.25);
    ctx.fill();
  }
  LEFT.forEach((key, i) => circle(key, top + row * (i + 0.5)));
  RIGHT.forEach((key, i) => circle(key, top + row * (i + 3.5 + HANDS_APART)));
  if (keys.has("bis")) {
    ctx.beginPath();
    ctx.arc(x + r * 1.25, top + row, r * 0.55, 0, TAU);
    ctx.fill();
  }
  extraKeys(keys).forEach((key, i) => {
    const name = labels.get(key) ?? "";
    const at = top + row * (6 + HANDS_APART) + gap * (KEY_AIR + KEY_NAME * (i + 0.8));
    drawLettering(ctx, name, x, at, Math.min(gap * 1.15, (slot - gap * 0.2) / letteringWidth(ctx, name, 1)));
  });
}
