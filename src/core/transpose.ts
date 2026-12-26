/** Passe un morceau d'un instrument à l'autre. */
import { INSTRUMENTS, instrumentOf, type Instrument, type InstrumentId } from "./instruments";
import type { SongSource } from "./notation";
import { parsePitch, pitchToMidi } from "./pitch";
import { isRecorded, recordedFor, recordedSong } from "./recorded";
import { fifthsUp, placeOf, spell } from "./spelling";

const NOTE = /[A-G][#b]?\d/g;

/** Réécrit une note tant de demi-tons plus haut. `fifths` : la même distance, comptée en quintes, pour garder l'orthographe. */
function moved(name: string, semitones: number, fifths: number): string {
  const { step, alter } = parsePitch(name);
  const letter = spell(placeOf(step, alter) + fifths, -8, 12);
  return letter + Math.round((pitchToMidi(parsePitch(name)) + semitones - pitchToMidi(parsePitch(`${letter}0`))) / 12);
}

/** De combien déplacer la mélodie pour qu'elle tienne : pas du tout si possible, sinon le moins loin, vers une armure simple. */
function shiftFor(midis: readonly number[], fifths: number, { lowest, highest }: Instrument): number {
  const outside = (by: number): number => midis.filter((m) => m + by < lowest || m + by > highest).length;
  if (outside(0) === 0) return 0;
  const cost = (by: number): number => outside(by) * 100 + 2 * Math.abs(fifths + fifthsUp(fifths, by)) + Math.abs(by);
  return Array.from({ length: 25 }, (_, i) => i - 12).reduce((best, by) => (cost(by) < cost(best) ? by : best), 0);
}

/** Des notes écrites pour l'alto, réécrites pour un autre instrument : mêmes sons, à l'octave où il joue sans effort. */
export function scaleFor(notes: readonly string[], to: InstrumentId): readonly string[] {
  if (to === "sax") return notes;
  const { transposition, lowest } = INSTRUMENTS[to];
  const up = INSTRUMENTS.sax.transposition - transposition;
  const mean = notes.reduce((sum, name) => sum + pitchToMidi(parsePitch(name)), 0) / notes.length + up;
  const octave = 12 * Math.round((lowest + 16 - mean) / 12);
  return notes.map((name) => moved(name, up + octave, fifthsUp(0, up)));
}

/**
 * Le même morceau pour un autre instrument. Le joueur lit les mêmes notes ; comme elles ne sonnent pas à la même hauteur,
 * c'est l'orchestre qui change de ton. La mélodie ne bouge que si elle sort de l'étendue.
 * `sounds` : de la note écrite à la note entendue, pour un vrai saxophone qui n'est pas un alto.
 */
export function songFor(song: SongSource, to: InstrumentId, sounds = INSTRUMENTS[to].transposition): SongSource {
  const from = instrumentOf(song);
  const target: Instrument = { ...INSTRUMENTS[to], transposition: sounds };
  if (from.id === to && from.transposition === sounds) return song;
  const own = { ...(to !== "sax" && { instrument: to }), ...(sounds !== INSTRUMENTS[to].transposition && { transposition: sounds }) };
  // Un enregistrement ne change pas de ton : c'est la partition qui change. Le morceau reste le même, avec ses records.
  if (song.tune && isRecorded(song.tune)) return { ...recordedSong(recordedFor(song.tune, to, sounds)), ...own, id: song.id, tune: song.tune };
  const midis = [...song.melody.matchAll(NOTE)].map(([name]) => pitchToMidi(parsePitch(name)));
  const shift = shiftFor(midis, song.fifths, target);
  const up = fifthsUp(song.fifths, shift);
  const fold = (name: string): string => {
    const midi = pitchToMidi(parsePitch(name)) + shift;
    return moved(name, shift + (midi > target.highest ? -12 : midi < target.lowest ? 12 : 0), up);
  };
  // Le chemin de l'orchestre : de la note entendue avant à celle qu'on entend maintenant. Une octave entière ne change rien à l'accord.
  const heard = (shift + target.transposition - from.transposition) % 12;
  const concert = song.fifths + fifthsUp(song.fifths, from.transposition);
  const around = fifthsUp(concert, heard);
  const part = (text: string): string => text.replace(NOTE, (name) => moved(name, heard, around));
  const { instrument: _, transposition: __, horns, leftHand, ...rest } = song;
  return {
    ...rest,
    ...own,
    fifths: song.fifths + up,
    melody: song.melody.replace(NOTE, fold),
    chords: song.chords.replace(/[A-G][#b]?/g, (root) => spell(placeOf(root[0]!, { "#": 1, b: -1 }[root[1] ?? ""] ?? 0) + around, -6, 6)),
    ...(horns !== undefined && { horns: part(horns) }),
    ...(leftHand !== undefined && { leftHand: part(leftHand) }),
  };
}
