/**
 * Notation : un morceau est écrit en texte, compilé en partition, puis en temps réel.
 *
 * Mélodie en notes ÉCRITES pour l'instrument du joueur, mesures séparées par « | » :
 *   F4:4    noire        C5:2.  blanche pointée     A4:8t  croche de triolet
 *   r:8     demi-soupir  C5:1~  liée à la suivante  (1, 2, 4, 8, 16, 32)
 * Accords en notes RÉELLES (piano, basse), une case par mesure : « Ab Db7 | Bbm7 ».
 */
import type { InstrumentId } from "./instruments";
import { parsePitch, pitchToMidi, type Alter, type Pitch, type Step } from "./pitch";
import { rateOf, rulerOf, type Recording, type Ruler } from "./recording";
import type { Tune } from "./tune";

/** Résolution : tics par noire. Divisible par 3 (triolets) et par 16. */
export const TICKS = 48;

export type Level = "Facile" | "Moyen" | "Difficile";

export interface Section {
  readonly name: string;
  /** Première et dernière mesure, à partir de 1, incluses. */
  readonly from: number;
  readonly to: number;
}

export interface SongSource {
  readonly id: string;
  readonly title: string;
  /** Pour quel instrument il est écrit. Rien : le sax alto. `songFor` passe de l'un à l'autre. */
  readonly instrument?: InstrumentId;
  /** De la note écrite à la note entendue, en demi-tons, pour un vrai saxophone qui n'est pas un alto. */
  readonly transposition?: number;
  /** Auteur et date, tels qu'affichés. */
  readonly credit: string;
  readonly level: Level;
  /** L'ambiance en deux ou trois mots, affichée au choix du morceau. */
  readonly mood: string;
  /** Mesures à faire entendre au choix du morceau, bornes comprises. */
  readonly preview: { readonly from: number; readonly to: number };
  /** Difficulté en force d'anche. */
  readonly reed: "2" | "2½" | "3";
  /** Noires par minute. */
  readonly bpm: number;
  readonly beats: number;
  readonly beatUnit: 2 | 4 | 8;
  /** Place de la deuxième croche dans le temps : 0,5 = droit, 0,667 = ternaire. */
  readonly swing: number;
  /** Armure ÉCRITE : nombre de quintes, positif pour les dièses. */
  readonly fifths: number;
  readonly melody: string;
  /**
   * En duo : l'air, écrit comme `melody`, et la voix de l'autre musicien, qui le joue pendant que le joueur tient la deuxième voix (voir `duo.ts`).
   * Sans voix, l'air est déjà dans la musique du joueur.
   */
  readonly lead?: { readonly melody: string; readonly voice?: string };
  readonly chords: string;
  readonly sections: readonly Section[];
  /** Style d'accompagnement. */
  readonly style: "nouvelle-orleans" | "swing" | "manouche" | "bossa" | "ragtime" | "soul" | "funk" | "house";
  /** Le joueur a choisi un autre orchestre que celui du morceau (voir `cover.ts`). */
  readonly cover?: true;
  /** Famille du morceau, pour le filtre de l'accueil. */
  readonly genre?: "jazz";
  /** Grands saxophonistes qui l'ont enregistré, pour les filtres de l'accueil. */
  readonly playedBy?: readonly ("Charlie Parker" | "John Coltrane")[];
  /** Une consigne par mesure pour l'orchestre, séparées par « | » (voir `src/audio/band.ts`). */
  readonly arrangement?: string;
  /** Contre-chant des cuivres, en notes RÉELLES, une case par mesure. Accords entre crochets. */
  readonly horns?: string;
  /** Main gauche du piano écrite, en notes RÉELLES. Remplace la basse et le piano inventés. */
  readonly leftHand?: string;
  /** Morceau créé dans le jeu : l'air d'origine, pour le retoucher ou l'envoyer. */
  readonly tune?: Tune;
  /** La musique du joueur : elle remplace l'orchestre, et la partition suit ses temps. */
  readonly recording?: Recording;
  /** Sa musique baisse celui qui joue l'air, pour que le joueur prenne sa place (voir `hush.ts`). */
  readonly hush?: true;
}

export type NoteValue = 1 | 2 | 4 | 8 | 16 | 32;
export type Accidental = "sharp" | "flat" | "natural";

/** Un signe écrit sur la portée : note ou silence. Une note liée fait plusieurs signes. */
export interface ScoreSymbol {
  readonly kind: "note" | "rest";
  readonly tick: number;
  readonly ticks: number;
  readonly value: NoteValue;
  readonly dotted: boolean;
  readonly triplet: boolean;
  /** Mesure, à partir de 0. */
  readonly measure: number;
  readonly pitch?: Pitch;
  /** Altération à dessiner, armure et mesure prises en compte. */
  readonly accidental?: Accidental;
  /** Numéro de la ligature : les signes de même numéro sont reliés. */
  readonly beam?: number;
  readonly tiedToNext: boolean;
  /** Indice de la note à jouer dans `Score.notes`. */
  readonly note?: number;
}

