/**
 * La partition : de l'encre noire sur une page blanche, qui avance vers la ligne de jeu, ou qui reste fixe
 * pendant que la ligne de jeu avance. Le vert et le rouge ne servent qu'à ce qui est joué.
 */
import { harmonyAt, type Harmony } from "../core/chorus";
import { usualFingering } from "../core/instruments";
import { VALVES, type SaxKey } from "../core/keys";
import { frenchName, midiToPitch, staffDegree, type Pitch } from "../core/pitch";
import { keyAlter, TICKS, type Accidental, type Timeline } from "../core/notation";
import { codeLabel } from "../input/bindings";
import { layer } from "./layers";
import { drawLettering, letteringWidth } from "./lettering";
import { FONTS, mix, PALETTE, withAlpha } from "./palette";
import {
  degreeY, extraKeys, extraPlaces, layoutStaff, ledgerDegrees, SIGN_WIDTH, stackChord, staffMetrics, staffReach,
  type BeamGroup, type Glyph, type Stacked, type StaffLayout, type StaffMetrics, type StaffReach, type Tie, type Triplet,
} from "./staff-layout";
import { pageAt, pageFor, twoBars, type PageCell } from "./staff-page";
import type { Box, StaffRenderer, StaffView } from "./types";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const { encre: INK } = PALETTE;
const PAPER = "#FFFEFA";
/** Note jouée juste, note manquée. */
const GOOD = "#1B9E57";
const BAD = "#D8432F";

const G_CLEF = "\uE050";
const RESTS: Record<number, string> = { 1: "\uE4E3", 2: "\uE4E4", 4: "\uE4E5", 8: "\uE4E6", 16: "\uE4E7", 32: "\uE4E8" };
const FLAGS_UP = ["", "\uE240", "\uE242", "\uE244"];
const FLAGS_DOWN = ["", "\uE241", "\uE243", "\uE245"];
const ACCIDENTALS: Record<Accidental, string> = { flat: "\uE260", natural: "\uE261", sharp: "\uE262" };
const THREE = "\uE883";
/** Un nombre en grands chiffres de musique. */
export const bigNumber = (n: number): string => [...String(n)].map((d) => String.fromCharCode(0xe080 + Number(d))).join("");

/** Degrés de l'armure en clé de sol. */
const SHARP_DEGREES = [38, 35, 39, 36, 33, 37, 34];
const FLAT_DEGREES = [34, 37, 33, 36, 32, 35, 31];

/** Vitesse de défilement, en interlignes par seconde : assez lente pour lire, assez large pour les notes serrées. */
const SLOWEST = 11;
const FASTEST = 27;
/** Écart voulu entre deux notes voisines, en interlignes. */
const MIN_GAP = 2.3;
/** Partition fixe, en interlignes : de l'armure à la première note, et ce qui reste à droite. */
const LINE_MARGIN = 3;
const PAGE_MARGIN = 0.9;

type NoteState = "à venir" | "réussie" | "ratée";

interface Engraved {
  readonly timeline: Timeline;
  readonly gap: number;
  readonly pps: number;
  readonly hidden: StaffView["hidden"];
  readonly layout: StaffLayout;
  readonly spelling: Map<number, Pitch>;
  /** Les rangées des colonnes de doigts : celle du pouce en haut, puis celles des doigts. */
  readonly rows: Pick<StaffReach, "octave" | "hands" | "extra">;
  readonly columns: Map<string, HTMLCanvasElement>;
}
export interface Frame {
  readonly ctx: Ctx;
  readonly box: Box;
  readonly view: StaffView;
  readonly m: StaffMetrics;
  readonly e: Engraved;
  readonly playX: number;
  /** Abscisse à l'écran d'une position du morceau. */
  readonly toX: (x: number) => number;
  readonly right: number;
  /** Partition fixe : les mesures montrées ici, en pixels depuis le début du morceau, et si elles ouvrent une ligne. */
  readonly span?: { readonly from: number; readonly to: number; readonly opens: boolean };
  /** À imprimer : les silences aussi sont noirs. */
  readonly printed?: boolean;
}
/** Partition fixe : une note d'une autre mesure, remplacée ou pas encore là, ne dépasse pas en marge de celles-ci. */
const onLine = ({ span }: Frame, x: number): boolean => !span || (x > span.from - 1 && x < span.to - 1);
/** Une ligne de la partition fixe : elle commence à `start`, en pixels depuis le début du morceau. */
type Strip = (line: number) => Frame;

