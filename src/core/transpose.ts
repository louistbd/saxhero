/** Passe un morceau d'un instrument à l'autre. */
import { INSTRUMENTS, instrumentOf, type Instrument, type InstrumentId } from "./instruments";
import { compileScore, type SongSource } from "./notation";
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

/** Des notes écrites pour l'alto, réécrites pour un autre instrument : mêmes sons, à l'octave où elles se lisent à peu près à la même hauteur. */
export function scaleFor(notes: readonly string[], { transposition }: Pick<Instrument, "transposition">): readonly string[] {
  const up = INSTRUMENTS.sax.transposition - transposition;
  const near = up - 12 * Math.round(up / 12);
  return near === 0 ? notes : notes.map((name) => moved(name, near, fifthsUp(0, near)));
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
  if (song.tune && isRecorded(song.tune)) return { ...recordedSong(recordedFor(song.tune, to, sounds), target), ...own, id: song.id, tune: song.tune, ...(song.hush && { hush: song.hush }) };
  const midis = [...song.melody.matchAll(NOTE)].map(([name]) => pitchToMidi(parsePitch(name)));
  const { instrument: _, transposition: __, ...rest } = song;
  return shifted({ ...rest, ...own }, shiftFor(midis, song.fifths, target), from, target);
}

/** Le même morceau tant de demi-tons plus haut, ou à l'octave du dessous si le passage travaillé y tient mieux. Douze demi-tons : le ton du départ. */
export function inKey(song: SongSource, semitones: number, passage?: { readonly from: number; readonly to: number }): SongSource {
  const up = ((semitones % 12) + 12) % 12;
  if (up === 0) return song;
  const instrument = instrumentOf(song);
  const notes = compileScore(song).notes;
  const played = passage ? notes.filter((n) => n.measure + 1 >= passage.from && n.measure + 1 <= passage.to) : notes;
  const outside = (some: typeof notes, by: number): number => some.filter(({ midi }) => midi + by < instrument.lowest || midi + by > instrument.highest).length;
  // D'abord le passage entier, puis le reste du morceau, puis le plus près.
  const cost = (by: number): number => outside(played, by) * 1e5 + outside(notes, by) * 20 + Math.abs(by);
  return shifted(song, cost(up) <= cost(up - 12) ? up : up - 12, instrument, instrument);
}

/** Déplace l'air de tant de demi-tons écrits, et l'orchestre pour qu'il aille avec. Une note qui sort de l'étendue passe à l'octave. */
function shifted(song: SongSource, shift: number, from: Instrument, target: Instrument): SongSource {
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
  const { horns, leftHand, lead, ...rest } = song;
  return {
    ...rest,
    fifths: song.fifths + up,
    melody: song.melody.replace(NOTE, fold),
    chords: song.chords.replace(/[A-G][#b]?/g, (root) => spell(placeOf(root[0]!, { "#": 1, b: -1 }[root[1] ?? ""] ?? 0) + around, -6, 6)),
    ...(horns !== undefined && { horns: part(horns) }),
    ...(leftHand !== undefined && { leftHand: part(leftHand) }),
    ...(lead !== undefined && { lead: { ...lead, melody: lead.melody.replace(NOTE, (name) => moved(name, shift, up)) } }),
  };
}
