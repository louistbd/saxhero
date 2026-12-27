/** « Improviser » : ce que chaque accord propose au joueur, et son solo écrit à la place de la mélodie. */
import { effortOf, levelFor } from "./effort";
import type { Instrument, InstrumentId } from "./instruments";
import { compileScore, parseChords, TICKS, type Score, type SongSource } from "./notation";
import { frenchName, parsePitch, pitchText, pitchToMidi, type Pitch } from "./pitch";
import { idOf, layNotes } from "./sheetSong";
import { fifthsUp, namePitch, placeOf, spell } from "./spelling";
import type { TuneNote } from "./transcribe";

export interface ChordNote {
  readonly midi: number;
  readonly pitch: Pitch;
}
/** Un accord, vu par celui qui improvise dessus. */
export interface Harmony {
  readonly tick: number;
  readonly ticks: number;
  /** « ré 7 », comme le lit l'instrument. */
  readonly name: string;
  /** Trois ou quatre notes à montrer, de bas en haut, dans l'octave la plus facile. */
  readonly notes: readonly ChordNote[];
  /** Tout ce qui va avec, de 0 (do) à 11 (si), neuvième et treizième comprises. */
  readonly tones: ReadonlySet<number>;
}

/** La plus grave des douze notes qu'on montre. Au saxophone, du ré au do♯ : jamais la clé d'octave, et l'octave du dessus a les mêmes doigts. */
const EASY: Readonly<Record<InstrumentId, number>> = { sax: 62, trompette: 60 };
/** Où tombe chaque intervalle sur la ligne des quintes : c'est ce qui donne un fa♯, et non un sol♭, dans un ré 7. */
const FIFTHS: Readonly<Record<number, number>> = { 0: 0, 3: -3, 4: 4, 6: -6, 7: 1, 8: 8, 9: 3, 10: -2, 11: 5, 14: 2, 21: 3 };
/** Du sol♭ au sol♯ : ni mi♯, ni si♯, ni do♭, ni fa♭, qui seraient compliqués pour rien. */
const nameAt = (place: number): string => spell(place, -6, 8);
const NINTH = 14;

function readChord(symbol: string, { id, transposition }: Instrument): Omit<Harmony, "tick" | "ticks"> {
  const [, step, sign, quality] = /^([A-G])([#b]?)([^/]*)/.exec(symbol)!;
  const root = placeOf(step!, sign === "#" ? 1 : sign === "b" ? -1 : 0) + fifthsUp(0, -transposition);
  const { root: real, intervals } = parseChords(symbol);
  const pitchClass = (interval: number): number => (((real - transposition + interval) % 12) + 12) % 12;
  // Quatre notes suffisent : la neuvième sonne bien, mais elle se trouve toute seule.
  const shown = intervals.length > 4 ? intervals.filter((i) => i !== NINTH) : intervals;
  const notes = shown.map((interval): ChordNote => {
    const midi = EASY[id] + ((((pitchClass(interval) - EASY[id]) % 12) + 12) % 12);
    const letter = nameAt(root + FIFTHS[interval]!);
    return { midi, pitch: parsePitch(letter + Math.round((midi - pitchToMidi(parsePitch(`${letter}0`))) / 12)) };
  });
  return {
    name: `${frenchName(parsePitch(`${nameAt(root)}4`))}\u00a0${quality!.replace("b5", "♭5")}`.trim(),
    notes: notes.sort((a, b) => a.midi - b.midi), tones: new Set(intervals.map(pitchClass)),
  };
}

/** Les accords du morceau, pour cet instrument. Celui qui dure, ou qui ne change que de basse, ne compte qu'une fois. */
export function harmonyOf({ chords }: Pick<Score, "chords">, player: Instrument): readonly Harmony[] {
  const out: Harmony[] = [];
  for (const { symbol, tick, ticks } of chords) {
    const chord = readChord(symbol, player);
    const last = out.at(-1);
    if (last?.name === chord.name) out[out.length - 1] = { ...last, ticks: last.ticks + ticks };
    else out.push({ ...chord, tick, ticks });
  }
  return out;
}

/** L'accord de cet instant ; avant le début, le premier. */
export const harmonyAt = (chords: readonly Harmony[], tick: number): Harmony => chords.findLast((h) => h.tick <= tick + 1e-6) ?? chords[0]!;

/** Cette note va-t-elle avec l'accord ? Celle qui annonce l'accord suivant, et dure jusqu'à lui, compte pour lui. */
export const inChord = (chords: readonly Harmony[], { midi, tick, ticks }: TuneNote): boolean =>
  [tick, tick + ticks - 1].some((at) => harmonyAt(chords, at).tones.has(midi % 12));

/** Le même morceau, avec ces notes pour mélodie. Ce qui dépasse du début ou de la fin est coupé. */
export function soloSong(song: SongSource, notes: readonly TuneNote[]): SongSource {
  const bar = (song.beats * TICKS * 4) / song.beatUnit;
  const cells = song.chords.split("|");
  const minor = parseChords(cells.at(-1)!.trim().split(/\s+/).at(-1)!).intervals[1] === 3;
  const line = notes.map(({ midi, tick, ticks }) => ({
    from: Math.max(0, tick), to: Math.min(cells.length * bar, tick + ticks), name: pitchText(namePitch(midi, song.fifths, minor) as Pitch),
  }));
  return { ...song, melody: layNotes(line.filter((n) => n.to > n.from), cells.length, bar) };
}

/** Mesures d'extrait, à l'accueil. */
const EXCERPT = 8;
/** Le solo devient un morceau du joueur : il se rejoue, s'apprend et s'écoute comme les autres. Il lui faut au moins une note. */
export function keptSolo(song: SongSource, notes: readonly TuneNote[]): SongSource {
  const { tune: _, genre: __, playedBy: ___, ...rest } = soloSong(song, notes);
  const title = `${song.title.replace(/, mon solo$/, "").slice(0, 50).trim()}, mon solo`;
  const score = compileScore(rest);
  const from = score.notes[0]!.measure + 1;
  const mine: SongSource = {
    ...rest, id: idOf(song.style, title + rest.melody), title, credit: "Joué par toi", mood: "Ton solo", preview: { from, to: Math.min(score.measures.length, from + EXCERPT - 1) },
  };
  const level = levelFor(effortOf(mine));
  return { ...mine, level, reed: ({ Facile: "2", Moyen: "2½", Difficile: "3" } as const)[level] };
}