export function createStaffRenderer(): StaffRenderer {
  let e: Engraved | undefined;
  let marker: Marker | undefined;

  return {
    draw(ctx, box, view) {
      const { timeline } = view;
      const { song } = timeline.score;
      const signature = 1.2 + 3.1 + Math.abs(song.fifths) + (song.fifths ? 0.6 : 0) + 2.4;
      // Partition fixe : l'étiquette des doigts est en haut de la barre, au-dessus de la note à jouer.
      const own = staffReach(timeline, view.instrument, !!view.breathKey);
      const reach = view.chords ? roomForChords(own, view) : view.writing ? roomToWrite(own, view.instrument.id === "sax") : own;
      const room = view.fixed ? { ...reach, above: reach.aboveWithLabel } : reach;
      let m = staffMetrics(box, room, view.showNames, view.showFingerings);
      if (view.fixed) {
        // Des notes un peu plus petites, s'il le faut pour tenir deux mesures par ligne.
        const most = box.width / (signature + LINE_MARGIN + PAGE_MARGIN + twoBars(timeline));
        if (most < m.gap && most > m.gap * 0.72) m = staffMetrics(box, room, view.showNames, view.showFingerings, most);
      }
      const fixedWidth = m.gap * signature;
      const right = box.x + box.width;
      /** Première note de chaque ligne, quand la page est fixe. */
      const lineX = Math.round(box.x + fixedWidth + m.gap * LINE_MARGIN);
      const page = view.fixed ? pageFor(timeline, right - lineX - m.gap * PAGE_MARGIN, m.gap) : undefined;
      const pps = page?.pixelsPerSecond ?? (view.writing ? writingSpeed(song.bpm) : scrollSpeed(timeline)) * m.gap;
      if (!e || e.timeline !== timeline || e.gap !== m.gap || e.pps !== pps || e.hidden !== view.hidden) {
        e = {
          timeline, gap: m.gap, pps, hidden: view.hidden, layout: layoutStaff(timeline, pps, m.gap, view.hidden), rows: reach,
          spelling: new Map(timeline.score.notes.map((n) => [n.midi, n.pitch])),
          // En écrivant, le morceau change à chaque note : les colonnes déjà dessinées resservent.
          columns: view.writing && e?.gap === m.gap ? e.columns : new Map(),
        };
      }
      const playX = Math.round(Math.max(box.x + box.width * (view.playAt ?? 0.27), box.x + fixedWidth + m.gap * 3.4));
      const f: Frame = { ctx, box, view, m, e, playX, right, toX: (x) => playX + x - view.time * pps };
      const noteY = (index: number): number => m.bottom + degreeY(staffDegree(timeline.score.notes[index]!.pitch), m.gap);

      ctx.save();
      drawPaper(f);
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.clip();
      if (page) {
        // Un passage à travailler commence sa première ligne à sa première mesure.
        const origin = Math.floor((view.loop?.from ?? 0) / page.bar + 1e-6) * page.bar;
        const last = Math.max(0, Math.ceil(((view.loop?.to ?? timeline.duration) - origin) / page.line - 1e-6) - 1);
        const strip: Strip = (line) => {
          const toX = (x: number): number => lineX + x - (origin + line * page.line) * pps;
          return { ...f, toX, playX: toX(view.time * pps) };
        };
        const { line, near, cells } = pageAt(page, view.time - origin, last);
        // La barre attend la première note pendant le décompte ; au dernier temps d'une ligne, on la voit venir sur la suivante.
        const cursor = { ...strip(line), playX: Math.max(lineX, strip(line).playX) };
        drawPlayLine(cursor);
        if (near) drawPlayLine({ ...f, playX: lineX }, near);
        const at = (l: number, cell: number): number => origin + l * page.line + cell * page.cell;
        // Comme sur une feuille d'exercice : seul le passage est écrit, le reste de sa dernière ligne est blanc.
        const passage = view.loop ?? { from: 0, to: timeline.duration };
        const stop = origin + Math.ceil((passage.to - origin) / page.bar - 1e-6) * page.bar;
        const written = cells.map((c, i) => (at(c.line, i) < stop - 1e-6 ? c : undefined));
        const part = (l: number, from: number, to: number): Frame => ({
          ...strip(l), span: { from: Math.max(at(l, from), passage.from) * pps, to: Math.min(at(l, to), passage.to) * pps, opens: from === 0 },
        });
        for (let i = 0; i < written.length;) {
          const c = written[i];
          let to = i + 1;
          while (to < written.length && written[to]?.line === c?.line) to++;
          if (c) drawLine(part(c.line, i, to), strip, written, i, to, at);
          i = to;
        }
        // Les noms passent en dernier : celui d'une fin de mesure déborde un peu sur la suivante, rien ne doit le couper.
        written.forEach((c, i) => c && drawLabels(part(c.line, i, i + 1), 1 - c.veil));
        drawSignature(f);
        marker = drawMarker(cursor, e.spelling, marker);
        ctx.restore();
        return { playX, pixelsPerSecond: pps, gap: m.gap, noteY, noteX: (index) => {
          const { start } = timeline.notes[index]!;
          return strip(Math.min(last, Math.max(0, Math.floor((start - origin) / page.line + 1e-6)))).toX(start * pps);
        } };
      }
      drawPlayLine(f, view.listening ? 0.35 : 1);
      drawStaffLines(f, box.x, right);
      drawMusic(f);
      /** Les notes à montrer sous la barre : elles prennent la place des noms et des doigts de ce qui est déjà joué. */
      const guide = view.chords && view.writing ? guideAt(f, view.chords) : undefined;
      if (!guide) drawLabels(f);
      if (view.loop) drawLoop(f, view.loop);
      if (view.writing) drawBlank(f);
      if (view.chords) drawChords(f, view.chords, guide);
      // Ce qui est passé s'efface sous la clé et l'armure, qui ne bougent pas. Barre plus loin : on relit ce qu'on vient de jouer.
      const clear = view.playAt ? box.x + fixedWidth + m.gap * 3 : playX - m.gap * 1.2;
      const fade = ctx.createLinearGradient(box.x + fixedWidth, 0, clear, 0);
      fade.addColorStop(0, PAPER);
      fade.addColorStop(1, withAlpha(PAPER, 0));
      ctx.fillStyle = fade;
      ctx.fillRect(box.x, box.y, clear - box.x, box.height);
      drawStaffLines(f, box.x, box.x + fixedWidth + m.gap);
      drawSignature(f);
      // Pendant qu'un autre joue, le repère d'un joueur qui se tait cacherait les notes à écouter.
      marker = view.listening && !view.player.blowing ? undefined : drawMarker(f, e.spelling, marker, guide);
      if (view.chords) drawChordName(f, view.chords.list);
      ctx.restore();
      return { playX, pixelsPerSecond: pps, gap: m.gap, noteY, noteX: () => playX };
    },
  };
}

