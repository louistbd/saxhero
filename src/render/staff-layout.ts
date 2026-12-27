/**
 * Gravure de la portée, sans dessin : positions, hampes, ligatures, liaisons, triolets.
 *
 * x : pixels depuis le début du morceau, proportionnels au temps. y : pixels depuis la ligne du bas
 * de la portée, vers le bas (donc négatifs au-dessus). `gap` est l'écart entre deux lignes.
 */
import { instrumentOf, usualFingering, type Instrument, type InstrumentId } from "../core/instruments";
import { VALVES, type Fingering, type Key } from "../core/keys";
import type { ChordNote } from "../core/chorus";
import { keyAlter, type Accidental, type NoteValue, type ScoreSymbol, type Timeline } from "../core/notation";
import { parsePitch, staffDegree } from "../core/pitch";
import type { Box } from "./types";

/** Degré de la ligne du bas (mi4) et de la ligne du milieu (si4). */
const BOTTOM_LINE = 30;
const MIDDLE_LINE = 34;
/** Demi-largeur d'une tête, en interlignes. */
export const HEAD = 0.59;
/** De la tête à sa hampe : une barre oblique est plus haute qu'une tête ronde. */
const stemFrom = (hidden: boolean): number => (hidden ? 0.9 : 0.17);
/** Une note à retrouver se pose sur la ligne du milieu. */
const UNKNOWN = parsePitch("B4");
const BEAM_STEP = 0.75;

export const degreeY = (degree: number, gap: number): number => ((BOTTOM_LINE - degree) * gap) / 2;

export interface Line { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number }

export interface Glyph {
  readonly symbol: ScoreSymbol;
  readonly x: number;
  readonly y: number;
  readonly degree: number;
  readonly up: boolean;
  /** Hampe, absente pour une ronde. */
  readonly stem: Line | undefined;
  /** Crochets à dessiner au bout de la hampe : 0 si ligature. */
  readonly flags: number;
  readonly accidental: Accidental | undefined;
}

export interface BeamGroup { readonly beams: readonly Line[]; readonly glyphs: readonly Glyph[]; readonly up: boolean }
export interface Tie { readonly from: Glyph; readonly to: Glyph; readonly above: boolean }
export interface Triplet { readonly x1: number; readonly x2: number; readonly y: number; readonly above: boolean; readonly bracket: boolean }
export interface Barline { readonly x: number; readonly measure: number; readonly final: boolean }

export interface StaffLayout {
  readonly glyphs: readonly Glyph[];
  readonly groups: readonly BeamGroup[];
  readonly ties: readonly Tie[];
  readonly triplets: readonly Triplet[];
  readonly barlines: readonly Barline[];
  /** Place disponible pour le nom et le schéma de chaque note, centrée sur elle. */
  readonly slots: readonly number[];
}

export const beamCount = (value: NoteValue): number => (value === 8 ? 1 : value === 16 ? 2 : value === 32 ? 3 : 0);

/** Lignes supplémentaires nécessaires à un degré. */
export function ledgerDegrees(degree: number): number[] {
  const lines: number[] = [];
  for (let d = BOTTOM_LINE - 2; d >= degree; d -= 2) lines.push(d);
  for (let d = BOTTOM_LINE + 10; d <= degree; d += 2) lines.push(d);
  return lines;
}

/** Largeur d'une altération, en interlignes. */
export const SIGN_WIDTH: Readonly<Record<Accidental, number>> = { flat: 0.9, natural: 0.67, sharp: 1 };
/** Hauteur d'une altération, en degrés, et place d'une colonne d'altérations. */
const SIGN_TALL = 6;
const SIGN_STEP = 1.1;
/** De combien se décale la plus haute de deux notes voisines. */
const ASIDE = 1.3;