/** Une note à jouer (les liaisons sont réunies). */
export interface ScoreNote {
  readonly index: number;
  readonly midi: number;
  readonly pitch: Pitch;
  readonly tick: number;
  readonly ticks: number;
  readonly measure: number;
}

export interface ScoreChord {
  readonly symbol: string;
  readonly tick: number;
  readonly ticks: number;
}

export interface ScoreMeasure {
  readonly tick: number;
  readonly ticks: number;
}

export interface Score {
  readonly song: SongSource;
  readonly symbols: readonly ScoreSymbol[];
  readonly notes: readonly ScoreNote[];
  readonly chords: readonly ScoreChord[];
  readonly measures: readonly ScoreMeasure[];
  readonly ticks: number;
}

const SHARPS: readonly Step[] = ["F", "C", "G", "D", "A", "E", "B"];

/** Altération donnée par l'armure à un degré. */
export function keyAlter(fifths: number, step: Step): Alter {
  if (fifths > 0 && SHARPS.slice(0, fifths).includes(step)) return 1;
  if (fifths < 0 && SHARPS.slice(7 + fifths).includes(step)) return -1;
  return 0;
}

const ACCIDENTAL: Record<Alter, Accidental> = { [-1]: "flat", 0: "natural", 1: "sharp" };
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const bars = (text: string): string[] => text.split("|").map((b) => b.trim()).filter((b) => b !== "");

