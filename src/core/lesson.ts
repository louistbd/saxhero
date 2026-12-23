/**
 * Le parcours du mode Apprendre, tiré du morceau lui-même : quelques notes nouvelles, la phrase qui s'en sert,
 * la suivante, puis tout le passage enchaîné au ralenti avec l'orchestre.
 */
import { compileScore, TICKS, type Score, type ScoreNote } from "./notation";
import type { Pitch } from "./pitch";

interface StepBase {
  /** Reste le même tant que la musique ne change pas : sert à garder les progrès. */
  readonly id: string;
}
/** Notes nouvelles : un exercice écrit pour elles, qui finit sans montrer les doigts. */
export interface NotesStep extends StepBase {
  readonly kind: "notes";
  readonly fresh: readonly Pitch[];
  readonly exercise: Score;
  /** À partir de cette note de l'exercice, on joue de mémoire. */
  readonly memoryFrom: number;
}
/** Une phrase du morceau, qui attend. Indices de notes, inclus. */
export interface PhraseStep extends StepBase {
  readonly kind: "phrase";
  readonly number: number;
  readonly from: number;
  readonly to: number;
}
/** Tout le passage, au ralenti, avec l'orchestre. */
export interface FlowStep extends StepBase {
  readonly kind: "enchainement";
  readonly fromMeasure: number;
  readonly toMeasure: number;
}
export type Step = NotesStep | PhraseStep | FlowStep;

export interface Chapter {
  readonly name: string;
  readonly steps: readonly Step[];
}

/** Une phrase : assez courte pour la garder en tête. */
const PHRASE_MIN = 4;
const PHRASE_MAX = 10;
const GROUP_MAX = 3;
/** Notes nouvelles dans une même phrase, au plus. */
const FRESH_MAX = 4;

/** Coupe une suite de notes en phrases, là où la musique respire, sans trop de notes nouvelles à la fois. */
export function splitPhrases(notes: readonly ScoreNote[], known: ReadonlySet<number> = new Set()): ScoreNote[][] {
  const phrases: ScoreNote[][] = [];
  const seen = new Set(known);
  let rest = [...notes];
  /** Temps entre le début d'une note et la suivante : silence et note longue comptent pareil. */
  const breath = (i: number): number => rest[i]!.tick - rest[i - 1]!.tick;
  /** Longueur du plus long début qui n'apporte pas trop de notes nouvelles. */
  const digestible = (): number => {
    const fresh = new Set<number>();
    const stop = rest.findIndex((n) => !seen.has(n.midi) && fresh.add(n.midi).size > FRESH_MAX);
    return stop < 0 ? Infinity : stop;
  };
  while (rest.length > PHRASE_MAX || (digestible() < Infinity && rest.length >= PHRASE_MIN * 2)) {
    let cut = PHRASE_MIN;
    // On ne laisse pas trois notes toutes seules à la fin.
    const last = Math.min(PHRASE_MAX, rest.length - PHRASE_MIN, Math.max(PHRASE_MIN, digestible()));
    for (let i = PHRASE_MIN; i <= last; i++) {
      if (breath(i) >= TICKS * 3) { cut = i; break; }
      if (breath(i) >= breath(cut)) cut = i;
    }
    phrases.push(rest.slice(0, cut));
    for (const n of rest.slice(0, cut)) seen.add(n.midi);
    rest = rest.slice(cut);
  }
  if (rest.length > 0) phrases.push(rest);
  return phrases;
}

/** Petits groupes de tailles voisines : 4 → 2 + 2, 5 → 3 + 2. */
export function groupNotes<T>(items: readonly T[]): T[][] {
  const count = Math.ceil(items.length / GROUP_MAX);
  const groups: T[][] = [];
  let at = 0;
  for (let i = 0; i < count; i++) {
    const size = Math.ceil((items.length - at) / (count - i));
    groups.push(items.slice(at, at + size));
    at += size;
  }
  return groups;
}

