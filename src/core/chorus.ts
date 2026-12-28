/** « Improviser » : ce que chaque accord propose au joueur, et son solo écrit à la place de la mélodie. */
import { effortOf, levelFor } from "./effort";
import { instrumentOf, type Instrument, type InstrumentId } from "./instruments";
import { compileScore, parseChords, TICKS, type Score, type SongSource } from "./notation";
import { frenchName, parsePitch, pitchText, pitchToMidi, type Pitch } from "./pitch";
import { idOf, layNotes } from "./sheetSong";
import { fifthsUp, namePitch, placeOf, spell } from "./spelling";
import { recordedSong, type RecordedTune } from "./recorded";
import { shortTitle } from "./text";
import type { TuneNote } from "./transcribe";
import { translator } from "./tune";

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
  /** Tout ce qui va avec, neuvième et treizième comprises : de 0 (do) à 11 (si), et comment ça s'écrit. */
  readonly tones: ReadonlyMap<number, string>;
}

/** La plus grave des douze notes qu'on montre. Au saxophone, du ré au do♯ : jamais la clé d'octave, et l'octave du dessus a les mêmes doigts. */
const EASY: Readonly<Record<InstrumentId, number>> = { sax: 62, trompette: 60 };
/** Où tombe chaque intervalle sur la ligne des quintes : c'est ce qui donne un fa♯, et non un sol♭, dans un ré 7. */
const FIFTHS: Readonly<Record<number, number>> = { 0: 0, 3: -3, 4: 4, 6: -6, 7: 1, 8: 8, 9: 3, 10: -2, 11: 5, 14: 2, 21: 3 };
/** Du sol♭ au la♯ : ni mi♯, ni si♯, ni do♭, ni fa♭, qui seraient compliqués pour rien. */
const nameAt = (place: number): string => spell(place, -6, 10);
const NINTH = 14;
const THIRTEENTH = 21;
/** Une fondamentale écrite comme dans le ton du morceau, du second degré baissé au quatrième haussé : en fa, ré♭ et non do♯. */
function inKey(place: number, fifths: number): number {
  let p = place;
  while (p > Math.min(8, fifths + 6)) p -= 12;
  while (p < fifths - 5) p += 12;
  return p;
}

/** Cette note, écrite avec cette lettre : « Ab » et 68 donnent le la♭ du milieu. */
const written = (letter: string, midi: number): Pitch => parsePitch(letter + Math.round((midi - pitchToMidi(parsePitch(`${letter}0`))) / 12));