/** Vitesse de défilement d'un morceau, en interlignes par seconde. */
function scrollSpeed({ notes, speed }: Timeline): number {
  const tight = notes.reduce((g, n, i) => (i ? Math.min(g, (n.start - notes[i - 1]!.start) * speed) : g), 1);
  return Math.min(FASTEST, Math.max(SLOWEST, MIN_GAP / tight)) * speed;
}

/** En écrivant : la place des notes ordinaires, avec l'octave du sax et une touche en plus, est gardée d'avance. */
const roomToWrite = (reach: StaffReach, sax: boolean): StaffReach => ({ ...reach, above: Math.max(reach.above, 3), below: Math.max(reach.below, 1.6), octave: sax ? 1 : 0, extra: 1 });
/** Avec les accords : leurs noms ont leur ligne en haut de la page. Tant qu'elle s'écrit, sa taille ne dépend pas de ce qu'on joue. */
function roomForChords(reach: StaffReach, { writing, instrument }: StaffView): StaffReach {
  const sax = instrument.id === "sax";
  return writing ? { ...reach, above: 5.9, below: sax ? 1.9 : 2.6, octave: sax ? 1 : 0, extra: 1 } : { ...reach, above: Math.max(4.6, reach.above + 2) };
}
/** Des croches bien séparées, à toutes les vitesses. */
const writingSpeed = (bpm: number): number => Math.min(FASTEST, Math.max(SLOWEST, (3.4 * bpm) / 30));

/** Le passage écrit d'avance, quand la partition s'écrit en jouant. */
const writtenIn = ({ writing }: StaffView): { readonly from: number; readonly to: number } | undefined => (typeof writing === "object" ? writing : undefined);

/** À droite de la barre, rien n'est encore écrit : seules les barres de mesure arrivent, et le passage écrit d'avance. */
function drawBlank(f: Frame): void {
  const { ctx, box, m, e, playX, right, toX, view } = f;
  const from = playX + m.gap * 0.9;
  const written = writtenIn(view);
  /** Ce passage, de sa barre de mesure à la suivante. */
  const [start, stop] = written ? [toX(written.from * e.pps) - m.gap * 1.2, toX(written.to * e.pps) - m.gap * 1.2] : [right, right];
  ctx.save();
  ctx.beginPath();
  for (const [x1, x2] of [[from, Math.min(start, right)], [Math.max(from, stop), right]] as const)
    if (x2 > x1) ctx.rect(x1, box.y + m.gap * 0.17, x2 - x1, box.height - m.gap * 0.34);
  ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.fill();
  drawStaffLines(f, from, right);
  drawBarlines(f);
  ctx.restore();
}

// ── Les accords ───────────────────────────────────────────────────────────────────────────────────────────────

/** En interlignes : la taille d'un nom d'accord, et sa ligne de base sous le haut de la page. */
const CHORD_SIZE = 1.4;
const CHORD_LINE = 1.72;
/** D'une colonne de doigts à la suivante, sous un accord. */
const GUIDE_STEP = 2.05;
/** Entre les notes d'un accord et celles du suivant, qui les recouvre en arrivant. */
const GUIDE_AIR = 0.7;

type Chords = NonNullable<StaffView["chords"]>;
/** Les notes de l'accord du moment. Aucune tant que l'orchestre n'a pas commencé. */
function guideAt({ view, e }: Frame, { list, up }: Chords): { readonly index: number; readonly notes: readonly Stacked[] } | undefined {
  const { timeline, time } = view;
  const index = time < -1e-6 ? -1 : list.indexOf(harmonyAt(list, timeline.beat(time) * TICKS));
  return { index, notes: index < 0 ? [] : stackChord(list[index]!.notes, e.timeline.score.song.fifths, up) };
}

