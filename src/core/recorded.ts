/** Fait d'un enregistrement un morceau du jeu : une partition posée sur les vrais temps de la musique. L'orchestre, c'est elle. */
import { chordsHeard } from "./chordEar";
import type { Heard } from "./ear";
import type { Hush } from "./hush";
import { effortOf, levelFor } from "./effort";
import { INSTRUMENTS, type Instrument, type InstrumentId } from "./instruments";
import { parseChords, TICKS, type Section, type SongSource } from "./notation";
import { pitchText, type Pitch } from "./pitch";
import { offBeat } from "./pulse";
import { rateOf, rulerOf, type Recording } from "./recording";
import { idOf, layNotes, octavesFor, type Style } from "./sheetSong";
import { namePitch } from "./spelling";
import { shortTitle } from "./text";
import { keyFor, keyWith, writeDown, type TuneNote } from "./transcribe";
import type { Tune } from "./tune";

/** Ce que l'oreille du jeu a trouvé dans un enregistrement. Rien n'y est encore écrit en notes. */
export interface Listening {
  /** Durée du fichier, en secondes. */
  readonly seconds: number;
  /** Tous les temps, en secondes, d'un bout à l'autre. */
  readonly beats: readonly number[];
  /** Temps par mesure, et rang du premier temps d'une mesure. */
  readonly meter: { readonly beats: 3 | 4; readonly first: number };
  readonly cents: number;
  readonly gain: number;
  readonly heard: readonly Heard[];
  /** Force des attaques, image par image : de quoi retrouver le balancement si le joueur change la vitesse. */
  readonly attacks: Float64Array;
  /** Ce qui sonne dans chaque registre : de quoi trouver les accords, une fois les mesures choisies. */
  readonly tones: Float32Array;
  /** De quoi baisser celui qui joue l'air, s'il a sa place à lui. */
  readonly hush?: Hush | undefined;
}

export type Amount = "peu" | "moyen" | "toutes";
/** Ce que le joueur peut corriger ou choisir. */
export interface Wish {
  readonly title: string;
  /** Combien de notes de l'air on garde. */
  readonly amount: Amount;
  /** Deux fois plus de temps, ou deux fois moins : on ne tape pas tous du pied à la même vitesse. */
  readonly pace: 0.5 | 1 | 2;
  readonly beats: 3 | 4;
  /** De combien de demi-temps le premier temps est plus loin. */
  readonly shift: number;
  /** Pour le décor seulement : l'orchestre, c'est la musique. */
  readonly style: Style;
}

/** Le titre, d'après le nom du fichier. */
export function titleOf(file: string): string {
  const name = file.replace(/\.\w+$/, "").replace(/_+/g, " ")
    .replace(/\s*[([][^)\]]*(official|officiel|video|vidéo|clip|audio|lyrics|paroles|\bhq\b|\bhd\b|remaster)[^)\]]*[)\]]/gi, "")
    .replace(/^\d{1,2}\s*[.-]\s*/, "").trim();
  return shortTitle(name) || "Ma musique";
}

/** Vitesse, en noires par minute, telle que le joueur l'entend. */
const bpmOf = (beats: readonly number[], cents: number): number => (60 * (beats.length - 1) * rateOf({ cents })) / (beats.at(-1)! - beats[0]!);

/** Les premiers réglages : ce que le jeu a entendu. */
export function firstWish(heard: Listening, file: string): Wish {
  const swings = offBeat(heard.beats, { all: heard.attacks }) > 0.54;
  const bpm = bpmOf(heard.beats, heard.cents);
  return {
    title: titleOf(file), amount: "moyen", pace: 1, beats: heard.meter.beats, shift: 0,
    style: swings || heard.meter.beats === 3 ? "swing" : bpm < 96 ? "soul" : bpm < 116 ? "funk" : "house",
  };
}

/** Écart le plus petit entre deux notes, en secondes : de quoi jouer sans courir, sans perdre l'air. */
const GAPS: Readonly<Record<Amount, number>> = { peu: 0.42, moyen: 0.2, toutes: 0.09 };

/** Garde les notes qui comptent le plus : celles des temps forts et les longues. Une note gardée dure jusqu'à la suivante si l'air ne s'arrêtait pas. */
function thin(notes: readonly TuneNote[], gap: number, bar: number): TuneNote[] {
  const weight = ({ tick, ticks }: TuneNote): number => (tick % bar === 0 ? 3 : tick % TICKS === 0 ? 2 : tick % (TICKS / 2) === 0 ? 1 : 0) + Math.min(2, ticks / TICKS);
  const kept: TuneNote[] = [];
  for (const n of [...notes].sort((a, b) => weight(b) - weight(a) || a.tick - b.tick)) if (kept.every((k) => Math.abs(k.tick - n.tick) >= gap)) kept.push(n);
  kept.sort((a, b) => a.tick - b.tick);
  return kept.map((n, i) => {
    const next = kept[i + 1]?.tick ?? Infinity;
    let end = n.tick + n.ticks;
    for (const m of notes) if (m.tick > n.tick && m.tick < next && m.tick <= end) end = Math.max(end, m.tick + m.ticks);
    return { ...n, ticks: Math.min(end, next) - n.tick };
  });
}