interface Named { readonly midi: number; readonly pitch: Pitch }

/** Suite d'exercice : chaque note nouvelle alterne avec une note déjà vue, puis tout se mélange de mémoire. */
export function drillNotes(fresh: readonly Named[], known: readonly Named[]): { notes: Named[]; memoryFrom: number } {
  const near = (n: Named): Named | undefined => known.reduce<Named | undefined>((best, k) => (!best || Math.abs(k.midi - n.midi) < Math.abs(best.midi - n.midi) ? k : best), undefined);
  const notes: Named[] = [];
  const add = (...list: Named[]): void => { for (const n of list) if (notes.at(-1)?.midi !== n.midi) notes.push(n); };
  fresh.forEach((n, i) => {
    const partner = fresh[i - 1] ?? near(n);
    add(n);
    if (partner) add(partner, n);
  });
  const memoryFrom = notes.length;
  // Toujours une ancienne note dans le lot, pour ne pas jouer deux notes en alternance.
  const old = near(fresh[0]!);
  const pool = old ? [...fresh, old] : [...fresh];
  add(...[...pool].reverse(), ...pool, ...[...pool].reverse());
  return { notes, memoryFrom };
}

const pitchText = (p: Pitch): string => `${p.step}${p.alter === 1 ? "#" : p.alter === -1 ? "b" : ""}${p.octave}`;

/** L'exercice écrit comme un petit morceau : des noires, quatre par mesure, sans orchestre. */
function exerciseScore(score: Score, notes: readonly Named[]): Score {
  const bars: string[] = [];
  for (let i = 0; i < notes.length; i += 4)
    bars.push(Array.from({ length: 4 }, (_, j) => (notes[i + j] ? `${pitchText(notes[i + j]!.pitch)}:4` : "r:4")).join(" "));
  const { arrangement: _a, horns: _h, leftHand: _l, ...song } = score.song;
  return compileScore({
    ...song, bpm: 72, beats: 4, beatUnit: 4, swing: 0.5, melody: bars.join(" | "),
    chords: bars.map(() => score.chords[0]!.symbol).join(" | "), arrangement: bars.map(() => "tacet").join(" | "),
    sections: [{ name: "Exercice", from: 1, to: bars.length }],
  });
}

export function buildLessons(score: Score): Chapter[] {
  const known = new Map<number, Named>();
  const learnt = new Set<string>();
  const chapters: Chapter[] = [];
  score.song.sections.forEach((section, index) => {
    const notes = score.notes.filter((n) => n.measure + 1 >= section.from && n.measure + 1 <= section.to);
    if (notes.length === 0) return;
    const steps: Step[] = [];
    let number = 0;
    for (const phrase of splitPhrases(notes, new Set(known.keys()))) {
      const tune = phrase.map((n) => n.midi).join("-");
      // Une phrase qui revient à l'identique est déjà sue.
      if (learnt.has(tune)) continue;
      learnt.add(tune);
      const fresh = phrase.filter((n, i) => !known.has(n.midi) && phrase.findIndex((o) => o.midi === n.midi) === i);
      for (const group of groupNotes(fresh)) {
        const { notes: drill, memoryFrom } = drillNotes(group, [...known.values()]);
        steps.push({ id: `notes:${group.map((n) => n.midi).join("-")}`, kind: "notes", fresh: group.map((n) => n.pitch), exercise: exerciseScore(score, drill), memoryFrom });
        for (const n of group) known.set(n.midi, n);
      }
      steps.push({ id: `phrase:${tune}`, kind: "phrase", number: ++number, from: phrase[0]!.index, to: phrase.at(-1)!.index });
    }
    steps.push({ id: `enchainement:${index}`, kind: "enchainement", fromMeasure: section.from, toMeasure: section.to });
    chapters.push({ name: section.name, steps });
  });
  return chapters;
}