/** Une note d'accord posée sur la portée, sans hampe. Les décalages sont en interlignes depuis l'abscisse de l'accord. */
export interface Stacked extends ChordNote {
  readonly degree: number;
  readonly dx: number;
  readonly accidental: Accidental | undefined;
  readonly accidentalDx: number;
}
/** Les notes d'un accord, de bas en haut, empilées comme sur une partition. `up` : à montrer une octave plus haut. */
export function stackChord(notes: readonly ChordNote[], fifths: number, up: 0 | 12): readonly Stacked[] {
  let last: { readonly degree: number; readonly dx: number } | undefined;
  const heads = notes.map(({ midi, pitch: low }) => {
    const pitch = up ? { ...low, octave: low.octave + 1 } : low;
    const degree = staffDegree(pitch);
    last = { degree, dx: last?.dx === 0 && degree - last.degree < 2 ? ASIDE : 0 };
    const accidental: Accidental | undefined = pitch.alter === keyAlter(fifths, pitch.step) ? undefined : pitch.alter === 1 ? "sharp" : pitch.alter === -1 ? "flat" : "natural";
    return { midi: midi + up, pitch, accidental, ...last };
  });
  /** Dans chaque colonne, l'altération la plus basse déjà posée. */
  const columns: number[] = [];
  const place = (degree: number): number => {
    const free = columns.findIndex((lowest) => lowest - degree >= SIGN_TALL);
    const column = free < 0 ? columns.length : free;
    columns[column] = degree;
    return column;
  };
  return heads.reverse().map((n) => ({ ...n, accidentalDx: n.accidental ? -(0.95 + SIGN_WIDTH[n.accidental] + SIGN_STEP * place(n.degree)) : 0 })).reverse();
}

/** Largeur libre autour de chaque abscisse : deux étiquettes centrées qui la respectent ne se touchent pas. */
export function labelSlots(xs: readonly number[]): number[] {
  return xs.map((x, i) => Math.min(
    i > 0 ? x - xs[i - 1]! : Infinity,
    i < xs.length - 1 ? xs[i + 1]! - x : Infinity,
  ));
}

/** `slashes` : les notes dont on ne montre que le rythme. */
export function layoutStaff(timeline: Timeline, pixelsPerSecond: number, gap: number, slashes?: ReadonlySet<number>): StaffLayout {
  const { score } = timeline;
  const hidden = (s: ScoreSymbol): boolean => s.note !== undefined && !!slashes?.has(s.note);
  const symbols = score.symbols.map((s): ScoreSymbol => (hidden(s) ? { ...s, pitch: UNKNOWN, accidental: undefined } : s));
  const xOf = (tick: number): number => timeline.seconds(tick) * pixelsPerSecond;
  const glyphs: Glyph[] = [];
  const groups: BeamGroup[] = [];

  for (let i = 0; i < symbols.length; ) {
    const first = symbols[i]!;
    let end = i + 1;
    if (first.beam !== undefined) while (symbols[end]?.beam === first.beam) end++;
    const members = symbols.slice(i, end);
    if (members.length > 1) {
      const group = layoutBeam(members, members.map((s) => xOf(s.tick)), gap, hidden);
      groups.push(group);
      glyphs.push(...group.glyphs);
    } else glyphs.push(layoutSingle(first, restX(first, timeline, xOf), gap, hidden(first)));
    i = end;
  }

  const ties: Tie[] = [];
  glyphs.forEach((from, i) => {
    const to = glyphs[i + 1];
    if (from.symbol.tiedToNext && to) ties.push({ from, to, above: !from.up });
  });

  const barlines: Barline[] = score.measures.map((m, i) => {
    const next = score.symbols.find((s) => s.tick >= m.tick);
    return { x: xOf(m.tick) - gap * (next?.accidental ? 2.5 : 1.5), measure: i, final: false };
  });
  barlines.push({ x: xOf(score.ticks) - gap * 0.5, measure: score.measures.length, final: true });

  return {
    glyphs, groups, ties, barlines,
    triplets: layoutTriplets(glyphs, groups, gap),
    slots: labelSlots(timeline.notes.map((n) => n.start * pixelsPerSecond)),
  };
}