/** Notes écrites pour l'instrument, sans changer d'air : seulement des octaves entières. */
function written(real: readonly number[], instrument: Instrument): number[] {
  const { transposition, lowest, highest } = instrument;
  const midis = real.map((m) => m - transposition);
  const up = 12 * octavesFor(midis, instrument, false);
  return midis.map((m) => {
    let midi = m + up;
    while (midi < lowest) midi += 12;
    while (midi > highest) midi -= 12;
    return midi;
  });
}

const fine = (seconds: number): number => Math.round(seconds * 10000) / 10000;

/** La partition d'un enregistrement, avec les réglages du joueur. */
export function recordedTune(heard: Listening, wish: Wish, file: Pick<Recording, "id" | "file">, instrument: InstrumentId): Tune {
  const { meter, seconds, cents, gain, hush } = heard;
  const { pace, shift, beats, style } = wish;
  const ruler = rulerOf(heard.beats);
  // Le temps numéro k de la partition, compté depuis un premier temps de mesure.
  const at = (k: number): number => ruler.at(meter.first + (k + shift / 2) / pace);
  const place = (t: number): number => (ruler.beat(t) - meter.first) * pace - shift / 2;

  const grid = Array.from({ length: Math.floor(place(seconds)) - Math.ceil(place(0)) + 1 }, (_, i) => at(Math.ceil(place(0)) + i));
  const bpm = Math.max(40, Math.min(300, Math.round(bpmOf(grid, cents))));
  const swing = offBeat(grid, { all: heard.attacks });
  const second = (t: number): number => (place(t) * 60) / bpm;
  const bar = beats * TICKS;
  const beat = 60 / bpm;
  const gap = [12, 16, 24, 48, 96].find((g) => (g / TICKS) * beat >= GAPS[wish.amount]) ?? 96;
  const notes = thin(writeDown(heard.heard.map((n) => ({ ...n, start: second(n.start), end: second(n.end) })), { bpm, swing }, 0.03), gap, bar);
  if (notes.length === 0) throw new Error("Aucune note dans cet enregistrement");

  // De la première mesure entière du fichier, ou de la levée qui la précède, jusqu'à la fin.
  const from = Math.min(Math.floor(notes[0]!.tick / bar), Math.ceil(place(0) / beats - 0.02));
  const to = Math.ceil(place(seconds) / beats);
  const midis = written(heard.heard.length === 0 ? [] : notes.map((n) => n.midi), INSTRUMENTS[instrument]);
  const times = Array.from({ length: (to - from) * beats + 1 }, (_, i) => fine(at(from * beats + i)));
  const chords = chordsHeard(heard.tones, times, beats);
  return {
    title: wish.title, beats, bpm, style, times: 1,
    notes: notes.map((n, i) => ({ midi: midis[i]!, tick: n.tick - from * bar, ticks: n.ticks })),
    ...(instrument !== "sax" && { instrument }),
    swing,
    recording: { ...file, seconds: fine(seconds), gain: fine(gain), cents: Math.round(cents), beats: times, ...(chords && { chords }), ...(hush && { hush: { places: hush.places.map((p) => ({ from: fine(p.from), side: fine(p.side) })), gain: fine(hush.gain) } }) },
  };
}

/** Un air posé sur un enregistrement. */
export type RecordedTune = Tune & { readonly recording: Recording };
export const isRecorded = (tune: Tune): tune is RecordedTune => tune.recording !== undefined;

/** Les mêmes sons pour un autre instrument : lui lit d'autres notes, la musique ne change pas de ton. */
export function recordedFor(tune: RecordedTune, to: InstrumentId, transposition = INSTRUMENTS[to].transposition): RecordedTune {
  const { instrument = "sax", ...air } = tune;
  const midis = written(tune.notes.map((n) => n.midi + INSTRUMENTS[instrument].transposition), { ...INSTRUMENTS[to], transposition });
  return { ...air, notes: tune.notes.map((n, i) => ({ ...n, midi: midis[i]! })), ...(to !== "sax" && { instrument: to }) };
}

