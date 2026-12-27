/**
 * Ce qu'un morceau demande au joueur, à la vraie vitesse. Les étoiles et l'ordre de l'accueil en viennent.
 * L'échelle est calée sur les onze premiers morceaux, dont la difficulté a été validée en jouant.
 */
import { INSTRUMENTS, instrumentOf, usualFingering, VALVES_ONLY } from "./instruments";
import { compileScore, makeTimeline, TICKS, type Level, type SongSource } from "./notation";

export interface Facts {
  readonly effort: number;
  /** Durée à la vraie vitesse, en secondes. */
  readonly seconds: number;
}

/** Secondes sur lesquelles on compte les clés qui bougent, pour trouver les passages chargés. */
const WINDOW = 2;

function measure(song: SongSource): Facts {
  const score = compileScore(song);
  const { notes, duration } = makeTimeline(score, 1);
  const span = Math.max(1, notes.at(-1)!.end - notes[0]!.start);
  // À la trompette, chaque note se souffle : une touche de plus que les pistons.
  const [played, breath] = instrumentOf(song).id === "trompette" ? [VALVES_ONLY, 1] : [INSTRUMENTS.sax, 0];
  const keys = notes.map((n) => usualFingering(played, n.midi));
  /** Touches à enfoncer ou à lâcher pour arriver sur chaque note. */
  const moves = keys.map((now, i) => {
    const before = keys[i - 1] ?? now;
    return breath + [...now].filter((k) => !before.has(k)).length + [...before].filter((k) => !now.has(k)).length;
  });
  let to = 1;
  let inside = 0;
  const busy = notes.slice(1).map(({ start }, i) => {
    for (; to < notes.length && notes[to]!.start < start + WINDOW; to++) inside += moves[to]!;
    const now = inside / WINDOW;
    inside -= moves[i + 1]!;
    return now;
  }).sort((a, b) => a - b);
  // Une croche entre deux temps compte peu ; une double croche ou un triolet, beaucoup plus.
  const offbeat = score.notes.reduce((sum, { tick }) => sum + (tick % TICKS === 0 ? 0 : tick % TICKS === TICKS / 2 ? 0.35 : 1), 0);
  const effort = (2 * notes.length + moves.reduce((a, b) => a + b, 0) + 4 * offbeat) / span
    + (busy[Math.floor(busy.length * 0.9)] ?? 0)
    + new Set(notes.map((n) => n.midi)).size / 4;
  return { effort, seconds: duration };
}

const known = new WeakMap<SongSource, Facts>();
/** L'effort et la durée d'un morceau. Retenus : l'accueil les redemande pour tous les morceaux à chaque ouverture. */
export function factsOf(song: SongSource): Facts {
  let facts = known.get(song);
  if (!facts) known.set(song, (facts = measure(song)));
  return facts;
}
export const effortOf = (song: SongSource): number => factsOf(song).effort;

export const levelFor = (effort: number): Level => (effort < 16.25 ? "Facile" : effort < 26.3 ? "Moyen" : "Difficile");