/** Une pause qui remplit la mesure se place au milieu. Sur le papier, la mesure d'après peut être à la ligne : la sienne finit juste avant. */
function restX(s: ScoreSymbol, timeline: Timeline, xOf: (tick: number) => number): number {
  const m = timeline.score.measures[s.measure];
  if (s.kind === "rest" && m && s.ticks === m.ticks) return (xOf(m.tick) + xOf(m.tick + m.ticks - 1e-6)) / 2;
  return xOf(s.tick);
}

const stemX = (x: number, up: boolean, gap: number): number => x + (up ? 1 : -1) * (HEAD - 0.06) * gap;

function layoutSingle(symbol: ScoreSymbol, x: number, gap: number, hidden: boolean): Glyph {
  if (!symbol.pitch)
    return { symbol, x, y: -2 * gap, degree: MIDDLE_LINE, up: true, stem: undefined, flags: 0, accidental: undefined };
  const degree = staffDegree(symbol.pitch);
  const y = degreeY(degree, gap);
  const up = degree < MIDDLE_LINE || hidden;
  const sign = up ? -1 : 1;
  const sx = stemX(x, up, gap);
  // Hampe d'une octave, prolongée jusqu'à la ligne du milieu pour les notes très hautes ou basses.
  const natural = y + sign * 3.5 * gap;
  const tip = up ? Math.min(natural, -2 * gap) : Math.max(natural, -2 * gap);
  return {
    symbol, x, y, degree, up, flags: beamCount(symbol.value), accidental: symbol.accidental,
    stem: symbol.value === 1 ? undefined : { x1: sx, y1: y + sign * stemFrom(hidden) * gap, x2: sx, y2: tip },
  };
}

function layoutBeam(symbols: readonly ScoreSymbol[], xs: readonly number[], gap: number, hidden: (s: ScoreSymbol) => boolean): BeamGroup {
  const degrees = symbols.map((s) => staffDegree(s.pitch!));
  const low = Math.min(...degrees);
  const high = Math.max(...degrees);
  // À égalité, les hampes descendent. Celles des notes à retrouver montent : elles ne se retournent pas quand une plus grave se montre.
  const up = MIDDLE_LINE - low > high - MIDDLE_LINE - (symbols.some(hidden) ? 0.5 : 0);
  const sign = up ? -1 : 1;
  const ys = degrees.map((d) => degreeY(d, gap));
  const sx = xs.map((x) => stemX(x, up, gap));
  const levels = symbols.map((s) => beamCount(s.value));
  const depth = Math.max(...levels);

  // Inclinaison : la moitié de l'intervalle, au plus un interligne et 14 degrés.
  // À plat si une note intérieure dépasse les deux extrêmes.
  const firstY = ys[0]!;
  const lastY = ys.at(-1)!;
  const run = sx.at(-1)! - sx[0]!;
  const inner = ys.slice(1, -1).some((y) => sign * y > Math.max(sign * firstY, sign * lastY));
  const limit = Math.min(gap, run * 0.25);
  const rise = inner ? 0 : Math.min(limit, Math.max(-limit, (lastY - firstY) / 2));
  const slope = run > 0 ? rise / run : 0;

  // La ligature principale est assez loin pour que la plus courte hampe garde sa longueur.
  const shortest = (2.75 + BEAM_STEP * (depth - 1)) * gap;
  const offsets = ys.map((y, i) => y + sign * shortest - slope * (sx[i]! - sx[0]!));
  let base = up ? Math.min(...offsets) : Math.max(...offsets);
  // Les notes à lignes supplémentaires ramènent la ligature vers la portée.
  base = up ? Math.min(base, -2 * gap + Math.max(0, -rise)) : Math.max(base, -2 * gap - Math.min(0, rise));
  const beamY = (x: number): number => base + slope * (x - sx[0]!);

  const glyphs = symbols.map((symbol, i): Glyph => ({
    symbol, x: xs[i]!, y: ys[i]!, degree: degrees[i]!, up, flags: 0, accidental: symbol.accidental,
    stem: { x1: sx[i]!, y1: ys[i]! + sign * stemFrom(hidden(symbol)) * gap, x2: sx[i]!, y2: beamY(sx[i]!) },
  }));

  const beams: Line[] = [];
  for (let level = 1; level <= depth; level++) {
    const shift = -sign * BEAM_STEP * gap * (level - 1);
    const add = (a: number, b: number): void => {
      beams.push({ x1: a, y1: beamY(a) + shift, x2: b, y2: beamY(b) + shift });
    };
    for (let i = 0; i < symbols.length; i++) {
      if (levels[i]! < level) continue;
      let j = i;
      while (j + 1 < symbols.length && levels[j + 1]! >= level) j++;
      if (j > i) add(sx[i]!, sx[j]!);
      else if (i > 0) add(sx[i]! - 1.1 * gap, sx[i]!); // croc vers la note précédente
      else add(sx[i]!, sx[i]! + 1.1 * gap);
      i = j;
    }
  }
  return { beams, glyphs, up };
}