/** Le nom de chaque accord, au-dessus de l'endroit où il commence. Et ses notes, si la page s'écrit. */
function drawChords(f: Frame, { list, up }: Chords, guide: ReturnType<typeof guideAt>): void {
  const { ctx, box, m, e, playX, right, toX } = f;
  const { gap } = m;
  const at = (h: Harmony): number => toX(e.timeline.seconds(h.tick) * e.pps);
  const { fifths } = e.timeline.score.song;
  list.forEach((h, i) => {
    const x = at(h);
    if (x > right + gap * 5) return;
    // Un nom qui sort de l'étiquette du moment attend d'en être dégagé.
    const hidden = x < playX && e.timeline.seconds(h.tick) <= f.view.time && playX - x < gap * 1.2 + (tagWidth(f, list) + letteringWidth(ctx, h.name, gap * CHORD_SIZE)) / 2;
    if (x > box.x - gap * 5 && !hidden) {
      ctx.fillStyle = withAlpha(INK, x < playX ? 0.35 : 0.8);
      drawLettering(ctx, h.name, x, box.y + gap * CHORD_LINE, gap * CHORD_SIZE);
    }
    if (!guide || i < guide.index) return;
    const now = i === guide.index;
    const next = list[i + 1];
    const notes = now ? guide.notes : stackChord(h.notes, fifths, up);
    // L'accord qui arrive recouvre celui d'avant.
    const until = next ? at(next) : Infinity;
    drawStack(f, notes, now ? playX : x, now, until - gap * (GUIDE_AIR + leftOf(next ? stackChord(next.notes, fifths, up) : [])));
    drawColumns(f, notes, now ? playX : x, now, until - gap * GUIDE_AIR - (GUIDE_STEP * gap * (next?.notes.length ?? 0)) / 2);
  });
}
/** Ce que des notes empilées prennent à gauche de leur abscisse, en interlignes. */
const leftOf = (notes: readonly Stacked[]): number => -Math.min(-0.75, ...notes.map((n) => n.accidentalDx));

/** Ne dessine que ce qui est à gauche de `until`. */
function before({ ctx, box }: Frame, until: number, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, Math.max(0, until - box.x), box.height);
  ctx.clip();
  draw();
  ctx.restore();
}

/** Les notes d'un accord, en gris sur la portée. */
function drawStack(f: Frame, notes: readonly Stacked[], x: number, now: boolean, until: number): void {
  const { ctx, m } = f;
  const { gap } = m;
  const color = mix(PAPER, INK, now ? 0.4 : 0.24);
  before(f, until, () => {
    for (const n of notes) {
      const y = m.bottom + degreeY(n.degree, gap);
      ctx.fillStyle = color;
      for (const d of ledgerDegrees(n.degree)) ctx.fillRect(x + (n.dx - 1.15) * gap, m.bottom + degreeY(d, gap) - gap * 0.08, gap * 2.3, gap * 0.16);
      if (n.accidental) glyphAt(f, ACCIDENTALS[n.accidental], x + n.accidentalDx * gap, y, 1.1);
      drawNoteHead(ctx, x + n.dx * gap, y, gap, color, 4);
    }
  });
}

/** Sous la portée : comment s'appellent ces notes, et où poser les doigts. Celle que font les doigts du joueur se voit d'abord. */
function drawColumns(f: Frame, notes: readonly Stacked[], x: number, now: boolean, until: number): void {
  const { ctx, m, view: { player } } = f;
  if (!m.nameSize && !m.row) return;
  const step = GUIDE_STEP * m.gap;
  const width = m.row * 1.05;
  // Tous de la même taille : celle du plus long.
  const size = Math.min(m.nameSize, (step * 0.92) / Math.max(...notes.map((n) => letteringWidth(ctx, frenchName(n.pitch), 1))));
  notes.forEach(({ midi, pitch }, i) => {
    const middle = x + (i - (notes.length - 1) / 2) * step;
    // Une colonne coupée ne se lit plus : elle laisse sa place.
    if (middle + step / 2 > until) return;
    const mine = now && player.midi === midi;
    ctx.globalAlpha = mine ? 1 : now ? 0.62 : 0.34;
    if (m.nameSize) {
      ctx.fillStyle = mine && player.blowing ? GOOD : INK;
      drawLettering(ctx, frenchName(pitch), middle, m.nameY, size);
    }
    if (m.row) ctx.drawImage(fingerColumn(f, midi, width), middle - width / 2 - 2, m.fingersY - 2, width + 4, m.row * m.rows + 4);
  });
  ctx.globalAlpha = 1;
}

/** Le nom de l'accord du moment. */
const nameNow = ({ view: { timeline, time } }: Frame, list: readonly Harmony[]): string => harmonyAt(list, timeline.beat(time) * TICKS).name;
const tagWidth = (f: Frame, list: readonly Harmony[]): number => letteringWidth(f.ctx, nameNow(f, list), f.m.gap * CHORD_SIZE) + f.m.gap * 1.1;
/** L'accord du moment, dans une étiquette au-dessus de la ligne de jeu. */
function drawChordName(f: Frame, list: readonly Harmony[]): void {
  const { ctx, box, m: { gap }, view: { time }, playX } = f;
  if (time < -1e-6) return;
  const width = tagWidth(f, list);
  ctx.beginPath();
  ctx.roundRect(playX - width / 2, box.y + gap * 0.42, width, gap * 1.95, gap * 0.5);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = PALETTE.nacre;
  drawLettering(ctx, nameNow(f, list), playX, box.y + gap * (CHORD_LINE + 0.16), gap * CHORD_SIZE);
}

function drawMusic(f: Frame): void {
  drawTails(f);
  drawBarlines(f);
  drawNotes(f);
}

