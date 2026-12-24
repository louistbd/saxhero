/**
 * Partition fixe : les mesures se rangent en lignes qui ne bougent pas, et c'est la barre jaune qui avance.
 * Derrière elle, la ligne d'après s'écrit en gris à la place de ce qui est joué, une mesure à la fois :
 * il reste toujours de quoi lire en avance, même au bout de la ligne.
 */
import type { Timeline } from "../core/notation";

/** Écart entre deux notes voisines, en interlignes : à l'aise, et un peu serré pour garder deux mesures par ligne. */
const ROOMY = 2.3;
const TIGHT = 2;
/** Interlignes par seconde, pour que les notes longues gardent de l'air. */
const SLOWEST = 7;
/** Secondes : ce qui est joué reste à l'écran le temps de voir le résultat, puis la suite apparaît. */
const LINGER = 0.4;
const APPEAR = 0.3;
/** Papier posé sur la ligne d'après, tant que la barre n'y est pas. */
const VEIL = 0.6;

/** Toutes les durées sont en secondes. */
export interface Page {
  readonly pixelsPerSecond: number;
  readonly bar: number;
  /** Un temps : la ligne d'après s'éclaircit pendant le dernier de la ligne. */
  readonly beat: number;
  /** Ce qui se remplace d'un coup : une mesure, ou une part de mesure quand la ligne n'en a qu'une. */
  readonly cell: number;
  readonly line: number;
}

/** Durée d'une mesure, et sa largeur en interlignes si deux notes voisines sont écartées de `space`. */
function measure({ score, notes, speed, seconds }: Timeline, space: number): { bar: number; width: number } {
  const bar = seconds(score.measures[1]?.tick ?? score.ticks);
  const nearest = notes.reduce((g, n, i) => (i ? Math.min(g, n.start - notes[i - 1]!.start) : g), bar);
  return { bar, width: bar * Math.max(SLOWEST * speed, space / nearest) };
}

/** Interlignes qu'il faut pour deux mesures : avec une seule par ligne, la barre sauterait sans arrêt. */
export const twoBars = (timeline: Timeline): number => 2 * measure(timeline, TIGHT).width;

/** `width` : de la première note d'une ligne à la place qu'aurait la première de la suivante, en pixels. */
export function pageFor(timeline: Timeline, width: number, gap: number): Page {
  const { beats, beatUnit } = timeline.score.song;
  const fit = (space: number): number => Math.floor(width / gap / measure(timeline, space).width + 1e-6);
  const bars = Math.max(1, fit(ROOMY), Math.min(2, fit(TIGHT)));
  const { bar } = measure(timeline, ROOMY);
  const pulses = beatUnit === 8 ? beats / 3 : beats;
  const line = bars * bar;
  return { pixelsPerSecond: width / line, bar, beat: bar / pulses, cell: bars > 1 ? bar : bar / (pulses % 2 === 0 ? 2 : pulses), line };
}

export interface PageCell {
  /** Ligne montrée à cet endroit, depuis 0. */
  readonly line: number;
  /** Papier posé dessus : 0, encre pleine ; 1, invisible. */
  readonly veil: number;
}
export interface PageView {
  /** Ligne où se trouve la barre. */
  readonly line: number;
  /** De 0 à 1 pendant le dernier temps : la barre va sauter à la ligne. */
  readonly near: number;
  readonly cells: readonly PageCell[];
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

/** Ce que montre la page à un instant compté depuis sa première mesure. `last` : la dernière ligne, qui reste à l'écran. */
export function pageAt({ beat, cell, line }: Page, time: number, last: number): PageView {
  const now = Math.min(last, Math.max(0, Math.floor(time / line + 1e-9)));
  const near = now < last ? clamp((time - (now + 1) * line) / beat + 1) : 0;
  const linger = Math.min(LINGER, cell / 2);
  const cells = Array.from({ length: Math.round(line / cell) }, (_, i): PageCell => {
    const since = time - (i + 1) * cell - linger;
    const shown = Math.min(last, Math.max(0, Math.floor(since / line) + 1));
    if (shown === 0) return { line: 0, veil: 0 };
    const seen = clamp((since - (shown - 1) * line) / APPEAR);
    return { line: shown, veil: 1 - (1 - (shown > now ? VEIL * (1 - near) : 0)) * seen };
  });
  return { line: now, near, cells };
}
