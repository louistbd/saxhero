/**
 * La partition à imprimer : quatre mesures par ligne, une nouvelle ligne pour chaque partie du morceau, et des notes espacées
 * d'après leur durée, comme sur une page gravée. Le balancement s'entend, il ne s'écrit pas. Tout est en interlignes.
 */
import { TICKS, type Score, type ScoreSymbol, type Timeline } from "../core/notation";

const PER_LINE = 4;
/** De quoi séparer deux notes voisines, avec leurs doigtés dessous. Plus serrée, la ligne se coupe en deux. */
const TIGHTEST = 1.75;
/** Une croche compte pour 1. Huit fois plus longue, une ronde prend trois fois et demie sa place. */
const EIGHTH = TICKS / 2;
const SPREAD = 0.6;
const LEAST = 0.6;
/** En plus de la note : avant une altération, avant une barre de mesure. Et des mesures vides réunies. */
const SIGN = 0.4;
const BARLINE = 1.1;
const SILENCE = 6;
/** Une ligne courte s'étire si elle est déjà presque pleine. Sans ligne pleine dans le morceau, la place d'une croche. */
const NEARLY = 0.72;
const ORDINARY = 3.6;
/** Du papier vide entre deux lignes du ruban : rien ne passe de l'une à l'autre. */
const BETWEEN = 20;

/** Une case de la ligne : une mesure, ou plusieurs mesures vides réunies en un seul silence. */
export interface PaperBar {
  /** Sa première mesure, à partir de 0. */
  readonly measure: number;
  readonly count: number;
  /** Sa première note, depuis le début de la ligne. */
  readonly x: number;
}
export interface PaperLine {
  /** Le nom de la partie qui commence ici. */
  readonly section: string | undefined;
  readonly bars: readonly PaperBar[];
  /** Où elle commence sur le ruban, et sa longueur. */
  readonly from: number;
  readonly end: number;
}
export interface Paper {
  readonly lines: readonly PaperLine[];
  /** Le morceau sur un long ruban, une ligne après l'autre : une « seconde » y vaut un interligne. */
  readonly timeline: Timeline;
}

interface Piece { readonly tick: number; readonly ticks: number; readonly width: number }
interface Cell {
  readonly measure: number;
  readonly count: number;
  readonly pieces: readonly Piece[];
  /** Le plus petit écart entre deux de ses notes. */
  readonly nearest: number;
}
const widthOf = (cells: readonly Cell[]): number => cells.reduce((w, c) => w + c.pieces.reduce((sum, p) => sum + p.width, 0), 0);
const nearestOf = (cells: readonly Cell[]): number => Math.min(...cells.map((c) => c.nearest));

/** Les cases d'une partie du morceau. Deux mesures vides de suite, ou plus, n'en font qu'une. */
function cellsOf(score: Score, bySymbol: readonly (readonly ScoreSymbol[])[], from: number, to: number): Cell[] {
  const cells: Cell[] = [];
  for (let i = from; i < to;) {
    let after = i;
    while (after < to && bySymbol[after]!.every((s) => s.kind === "rest")) after++;
    const { tick, ticks } = score.measures[i]!;
    if (after - i > 1) {
      const last = score.measures[after - 1]!;
      cells.push({ measure: i, count: after - i, nearest: Infinity, pieces: [{ tick, ticks: last.tick + last.ticks - tick, width: SILENCE }] });
      i = after;
      continue;
    }
    const symbols = bySymbol[i]!;
    const pieces = symbols.map((s, k): Piece => {
      const next = symbols[k + 1] ?? bySymbol[i + 1]?.[0];
      const width = Math.max(LEAST, (s.ticks / EIGHTH) ** SPREAD) + (next?.accidental ? SIGN : 0) + (k === symbols.length - 1 ? BARLINE : 0);
      return { tick: s.tick, ticks: s.ticks, width };
    });
    cells.push({ measure: i, count: 1, nearest: Math.min(...pieces.map((p) => p.width)), pieces: pieces.length ? pieces : [{ tick, ticks, width: 1 + BARLINE }] });
    i++;
  }
  return cells;
}