/** Les parts `from` à `to` d'une ligne de la partition fixe, entre leurs barres, avec leur voile. */
function drawLine(f: Frame, strip: Strip, cells: readonly (PageCell | undefined)[], from: number, to: number, at: (line: number, cell: number) => number): void {
  const { line } = cells[from]!;
  const { ctx, box, m, e } = f;
  const { barlines, glyphs } = e.layout;
  /** Bord gauche d'une part : sa barre de mesure, ou un peu avant sa première note. */
  const edge = (cell: number, of = line): number => {
    const time = at(of, cell);
    const x = time * e.pps;
    const barline = time > e.timeline.duration - 1e-6 ? barlines.at(-1)! : barlines.find((b) => x - b.x > 0 && x - b.x < m.gap * 2.6);
    if (barline) return strip(of).toX(barline.x);
    return strip(of).toX(x) - m.gap * (glyphs.some((g) => g.accidental && Math.abs(g.x - x) < 1) ? 2.2 : 1.1);
  };
  const after = cells[to];
  const left = from ? edge(from) - m.gap * 0.15 : f.toX(at(line, 0) * e.pps) - m.gap * 2.8;
  const end = f.toX(barlines.at(-1)!.x) + m.gap * 0.55;
  const right = Math.min(end, after ? Math.min(edge(to), edge(to, after.line)) - m.gap * 0.15 : edge(to) + Math.max(2, m.gap * 0.15));
  if (right <= left) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, box.y, right - left, box.height);
  ctx.clip();
  drawMusic(f);
  const inset = m.gap * 0.17;
  for (let i = from; i < to; i++) {
    const { veil } = cells[i]!;
    if (!veil) continue;
    const x = i === from ? left : edge(i);
    ctx.fillStyle = withAlpha(PAPER, veil);
    ctx.fillRect(x, box.y + inset, (i === to - 1 ? right : edge(i + 1)) - x, box.height - inset * 2);
  }
  ctx.restore();
  // La portée passe après le voile : elle ne pâlit pas, seules les notes à venir sont grises.
  ctx.globalCompositeOperation = "multiply";
  drawStaffLines(f, from ? left : box.x, right);
  ctx.globalCompositeOperation = "source-over";
}

/** Le papier, son ombre et ses deux gros traits. */
function drawPaper({ ctx, box, m }: Frame): void {
  const edge = m.gap * 0.34;
  ctx.fillStyle = withAlpha(INK, 0.35);
  ctx.fillRect(box.x, box.y + box.height, box.width, m.gap * 0.85);
  ctx.fillStyle = PAPER;
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.fillStyle = INK;
  ctx.fillRect(box.x, box.y - edge / 2, box.width, edge);
  ctx.fillRect(box.x, box.y + box.height - edge / 2, box.width, edge);
}