function layoutTriplets(glyphs: readonly Glyph[], groups: readonly BeamGroup[], gap: number): Triplet[] {
  const triplets: Triplet[] = [];
  let open: Glyph[] = [];
  let ticks = 0;
  for (const g of glyphs) {
    if (!g.symbol.triplet) { open = []; ticks = 0; continue; }
    open.push(g);
    ticks += g.symbol.ticks;
    // Un triolet se ferme dès qu'il retombe sur une division binaire.
    if (Math.abs(ticks / 24 - Math.round(ticks / 24)) > 1e-6) continue;
    const notes = open.filter((o) => o.symbol.kind === "note");
    const above = notes.length === 0 || notes.filter((o) => o.up).length * 2 >= notes.length;
    const edges = open.flatMap((o) => [o.y, o.stem?.y2 ?? o.y]);
    const y = above ? Math.min(...edges, -4 * gap) - 1.1 * gap : Math.max(...edges, 0) + 1.1 * gap;
    const members = open;
    triplets.push({
      x1: open[0]!.x - HEAD * gap, x2: open.at(-1)!.x + HEAD * gap, y, above,
      bracket: !groups.some((b) => members.every((o) => b.glyphs.includes(o))),
    });
    open = [];
    ticks = 0;
  }
  return triplets;
}

/** Répartition verticale de la bande de papier. */
export interface StaffMetrics {
  readonly gap: number;
  /** Ordonnée de la ligne du bas. */
  readonly bottom: number;
  /** Ligne de base des noms, et leur taille ; 0 : pas de noms. */
  readonly nameY: number;
  readonly nameSize: number;
  /** Haut des colonnes de doigts, et hauteur d'une rangée ; 0 : pas de doigts. */
  readonly fingersY: number;
  readonly row: number;
  readonly rows: number;
}

/** Rangées des doigts sous chaque note : les six du sax, avec un petit vide entre les mains, ou les trois pistons. */
export const HANDS_ROWS: Readonly<Record<InstrumentId, number>> = { sax: 6.35, trompette: 3 };
/** Hauteur d'une rangée et des noms, en interlignes. */
const ROW = 1.12;
const NAME = 1.6;
/** Vide au-dessus des noms, dans leur propre place. */
const NAME_AIR = 0.35;

/** Ce que demande un morceau : la place autour de la portée, en interlignes, et les rangées de ses colonnes de doigts. */
export interface StaffReach {
  readonly above: number;
  /** Au-dessus, avec une étiquette en haut de la page qui ne couvre jamais la note la plus aiguë. */
  readonly aboveWithLabel: number;
  readonly below: number;
  /** Rangée de l'octave, si le morceau s'en sert, puis rangées des doigts, puis des touches en plus. */
  readonly octave: 0 | 1;
  readonly hands: number;
  readonly extra: number;
}
const ROWED: ReadonlySet<Key> = new Set<Key>(["g1", "g2", "g3", "d1", "d2", "d3", "bis", "octave", ...VALVES]);
/** Les touches sans rangée à elles, et il les faut toutes : les petites clés du sax, ou les lèvres de la trompette. */
export const extraKeys = (keys: Fingering): readonly Key[] => [...keys].filter((k) => !ROWED.has(k));
/** Au-delà de deux rangées, elles se serrent côte à côte : la portée ne rapetisse pas davantage. */
const MOST_EXTRA = 2;

