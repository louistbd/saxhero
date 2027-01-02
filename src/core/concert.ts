/**
 * Le concert : trois morceaux d'affilée, tirés au sort pour le joueur, et un rappel si le public en redemande.
 * Le programme se construit comme sur scène : un bon tempo pour commencer, une ballade, le plus vif pour finir, et un air célèbre en rappel.
 */
import type { SongSource } from "./notation";
import { PASSED, STOPS } from "./tour";

type Level = SongSource["level"];
type Listed = Pick<SongSource, "id" | "level" | "bpm" | "genre">;
type Random = () => number;
type RankOf = (songId: string) => number | undefined;

export const LEVELS: readonly Level[] = ["Facile", "Moyen", "Difficile"];

export interface Program {
  readonly level: Level;
  /** La ville où l'on joue, une de celles de la tournée : elle sert de décor. */
  readonly city: string;
  readonly songs: readonly string[];
  readonly encore: string;
}
export interface Played { readonly id: string; readonly pearls: number; readonly points: number }
export interface Concert {
  readonly program: Program;
  /** Dans l'ordre : les morceaux du programme, puis le rappel. */
  readonly played: readonly Played[];
}

const NEEDED = 4;
/** `before` : le programme à remplacer. Le nouveau ne lui reprend rien. */
export function makeProgram(all: readonly Listed[], famous: readonly string[], level: Level, random: Random, before?: Program): Program {
  const old = before ? [...before.songs, before.encore] : [];
  const any = (list: readonly Listed[]): Listed => list[Math.floor(random() * list.length)]!;
  const fresh = all.filter((s) => !old.includes(s.id));
  const pool = [fresh.filter((s) => s.level === level && s.genre === "jazz"), fresh.filter((s) => s.level === level), fresh].find((p) => p.length >= NEEDED) ?? all;
  const known = pool.filter((s) => famous.includes(s.id));
  const encore = any(known.length > 0 ? known : pool);
  const rest = pool.filter((s) => s !== encore).sort((a, b) => a.bpm - b.bpm);
  // Trois tiers, du plus lent au plus vif : la ballade, l'ouverture, le final.
  const third = (n: number): Listed => any(rest.slice(Math.floor((rest.length * n) / 3), Math.floor((rest.length * (n + 1)) / 3)));
  const cities = STOPS.filter((s) => s.id !== before?.city);
  return { level, city: cities[Math.floor(random() * cities.length)]!.id, songs: [third(1).id, third(0).id, third(2).id], encore: encore.id };
}

/** Morceaux au rang B qu'il faut à un niveau pour se voir proposer le suivant. */
const READY = 3;
const GOOD = 3;
export function startLevel(all: readonly Listed[], rankOf: RankOf): Level {
  const ready = (level: Level): boolean => all.filter((s) => s.level === level && (rankOf(s.id) ?? -1) >= GOOD).length >= READY;
  return ready("Moyen") ? "Difficile" : ready("Facile") ? "Moyen" : "Facile";
}

const mean = (c: Concert): number => c.played.reduce((sum, p) => sum + p.pearls, 0) / c.played.length;

/** Le public demande le rappel, qui n'est pas encore joué. */
export const encoreAsked = (c: Concert): boolean => c.played.length === c.program.songs.length && mean(c) >= PASSED;
/** Ce qui reste à jouer maintenant. Rien : le concert est fini. */
export const nextSong = (c: Concert): string | undefined => c.program.songs[c.played.length] ?? (encoreAsked(c) ? c.program.encore : undefined);
export const over = (c: Concert): boolean => nextSong(c) === undefined;
/** Le morceau qu'on attendait vient d'être joué. */
export const add = (c: Concert, pearls: number, points: number): Concert => ({ ...c, played: [...c.played, { id: nextSong(c)!, pearls, points }] });
/** Le rang d'un concert entier, rappel compris, de 0 (E) à 5 (S). */
export const concertRank = (c: Concert): number | undefined => (c.played.length > c.program.songs.length ? Math.floor(mean(c)) : undefined);

const LETTERS = ["E", "D", "C", "B", "A", "S"] as const;
/** Où en est le concert, en une phrase. */
export function concertGoal(c: Concert): string {
  const left = c.program.songs.length - c.played.length;
  const points = `${c.played.reduce((sum, p) => sum + p.points, 0).toLocaleString("fr-FR")} points`;
  const rank = concertRank(c);
  if (rank !== undefined) return `Quel concert ! ${points}, rang ${LETTERS[rank]} de moyenne.`;
  if (encoreAsked(c)) return "Le public en redemande ! Joue-lui le rappel.";
  if (left === 0) return `${points}. Rang C de moyenne pour un rappel, la prochaine fois.`;
  if (c.played.length > 0) return left === 1 ? "Encore un morceau." : "Encore deux morceaux.";
  return "Rang C de moyenne, et le public demande un rappel.";
}