function readChord(symbol: string, { id, transposition }: Instrument, fifths: number): Omit<Harmony, "tick" | "ticks"> {
  const [, step, sign, quality] = /^([A-G])([#b]?)([^/]*)/.exec(symbol)!;
  const given = placeOf(step!, sign === "#" ? 1 : sign === "b" ? -1 : 0) + fifthsUp(0, -transposition);
  // Un accord diminué de passage garde l'écriture de sa source : do, do♯ dim, ré.
  const root = quality!.startsWith("dim") ? given : inKey(given, fifths);
  const { root: real, intervals } = parseChords(symbol);
  const pitchClass = (interval: number): number => (((real - transposition + interval) % 12) + 12) % 12;
  const tones = new Map(intervals.map((i) => [pitchClass(i), nameAt(root + FIFTHS[i]!)]));
  // Quatre notes suffisent : la neuvième sonne bien, mais elle se trouve toute seule. Dans une treizième, la quinte laisse aussi sa place.
  const spare = intervals.includes(THIRTEENTH) ? [NINTH, 7] : [NINTH];
  const shown = intervals.length > 4 ? intervals.filter((i) => !spare.includes(i)) : intervals;
  const notes = shown.map((interval): ChordNote => {
    const midi = EASY[id] + ((((pitchClass(interval) - EASY[id]) % 12) + 12) % 12);
    return { midi, pitch: written(tones.get(midi % 12)!, midi) };
  });
  return {
    name: `${frenchName(parsePitch(`${nameAt(root)}4`))}\u00a0${quality!.replace("b5", "♭5")}`.trim(),
    notes: notes.sort((a, b) => a.midi - b.midi), tones,
  };
}

/** Les accords du morceau, pour cet instrument. Celui qui dure, ou qui ne change que de basse, ne compte qu'une fois. */
export function harmonyOf({ chords, song: { fifths } }: Pick<Score, "chords" | "song">, player: Instrument): readonly Harmony[] {
  const out: Harmony[] = [];
  for (const { symbol, tick, ticks } of chords) {
    const chord = readChord(symbol, player, fifths);
    const last = out.at(-1);
    if (last?.name === chord.name) out[out.length - 1] = { ...last, ticks: last.ticks + ticks };
    else out.push({ ...chord, tick, ticks });
  }
  return out;
}

/** De combien monter les notes montrées pour les mettre à l'octave de celle-ci. */
export const octaveOf = ({ id }: Instrument, midi: number): 0 | 12 => (midi >= EASY[id] + 12 ? 12 : 0);

/** Les accords de ce morceau sont-ils connus ? Sur la musique du joueur, seulement si l'oreille du jeu les a trouvés. */
export const knowsChords = ({ recording }: Pick<SongSource, "recording">): boolean => !recording || recording.chords !== undefined;

const known = new WeakMap<SongSource, readonly Harmony[]>();
/** Les accords d'un morceau, tels que les lit l'instrument à qui il est écrit. Retenus : on les redemande à chaque note jouée. */
export function chordsOf(song: SongSource): readonly Harmony[] {
  let chords = known.get(song);
  if (!chords) known.set(song, (chords = harmonyOf(compileScore(song), instrumentOf(song))));
  return chords;
}

/** L'accord de cet instant ; avant le début, le premier. */
export const harmonyAt = (chords: readonly Harmony[], tick: number): Harmony => chords.findLast((h) => h.tick <= tick + 1e-6) ?? chords[0]!;

/** L'accord avec lequel cette note va, s'il y en a un. Celle qui annonce l'accord suivant, et dure jusqu'à lui, va avec lui. */
const chordOf = (chords: readonly Harmony[], { midi, tick, ticks }: TuneNote): Harmony | undefined =>
  [tick, tick + ticks - 1].map((at) => harmonyAt(chords, at)).find((h) => h.tones.has(midi % 12));
export const inChord = (chords: readonly Harmony[], note: TuneNote): boolean => chordOf(chords, note) !== undefined;

/** Comment écrire une note de plus dans ce morceau : comme dans l'accord si elle en fait partie, sinon comme le veut l'armure. */
export function speller(song: SongSource): (note: TuneNote) => string {
  const minor = parseChords(song.chords.split("|").at(-1)!.trim().split(/\s+/).at(-1)!).intervals[1] === 3;
  const chords = chordsOf(song);
  return (note) => {
    const letter = chordOf(chords, note)?.tones.get(note.midi % 12);
    return pitchText(letter ? written(letter, note.midi) : (namePitch(note.midi, song.fifths, minor) as Pitch));
  };
}

/** Le même morceau, avec ces notes pour mélodie. Ce qui dépasse du début ou de la fin est coupé. */
export function soloSong(song: SongSource, notes: readonly TuneNote[]): SongSource {
  const bar = (song.beats * TICKS * 4) / song.beatUnit;
  const count = song.chords.split("|").length;
  const nameOf = speller(song);
  const line = notes.map((note) => ({ from: Math.max(0, note.tick), to: Math.min(count * bar, note.tick + note.ticks), name: nameOf(note) }));
  return { ...song, melody: layNotes(line.filter((n) => n.to > n.from), count, bar) };
}

/** « Georgia on My Mind, mon solo », puis « mon solo 2 »… `taken` : les titres déjà pris. */
function soloTitle(title: string, taken: readonly string[]): string {
  const first = `${shortTitle(title.replace(/, mon solo( \d+)?$/, ""), 48)}, mon solo`;
  for (let n = 2, next = first; ; n++) {
    if (!taken.includes(next)) return next;
    next = `${first} ${n}`;
  }
}

/** Sur la musique du joueur, le solo reste posé sur elle : c'est un air de plus sur le même disque, avec les mêmes sons quel que soit l'instrument. */
function overRecording(song: SongSource, { notes }: Pick<Score, "notes">, title: string): SongSource {
  const { beats, bpm, style, swing, instrument } = song;
  const recording = song.recording!;
  const { keep } = translator({ recording, ...(instrument && { instrument }) }, instrumentOf(song));
  const air = notes.map(({ midi, tick, ticks }) => ({ midi: keep(midi), tick, ticks }));
  return recordedSong({ title, beats, bpm, style, swing, times: 1, notes: air, recording, ...(instrument && { instrument }) } as RecordedTune);
}

/** Mesures d'extrait, à l'accueil. */
const EXCERPT = 8;
/** Le solo devient un morceau du joueur : il se rejoue, s'apprend et s'écoute comme les autres. Il lui faut au moins une note. */
export function keptSolo(song: SongSource, notes: readonly TuneNote[], taken: readonly string[] = []): SongSource {
  const { tune: _, genre: __, playedBy: ___, cover: ____, ...rest } = soloSong(song, notes);
  const title = soloTitle(song.title, taken);
  const score = compileScore(rest);
  if (song.recording) return { ...overRecording(song, score, title), credit: "Joué par toi", mood: "Ton solo" };
  const from = score.notes[0]!.measure + 1;
  const mine: SongSource = {
    ...rest, id: idOf(song.style, title + rest.melody), title, credit: "Joué par toi", mood: "Ton solo", preview: { from, to: Math.min(score.measures.length, from + EXCERPT - 1) },
  };
  const level = levelFor(effortOf(mine));
  return { ...mine, level, reed: ({ Facile: "2", Moyen: "2½", Difficile: "3" } as const)[level] };
}