/** Des passages à travailler, nommés par l'heure du fichier : dix ou douze au plus, même pour un long morceau. */
function sectionsOf(count: number, beats: number, recording: Recording): Section[] {
  const size = count > 192 ? 32 : count > 96 ? 16 : 8;
  return Array.from({ length: Math.ceil(count / size) }, (_, i) => {
    const seconds = Math.max(0, Math.floor(recording.beats[i * size * beats] ?? 0));
    return { name: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, from: i * size + 1, to: Math.min(count, (i + 1) * size) };
  });
}

/** L'introduction la plus longue avant la première note, en mesures ; et ce qu'on entend encore après la dernière. */
const [BEFORE, AFTER] = [8, 2];
const barsOf = ({ beats, recording }: RecordedTune): number => Math.ceil((recording.beats.length - 1) / beats);

/** Toute la musique, sans une note écrite : pour jouer son air dessus. */
export const wholeSong = (tune: RecordedTune): SongSource => songOf(tune, layNotes([], barsOf(tune), tune.beats * TICKS), tune.recording, barsOf(tune), 0);

/** `transposition` : celle de l'instrument à qui sont écrites les notes, un vrai ténor par exemple. */
export function recordedSong(tune: RecordedTune, { transposition } = INSTRUMENTS[tune.instrument ?? "sax"]): SongSource {
  const { beats, recording } = tune;
  const bar = beats * TICKS;
  const [head, tail] = [tune.notes[0]!, tune.notes.at(-1)!];
  // Une levée jouée avant le premier temps de la musique demande une mesure de plus, devant.
  const first = Math.floor(head.tick / bar);
  const from = first < 0 ? first : Math.max(0, first - BEFORE);
  const done = Math.ceil((tail.tick + tail.ticks) / bar);
  const count = Math.max(done, Math.min(barsOf(tune), done + AFTER)) - from;
  const notes = tune.notes.map((n) => ({ ...n, tick: n.tick - from * bar }));
  const chords = recording.chords && Array.from({ length: count * beats }, (_, i) => recording.chords![Math.max(0, Math.min(recording.chords!.length - 1, from * beats + i))]!);
  const { fifths, minor } = chords
    ? keyWith(notes, chords.map((c) => { const { root, intervals } = parseChords(c); return { root: (((root - transposition) % 12) + 12) % 12, intervals }; }))
    : keyFor(notes);
  const melody = layNotes(notes.map((n) => ({ from: n.tick, to: n.tick + n.ticks, name: pitchText(namePitch(n.midi, fifths, minor) as Pitch) })), count, bar);
  // Au-delà des temps qu'on connaît, on compte à la même vitesse.
  const { at } = rulerOf(recording.beats);
  const pulse = Array.from({ length: count * beats + 1 }, (_, i) => recording.beats[from * beats + i] ?? fine(at(from * beats + i)));
  const song = songOf(tune, melody, { ...recording, beats: pulse, ...(chords && { chords }) }, count, fifths);
  // À l'accueil, on fait entendre les huit mesures les plus vivantes.
  const busy = Array.from({ length: Math.max(1, count - 7) }, (_, i) => notes.filter((n) => n.tick >= i * bar && n.tick < (i + 8) * bar).length);
  const best = busy.indexOf(Math.max(...busy)) + 1;
  const level = levelFor(effortOf(song));
  return { ...song, preview: { from: best, to: Math.min(count, best + 7) }, level, reed: { Facile: "2", Moyen: "2½", Difficile: "3" }[level] as SongSource["reed"], tune };
}

/** Une case de la grille : un accord, deux, ou un par temps. */
function cellOf(names: readonly string[]): string {
  const [first, second, third, fourth] = names;
  if (names.every((n) => n === first)) return first!;
  return names.length === 4 && first === second && third === fourth ? `${first} ${third}` : names.join(" ");
}

function songOf({ title, beats, bpm, style, swing = 0.5, instrument }: RecordedTune, melody: string, recording: Recording, count: number, fifths: number): SongSource {
  return {
    id: idOf(style, title + recording.id + melody), title: shortTitle(title) || "Ma musique", credit: "Sur ta musique", level: "Moyen", mood: "Ta musique",
    preview: { from: 1, to: 1 }, reed: "2½", bpm, beats, beatUnit: 4, swing, fifths, melody,
    // Sans accords connus, il faut tout de même remplir la grille.
    chords: Array.from({ length: count }, (_, i) => (recording.chords ? cellOf(recording.chords.slice(i * beats, (i + 1) * beats)) : "C")).join(" | "), sections: sectionsOf(count, beats, recording), style, recording,
    ...(instrument !== undefined && instrument !== "sax" && { instrument }),
  };
}