/** Où se met chacune : une par rangée, ou côte à côte s'il en manque. `from` et `to` : de 0 à 1 dans la largeur de la colonne. */
export function extraPlaces(count: number, rows: number): { readonly row: number; readonly from: number; readonly to: number }[] {
  const across = Math.ceil(count / Math.max(1, rows));
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / across);
    const beside = Math.min(across, count - row * across);
    const at = i - row * across;
    return { row, from: at / beside, to: (at + 1) / beside };
  });
}

type Room = Pick<StaffReach, "above" | "aboveWithLabel" | "below">;
const rooms = new WeakMap<Timeline, Room>();
/** Demandé à chaque image : on garde le dernier calcul de chaque morceau. */
const reaches = new WeakMap<Timeline, { readonly fingerings: Instrument["fingerings"]; readonly breath: boolean; readonly reach: StaffReach }>();

/** `instrument` : avec les doigtés à montrer. `breath` : une note sans aucun doigt montre la touche du souffle. */
export function staffReach(timeline: Timeline, instrument: Instrument = instrumentOf(timeline.score.song), breath = false): StaffReach {
  const { fingerings } = instrument;
  const known = reaches.get(timeline);
  if (known?.fingerings === fingerings && known.breath === breath) return known.reach;
  const columns = [...new Set(timeline.notes.map((n) => n.midi))].map((midi) => usualFingering(instrument, midi));
  const reach: StaffReach = {
    ...roomFor(timeline), hands: HANDS_ROWS[instrument.id], octave: columns.some((keys) => keys.has("octave")) ? 1 : 0,
    extra: Math.min(MOST_EXTRA, Math.max(0, ...columns.map((keys) => (breath && keys.size === 0 ? 1 : extraKeys(keys).length)))),
  };
  reaches.set(timeline, { fingerings, breath, reach });
  return reach;
}
/** Calculé une fois par morceau : la gravure entière est passée en revue. */
function roomFor(timeline: Timeline): Room {
  const known = rooms.get(timeline);
  if (known) return known;
  const degrees = timeline.score.notes.map((n) => staffDegree(n.pitch));
  // Hampes, ligatures et chiffres de triolet, en interlignes sous la ligne du bas, à une vitesse de défilement ordinaire.
  const { glyphs, triplets } = layoutStaff(timeline, 14, 1);
  const marks = [...glyphs.flatMap(({ stem }) => (stem ? [stem.y1, stem.y2] : [])), ...triplets.flatMap((t) => [t.y - 0.65, t.y + 0.65])];
  const highest = (Math.max(...degrees) - BOTTOM_LINE - 8) / 2;
  const above = Math.max(1.6, highest + 1.3, -4 - Math.min(...marks) + 0.15);
  const room: Room = {
    above, aboveWithLabel: Math.max(above, highest + 2.55),
    below: Math.max(1.3, (BOTTOM_LINE - Math.min(...degrees)) / 2 + 1.1, Math.max(...marks) - NAME_AIR + 0.15),
  };
  rooms.set(timeline, room);
  return room;
}

/** `most` : plus grand interligne permis. */
export function staffMetrics(box: Box, reach: StaffReach, showNames: boolean, showFingerings: boolean, most = 34): StaffMetrics {
  const names = showNames ? NAME : 0;
  const rows = showFingerings ? reach.hands + reach.octave + reach.extra : 0;
  const fingers = rows ? rows * ROW + 0.4 : 0;
  const units = reach.above + 4 + reach.below + names + fingers + 0.3;
  const gap = Math.min(most, box.height / units);
  const top = box.y + (box.height - gap * units) / 2;
  const bottom = top + gap * (reach.above + 4);
  const nameY = bottom + gap * (reach.below + names * 0.82);
  return {
    gap, bottom, nameY, nameSize: gap * names * 0.86,
    fingersY: bottom + gap * (reach.below + names + 0.3), row: rows ? gap * ROW : 0, rows,
  };
}