/** Des lignes de quatre cases. Une seule qui resterait rejoint la dernière, et une ligne trop serrée se coupe en deux. */
function rowsOf(cells: readonly Cell[], width: number): (readonly Cell[])[] {
  const split = (row: readonly Cell[]): (readonly Cell[])[] => {
    if (row.length === 1 || (width / widthOf(row)) * nearestOf(row) >= TIGHTEST) return [row];
    const half = Math.ceil(row.length / 2);
    return [row.slice(0, half), row.slice(half)].flatMap(split);
  };
  const rows: (readonly Cell[])[] = [];
  for (let i = 0; i < cells.length;) {
    const left = cells.length - i;
    const take = left === PER_LINE + 1 ? left : Math.min(PER_LINE, left);
    rows.push(...split(cells.slice(i, i + take)));
    i += take;
  }
  return rows;
}

/** `room` : de la première note d'une ligne à sa dernière barre. La première ligne en a moins : elle porte le chiffrage. */
export function layPaper(score: Score, room: { readonly first: number; readonly others: number }): Paper {
  const { measures, song } = score;
  const bySymbol = measures.map((_, i) => score.symbols.filter((s) => s.measure === i));
  const names = new Map(song.sections.map((s) => [s.from - 1, s.name]));
  const starts = [...new Set([0, ...names.keys()])].filter((i) => i >= 0 && i < measures.length).sort((a, b) => a - b);
  const least = Math.min(room.first, room.others);
  const rows = starts.flatMap((from, k) => rowsOf(cellsOf(score, bySymbol, from, starts[k + 1] ?? measures.length), least));

  const roomOf = (i: number): number => (i ? room.others : room.first);
  const full = rows.flatMap((row, i) => (row.length > 2 ? [roomOf(i) / widthOf(row)] : [])).sort((a, b) => a - b);
  const usual = full[full.length >> 1] ?? ORDINARY;

  const placed: { readonly tick: number; readonly ticks: number; readonly x: number; readonly width: number }[] = [];
  let from = 0;
  const lines = rows.map((row, i): PaperLine => {
    const [width, natural] = [roomOf(i), widthOf(row)];
    const most = width / natural;
    const unit = row.length > 2 || natural * usual > width * NEARLY ? most : Math.min(most, Math.max(usual, TIGHTEST / nearestOf(row)));
    let x = 0;
    const bars = row.map(({ measure, count, pieces }): PaperBar => {
      const start = x;
      for (const p of pieces) {
        placed.push({ tick: p.tick, ticks: p.ticks, x: from + x, width: p.width * unit });
        x += p.width * unit;
      }
      return { measure, count, x: start };
    });
    const line = { section: names.get(row[0]!.measure), bars, from, end: x };
    from += x + BETWEEN;
    return line;
  });

  /** Où tombe un instant du morceau. Juste avant une barre de fin de ligne, on est encore sur cette ligne. */
  const place = (tick: number): number => {
    let [low, high] = [0, placed.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (placed[middle]!.tick <= tick) low = middle; else high = middle - 1;
    }
    const p = placed[low]!;
    return p.x + (Math.min(tick - p.tick, p.ticks) / p.ticks) * p.width;
  };
  const merged = new Set(rows.flat().flatMap((c) => (c.count > 1 ? Array.from({ length: c.count }, (_, i) => c.measure + i) : [])));
  return {
    lines,
    timeline: {
      score: { ...score, symbols: score.symbols.filter((s) => !merged.has(s.measure)) },
      speed: 1, seconds: place, beat: () => 0, duration: place(score.ticks),
      notes: score.notes.map((n) => ({ index: n.index, midi: n.midi, start: place(n.tick), end: place(n.tick + n.ticks - 1e-6) })),
    },
  };
}

/** Les lignes peuvent se réduire un peu. Au-delà, la portée deviendrait plus petite que sur une partition du commerce. */
const SIZES = [1, 0.97, 0.94, 0.91, 0.88];

export interface PageRoom {
  readonly height: number;
  readonly between: number;
  /** Ce que prennent le titre et le bas de page à cette taille. Plus étroits, leurs textes passent parfois sur deux lignes. */
  around(scale: number): { readonly header: number; readonly footer: number };
}

/** Un peu plus petit, si cela évite une page de plus. Une ligne ne se coupe jamais en deux, et le bas de page ne reste pas seul. */
export function fitPages(heights: readonly number[], page: PageRoom): { readonly scale: number; readonly pages: number } {
  const all = SIZES.map((scale) => {
    const { header, footer } = page.around(scale);
    let [pages, y] = [1, header];
    for (const h of heights) {
      if (y + h * scale > page.height) [pages, y] = [pages + 1, 0];
      y += h * scale + page.between;
    }
    return { scale, pages: y + footer > page.height ? pages + 1 : pages };
  });
  const fewest = Math.min(...all.map((s) => s.pages));
  return all.find((s) => s.pages === fewest)!;
}