export function glyphAt({ ctx, m }: Frame, glyph: string, x: number, y: number, scale = 1): void {
  ctx.font = `${m.gap * 4 * scale}px ${FONTS.musique}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(glyph, x, y);
}

export function drawStaffLines({ ctx, m }: Frame, from: number, to: number): void {
  ctx.fillStyle = mix(PAPER, INK, 0.62);
  const thick = Math.max(1.5, m.gap * 0.1);
  for (let i = 0; i < 5; i++) ctx.fillRect(from, m.bottom - i * m.gap - thick / 2, to - from, thick);
}

/** La clé, l'armure, puis le chiffrage de la mesure s'il est demandé. */
export function drawSignature(f: Frame, meter = true): void {
  const { ctx, box, m, view } = f;
  const { fifths, beats, beatUnit } = view.timeline.score.song;
  ctx.fillStyle = INK;
  let x = box.x + m.gap * 1.2;
  glyphAt(f, G_CLEF, x, m.bottom - m.gap);
  x += m.gap * 3.1;
  const glyph = ACCIDENTALS[fifths > 0 ? "sharp" : "flat"];
  const degrees = fifths > 0 ? SHARP_DEGREES : FLAT_DEGREES;
  for (let i = 0; i < Math.abs(fifths); i++) {
    glyphAt(f, glyph, x, m.bottom + degreeY(degrees[i]!, m.gap));
    x += m.gap;
  }
  if (fifths) x += m.gap * 0.6;
  if (!meter) return;
  for (const [n, line] of [[beats, 3], [beatUnit, 1]] as const) {
    const digits = bigNumber(n);
    glyphAt(f, digits, x + (digits.length === 1 ? 0 : -m.gap * 0.6), m.bottom - line * m.gap);
  }
}

/** Là où il faut jouer : une colonne jaune pâle. */
function drawPlayLine({ ctx, box, m, playX }: Frame, strength = 1): void {
  const half = m.gap * 1.15;
  ctx.fillStyle = withAlpha(PALETTE.or, 0.4 * strength);
  ctx.fillRect(playX - half, box.y, half * 2, box.height);
}

const stateOf = (view: StaffView, note: number | undefined): NoteState => {
  const outcome = note === undefined ? undefined : view.results.get(note)?.outcome;
  return outcome === undefined ? "à venir" : outcome === "raté" ? "ratée" : "réussie";
};
const inkOf = (view: StaffView, note: number | undefined): string => ({ "à venir": INK, réussie: GOOD, ratée: BAD })[stateOf(view, note)];

/** Durée à tenir : un trait gris derrière la note. Il se consume pendant qu'on la joue. */
function drawTails({ ctx, box, view, m, e, playX, toX, right, span }: Frame): void {
  const height = m.gap * 0.42;
  for (const n of view.timeline.notes) {
    const start = toX(n.start * e.pps);
    const end = toX(n.end * e.pps) - m.gap * 0.45;
    if (end < box.x || start > right || end - start < m.gap * 1.1) continue;
    if (span && (n.end * e.pps < span.from + 1 || n.start * e.pps > span.to - 1)) continue;
    const state = stateOf(view, n.index);
    // Sur la page d'un solo, une note se lit comme elle a été jouée : rien ne se consume.
    const from = state === "réussie" && !view.chords ? Math.max(start, playX) : start;
    if (end <= from) continue;
    const y = m.bottom + (view.hidden?.has(n.index) ? -2 * m.gap : degreeY(staffDegree(view.timeline.score.notes[n.index]!.pitch), m.gap));
    const playing = state === "réussie" && start < playX && view.player.blowing && view.player.right;
    ctx.beginPath();
    ctx.roundRect(from, y - height / 2, end - from, height, height / 2);
    ctx.fillStyle = view.chords ? mix(PAPER, state === "réussie" ? GOOD : INK, state === "réussie" ? 0.36 : 0.2) : playing ? GOOD : mix(PAPER, INK, 0.2);
    ctx.fill();
  }
}

function drawBarlines(f: Frame): void {
  const { ctx, box, view, m, e, right } = f;
  const top = m.bottom - 4 * m.gap;
  for (const b of e.layout.barlines) {
    const x = f.toX(b.x);
    if (x < box.x - 20 || x > right + 20) continue;
    // Une ligne de la partition fixe ne commence pas par une barre ; son numéro de mesure y reste.
    const first = f.span && !b.final && b.x < f.span.from;
    if (first && b.x < f.span!.from - m.gap * 2.6) continue;
    ctx.fillStyle = INK;
    if (!first || !f.span!.opens) ctx.fillRect(x, top, Math.max(2, m.gap * (b.final ? 0.5 : 0.15)), 4 * m.gap);
    if (b.final) ctx.fillRect(x - m.gap * 0.45, top, m.gap * 0.15, 4 * m.gap);
    // Avec les accords, leurs noms ont pris la ligne des numéros de mesure.
    if (b.final || view.chords || (view.loop && view.timeline.seconds(view.timeline.score.measures[b.measure]!.tick) < view.loop.from - 0.01)) continue;
    ctx.fillStyle = withAlpha(INK, 0.4);
    drawLettering(ctx, String(b.measure + 1), x + m.gap * (view.fixed ? 0.4 : 0.1), box.y + m.gap * 1.05, m.gap * 0.72, view.fixed ? "left" : "center");
  }
}

function drawNotes(f: Frame): void {
  const { box, right } = f;
  const { layout } = f.e;
  const seen = (from: number, to: number): boolean => f.toX(to) > box.x - 60 && f.toX(from) < right + 60;
  for (const t of layout.ties) if (seen(t.from.x, t.to.x) && (onLine(f, t.from.x) || onLine(f, t.to.x))) drawTie(f, t);
  for (const g of layout.glyphs) if (seen(g.x, g.x) && onLine(f, g.x)) drawStem(f, g);
  for (const g of layout.groups) if (seen(g.glyphs[0]!.x, g.glyphs.at(-1)!.x) && onLine(f, g.glyphs[0]!.x)) drawBeams(f, g);
  for (const g of layout.glyphs) if (seen(g.x, g.x) && onLine(f, g.x)) drawHead(f, g);
  for (const t of layout.triplets) if (seen(t.x1, t.x2) && onLine(f, (t.x1 + t.x2) / 2)) drawTriplet(f, t);
}

export function drawStem(f: Frame, g: Glyph): void {
  const { ctx, m, view } = f;
  const { gap } = m;
  const x = f.toX(g.x);
  const { symbol } = g;
  if (symbol.kind === "rest") {
    // En écrivant, un silence attend d'être fini : la note qui commence peut encore prendre sa place.
    const [from, to] = [f.e.timeline.seconds(symbol.tick), f.e.timeline.seconds(symbol.tick + symbol.ticks)];
    const written = writtenIn(view);
    if (view.writing && to > view.time && !(written && from > written.from - 1e-6 && to < written.to + 1e-6)) return;
    ctx.fillStyle = f.printed ? INK : withAlpha(INK, 0.55);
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

/** Tête de note gravée : noire tant qu'elle est à jouer. */
export function drawHead(f: Frame, g: Glyph): void {
  const { ctx, m, view } = f;
  const { symbol } = g;
  if (symbol.kind === "rest" || symbol.note === undefined) return;
  const x = f.toX(g.x);
  const y = m.bottom + g.y;
  if (view.hidden?.has(symbol.note)) drawSlash(ctx, x, y, m.gap, inkOf(view, symbol.note), symbol.value);
  else drawNoteHead(ctx, x, y, m.gap, inkOf(view, symbol.note), symbol.value);
  if (symbol.dotted) dot(ctx, x + m.gap * 1.15, g.degree % 2 === 0 ? y - m.gap / 2 : y, m.gap * 0.21);
  if (g.accidental) glyphAt(f, ACCIDENTALS[g.accidental], x - (0.95 + SIGN_WIDTH[g.accidental]) * m.gap, y, 1.1);
}

/** Une tête de note. `value` : 1 ronde, 2 blanche, 4 et plus noire. */
export function drawNoteHead(ctx: Ctx, x: number, y: number, gap: number, color: string, value: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(value === 1 ? 0 : -0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, gap * (value === 1 ? 0.92 : 0.72), gap * 0.52, 0, 0, TAU);
  // Le creux des blanches et des rondes laisse voir la portée, comme sur une vraie page.
  if (value <= 2) ctx.ellipse(0, 0, gap * (value === 1 ? 0.42 : 0.56), gap * (value === 1 ? 0.36 : 0.26), value === 1 ? 0.9 : 0, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill("evenodd");
  ctx.restore();
}

/** Une note dont on ne connaît que le rythme : une barre oblique, creuse pour une blanche ou une ronde. */
function drawSlash(ctx: Ctx, x: number, y: number, gap: number, color: string, value: number): void {
  const lean = gap * 0.55;
  const bar = (half: number, tall: number): void => {
    ctx.moveTo(x - lean * tall - half, y + gap * tall);
    ctx.lineTo(x - lean * tall + half, y + gap * tall);
    ctx.lineTo(x + lean * tall + half, y - gap * tall);
    ctx.lineTo(x + lean * tall - half, y - gap * tall);
    ctx.closePath();
  };
  ctx.beginPath();
  bar(gap * (value <= 2 ? 0.62 : 0.36), 0.95);
  if (value <= 2) bar(gap * 0.34, 0.72);
  ctx.fillStyle = color;
  ctx.fill("evenodd");
}

export function drawBeams({ ctx, m, view, toX }: Frame, group: BeamGroup): void {
  const spent = group.glyphs.every((g) => stateOf(view, g.symbol.note) !== "à venir");
  ctx.fillStyle = spent ? mix(PAPER, INK, 0.45) : INK;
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

export function drawTie(f: Frame, { from, to, above }: Pick<Tie, "above"> & { readonly from: Pick<Glyph, "x" | "y" | "symbol">; readonly to: Pick<Glyph, "x"> }): void {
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

export function drawTriplet(f: Frame, t: Triplet): void {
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
function drawLabels(f: Frame, strength = 1): void {
  const { ctx, box, view, m, e, toX, right } = f;
  if (!m.nameSize && !m.row) return;
  for (const n of view.timeline.notes) {
    const x = toX(n.start * e.pps);
    if (x < box.x - 40 || x > right + 40 || !onLine(f, n.start * e.pps)) continue;
    const slot = e.layout.slots[n.index]!;
    // En réécoutant un solo, ce qui est passé pâlit, quelle que soit sa couleur.
    const state = !view.chords ? stateOf(view, n.index) : n.start <= view.time ? "réussie" : "à venir";
    const next = n.index === view.next && state === "à venir";
    // La prochaine se lit d'abord ; les autres attendent en gris.
    ctx.globalAlpha = strength * (next ? 1 : state === "à venir" ? 0.55 : 0.2);
    const hidden = !!view.hidden?.has(n.index);
    if (m.nameSize) {
      const name = hidden ? "?" : frenchName(view.timeline.score.notes[n.index]!.pitch);
      const size = Math.min(m.nameSize * (next ? 1.2 : 1), (slot - 4) / letteringWidth(ctx, name, 1));
      ctx.fillStyle = INK;
      if (size > 5) drawLettering(ctx, name, x, m.nameY, size, "center");
    }
    if (m.row && !hidden && n.index < (view.fingeringsHiddenFrom ?? Infinity)) {
      const width = Math.min(m.row * 1.05, slot - 3);
      if (width > 5) {
        const column = fingerColumn(f, n.midi, width);
        ctx.drawImage(column, x - width / 2 - 2, m.fingersY - 2, width + 4, m.row * m.rows + 4);
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** Colonne de doigts, gardée en image : barre d'octave, deux fois trois doigts, puis les petites clés. À la trompette : trois pistons, puis les lèvres. */
function fingerColumn({ e, m, view }: Frame, midi: number, width: number): HTMLCanvasElement {
  const id = `${midi}:${Math.round(width)}`;
  const known = e.columns.get(id);
  if (known) return known;
  const scale = 2;
  const { row } = m;
  const [canvas, ctx] = layer((width + 4) * scale, (row * m.rows + 4) * scale);
  ctx.scale(scale, scale);
  ctx.translate(2, 2);
  const keys = usualFingering(view.instrument, midi);
  const line = Math.max(1.2, row * 0.09);
  const r = Math.min(row * 0.46, width / 2) - line / 2;
  const mid = width / 2;
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  const letter = (text: string, y: number, fill: string, size = r * 1.35, x = mid, room = width): void => {
    ctx.fillStyle = fill;
    const fit = Math.min(size, (room * 0.86) / Math.max(0.01, letteringWidth(ctx, text, 1)));
    drawLettering(ctx, text, x, y + fit * 0.36, fit);
  };
  const top = e.rows.octave * row;
  const trumpet = view.instrument.id === "trompette";
  /** La barre d'espace, comme elle est gravée sur les claviers. */
  const spaceBar = (y: number, engraved = true): void => {
    ctx.beginPath();
    ctx.roundRect(line / 2, y + row * 0.14, width - line, row * 0.72, row * 0.3);
    ctx.fillStyle = PALETTE.or;
    ctx.fill();
    ctx.stroke();
    if (!engraved) return;
    ctx.fillStyle = INK;
    ctx.fillRect(width * 0.24, y + row * 0.52, width * 0.52, line);
    ctx.fillRect(width * 0.24, y + row * 0.36, line, row * 0.16 + line);
    ctx.fillRect(width * 0.76 - line, y + row * 0.36, line, row * 0.16 + line);
  };
  // La clé d'octave est la barre d'espace. Sur un vrai saxophone, ou avec une autre touche, elle porte son nom.
  const octave = view.labels.get("octave") ?? "";
  if (keys.has("octave")) spaceBar(0, octave === codeLabel("Space"));
  if (keys.has("octave") && octave !== codeLabel("Space")) letter(octave, row / 2, INK, row * 0.7);
  const touchBis = keys.has("bis");
  // Un piston levé se voit : c'est un rond vide. Baissé, il porte la lettre de sa touche.
  if (trumpet) VALVES.forEach((valve, i) => {
    const y = top + row * (i + 0.5);
    const down = keys.has(valve);
    ctx.beginPath();
    ctx.arc(mid, y, down ? r : r * 0.72, 0, TAU);
    ctx.strokeStyle = down ? INK : withAlpha(INK, 0.45);
    if (down) { ctx.fillStyle = INK; ctx.fill(); }
    ctx.stroke();
    if (down) letter(view.labels.get(valve) ?? "", y, PALETTE.nacre);
  });
  else [...LEFT, undefined, ...RIGHT].forEach((key, i) => {
    if (!key) return;
    const y = top + row * (0.5 + (i > 3 ? i - 0.65 : i));
    // Le bis se prend du même doigt que la première clé : sa lettre prend la place.
    const shown = key === "g1" && touchBis ? "bis" : key;
    const down = keys.has(shown);
    ctx.beginPath();
    ctx.arc(mid, y, down ? r : r * 0.42, 0, TAU);
    ctx.fillStyle = down ? INK : withAlpha(INK, 0.14);
    ctx.fill();
    if (!down) return;
    ctx.stroke();
    letter(view.labels.get(shown) ?? "", y, PALETTE.nacre);
  });
  /** Les lettres des petites clés, ou celle du souffle s'il n'y a rien à enfoncer. */
  const more = keys.size ? extraKeys(keys).map((k) => view.labels.get(k) ?? "") : view.breathKey ? [view.breathKey] : [];
  ctx.strokeStyle = INK;
  extraPlaces(more.length, e.rows.extra).forEach((place, i) => {
    const start = top + row * (e.rows.hands + place.row);
    const room = width * (place.to - place.from);
    if (more[i] === codeLabel("Space") && room === width) return spaceBar(start);
    const [x, y, half] = [width * (place.from + place.to) / 2, start + row / 2, Math.min(r, (room - line) / 2)];
    ctx.beginPath();
    ctx.roundRect(x - half, y - half, half * 2, half * 2, half * 0.45);
    ctx.fillStyle = PALETTE.or;
    ctx.fill();
    ctx.stroke();
    letter(more[i]!, y, INK, half * 1.35, x, room);
  });
  e.columns.set(id, canvas);
  return canvas;
}

/** Partition qui défile, passage en boucle : le reste du morceau dans l'ombre. */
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

/** Où est le repère du joueur, en pixels, depuis la ligne de jeu et la ligne du bas de la portée. */
interface Marker { readonly dx: number; readonly dy: number }

/** Le repère du joueur : un anneau fin qui monte et descend avec ses doigts. Vert quand c'est juste, rouge sinon ; en improvisant, rien n'est faux : noir. */
function drawMarker(f: Frame, spelling: ReadonlyMap<number, Pitch>, previous: Marker | undefined, guide?: { readonly notes: readonly Stacked[] }): Marker {
  const { ctx, view, m, playX } = f;
  const { gap } = m;
  const { midi, blowing, right } = view.player;
  // Sur une note de l'accord, il se pose exactement sur elle.
  const shown = guide?.notes.find((n) => n.midi === midi);
  const pitch = shown?.pitch ?? spell(midi, spelling, view.timeline.score.song.fifths);
  // La moitié du chemin à chaque image : arrivé en 4 images, sans lire d'horloge.
  const toward = (from: number | undefined, to: number): number => (from === undefined || Math.abs(to - from) < 0.5 ? to : from + (to - from) * 0.55);
  const at: Marker = { dx: toward(previous?.dx, (shown?.dx ?? 0) * gap), dy: toward(previous?.dy, degreeY(staffDegree(pitch), gap)) };
  const x = playX + at.dx;
  const y = m.bottom + at.dy;
  const color = !blowing ? mix(PAPER, INK, 0.55) : right ? GOOD : view.chords ? INK : BAD;
  const r = gap * 1.05;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = gap * 0.24;
  ctx.stroke();

  // Ce que donnent les doigts, dans une étiquette.
  const name = frenchName(pitch);
  const size = Math.max(15, gap * 1.05);
  const width = letteringWidth(ctx, name, size) + size * 0.9;
  const height = size * 1.45;
  // Sur la partition fixe, l'étiquette monte en haut de la barre : à gauche, elle cacherait la note qu'on vient de jouer.
  const left = view.fixed ? playX - width / 2 : x - r - gap * 0.5 - width;
  const middle = view.fixed ? f.box.y + gap * 0.17 + height / 2 : y;
  ctx.beginPath();
  ctx.roundRect(left, middle - height / 2, width, height, height * 0.3);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = PALETTE.nacre;
  drawLettering(ctx, name, left + width / 2, middle + size * 0.36, size);
  return at;
}