export function compileScore(song: SongSource): Score {
  const measureTicks = (song.beats * TICKS * 4) / song.beatUnit;
  const symbols: Mutable<ScoreSymbol>[] = [];
  const notes: Mutable<ScoreNote>[] = [];
  const measures: ScoreMeasure[] = [];
  const melodyBars = bars(song.melody);
  let tick = 0;
  let tiedFrom: Mutable<ScoreNote> | undefined;

  melodyBars.forEach((bar, measure) => {
    const start = tick;
    measures.push({ tick, ticks: measureTicks });
    const inMeasure = new Map<string, Alter>();
    for (const token of bar.split(/\s+/)) {
      const m = /^(r|[A-G][#b]?\d):(1|2|4|8|16|32)(\.?)(t?)(~?)$/.exec(token);
      if (!m) throw new Error(`${song.title}, mesure ${measure + 1} : « ${token} » est illisible`);
      const value = Number(m[2]) as NoteValue;
      const dotted = m[3] === ".";
      const triplet = m[4] === "t";
      const ticks = (((TICKS * 4) / value) * (dotted ? 1.5 : 1) * (triplet ? 2 : 1)) / (triplet ? 3 : 1);
      const base = { tick, ticks, value, dotted, triplet, measure };
      if (m[1] === "r") {
        if (tiedFrom) throw new Error(`${song.title}, mesure ${measure + 1} : liaison vers un silence`);
        symbols.push({ ...base, kind: "rest", tiedToNext: false });
      } else {
        const pitch = parsePitch(m[1]!);
        const midi = pitchToMidi(pitch);
        const place = `${pitch.step}${pitch.octave}`;
        const current = inMeasure.get(place) ?? keyAlter(song.fifths, pitch.step);
        const continues = tiedFrom !== undefined;
        if (tiedFrom && tiedFrom.midi !== midi)
          throw new Error(`${song.title}, mesure ${measure + 1} : liaison entre deux notes différentes`);
        const accidental = pitch.alter !== current && !continues ? ACCIDENTAL[pitch.alter] : undefined;
        if (accidental) inMeasure.set(place, pitch.alter);
        let note = tiedFrom;
        if (note) note.ticks += ticks;
        else {
          note = { index: notes.length, midi, pitch, tick, ticks, measure };
          notes.push(note);
        }
        const tied = m[5] === "~";
        symbols.push({
          ...base, kind: "note", pitch, tiedToNext: tied, note: note.index, ...(accidental && { accidental }),
        });
        tiedFrom = tied ? note : undefined;
      }
      tick += ticks;
    }
    if (Math.abs(tick - start - measureTicks) > 1e-6)
      throw new Error(
        `${song.title}, mesure ${measure + 1} : ${(tick - start) / TICKS} noires au lieu de ${measureTicks / TICKS} (« ${bar} »)`,
      );
    tick = start + measureTicks;
  });
  if (tiedFrom) throw new Error(`${song.title} : liaison sans suite à la fin`);
  addBeams(symbols, song.beatUnit === 8 ? TICKS * 1.5 : TICKS);
  return { song, symbols, notes, measures, ticks: tick, chords: compileChords(song, melodyBars.length, measureTicks) };
}

/** Relie les croches et plus courtes d'un même temps. */
function addBeams(symbols: Mutable<ScoreSymbol>[], beatTicks: number): void {
  let id = 0;
  let group: Mutable<ScoreSymbol>[] = [];
  const close = (): void => {
    if (group.length > 1) {
      id++;
      for (const s of group) s.beam = id;
    }
    group = [];
  };
  for (const s of symbols) {
    if (s.kind === "rest" || s.value < 8) { close(); continue; }
    const last = group.at(-1);
    if (last && Math.floor(last.tick / beatTicks + 1e-6) !== Math.floor(s.tick / beatTicks + 1e-6)) close();
    group.push(s);
  }
  close();
}

function compileChords(song: SongSource, count: number, measureTicks: number): ScoreChord[] {
  const cells = bars(song.chords);
  if (cells.length !== count)
    throw new Error(`${song.title} : ${cells.length} cases d'accords pour ${count} mesures`);
  return cells.flatMap((cell, i) => {
    const names = cell.split(/\s+/);
    const ticks = measureTicks / names.length;
    const chords = names.map((symbol, j) => ({ symbol, tick: i * measureTicks + j * ticks, ticks }));
    if (song.beats !== 5) return chords;
    // À cinq temps, la case donne un accord par temps : celui qui dure n'en fait qu'un.
    return chords.filter((c, j) => c.symbol !== names[j - 1])
      .map((c, k, kept) => ({ ...c, ticks: (kept[k + 1]?.tick ?? (i + 1) * measureTicks) - c.tick }));
  });
}

export interface Chord {
  /** Classes de hauteur réelles, 0 = do. */
  readonly root: number;
  readonly bass: number;
  /** Demi-tons au-dessus de la fondamentale. */
  readonly intervals: readonly number[];
}

const QUALITIES: Record<string, readonly number[]> = {
  "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  "6": [0, 4, 7, 9], m6: [0, 3, 7, 9], "9": [0, 4, 7, 10, 14], "13": [0, 4, 7, 10, 14, 21],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8],
};

/** Lit un symbole d'accord réel, par exemple « Bb7 », « Ddim7 » ou « C/E ». « N » = pas d'accord. */
export function parseChords(symbol: string): Chord {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(symbol);
  const intervals = m && QUALITIES[m[3]!];
  if (!m || !intervals) throw new Error(`Accord inconnu : « ${symbol} »`);
  const pc = (step: string, sign: string | undefined): number =>
    ((pitchToMidi(parsePitch(`${step}${sign ?? ""}4`)) % 12) + 12) % 12;
  const root = pc(m[1]!, m[2]);
  return { root, bass: m[4] ? pc(m[4], m[5]) : root, intervals };
}

/** Une note à jouer, en secondes depuis le début du morceau. */
export interface TimedNote {
  readonly index: number;
  readonly midi: number;
  readonly start: number;
  readonly end: number;
}

export interface Timeline {
  readonly score: Score;
  readonly speed: number;
  readonly notes: readonly TimedNote[];
  readonly duration: number;
  /** Secondes depuis le début du morceau pour une position en tics, balancement compris. */
  seconds(tick: number): number;
  /** Combien de temps de la mesure ont passé à cet instant du morceau. Négatif avant le début. */
  beat(seconds: number): number;
}

/** Balancement : retarde les croches et doubles binaires, laisse les temps et les triolets. */
export function swingTick(tick: number, swing: number): number {
  if (swing === 0.5) return tick;
  const beat = Math.floor(tick / TICKS) * TICKS;
  const inside = tick - beat;
  const onGrid = Math.abs(inside / 12 - Math.round(inside / 12)) < 1e-6;
  if (!onGrid) return tick;
  const half = TICKS / 2;
  const long = TICKS * swing;
  return beat + (inside <= half ? (inside / half) * long : long + ((inside - half) / half) * (TICKS - long));
}

/** Noires et secondes du morceau. Un orchestre joue au métronome ; un enregistrement, comme il veut. */
function clockOf({ bpm, recording }: SongSource, speed: number): Ruler {
  if (!recording) return { at: (beat) => (beat * 60) / (bpm * speed), beat: (at) => (at * bpm * speed) / 60 };
  const { at, beat } = rulerOf(recording.beats);
  const [zero, pace] = [recording.beats[0]!, rateOf(recording) * speed];
  return { at: (b) => (at(b) - zero) / pace, beat: (t) => beat(t * pace + zero) };
}

export function makeTimeline(score: Score, speed: number): Timeline {
  const { song } = score;
  const clock = clockOf(song, speed);
  const seconds = (tick: number): number => clock.at(swingTick(tick, song.swing) / TICKS);
  return {
    score,
    speed,
    seconds,
    beat: (t) => (clock.beat(t) * song.beatUnit) / 4,
    duration: seconds(score.ticks),
    notes: score.notes.map((n) => ({
      index: n.index, midi: n.midi, start: seconds(n.tick), end: seconds(n.tick + n.ticks),
    })),
  };
}
