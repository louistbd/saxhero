/** Un air créé dans le jeu : ce qu'on en garde, ce qu'il devient avec l'orchestre, et les retouches de ses notes. */
import { INSTRUMENTS, isInstrument, type Instrument, type InstrumentId } from "./instruments";
import { compileScore, parseChords, TICKS, type SongSource } from "./notation";
import { isRecorded, recordedFor, recordedSong } from "./recorded";
import type { Hush } from "./hush";
import { SOLOISTS, type Place } from "./places";
import type { Recording } from "./recording";
import { isStyle, MOST_TIMES, songFromSheet, type Style } from "./sheetSong";
import { plainText, shortTitle } from "./text";
import { tuneSheet, type TuneNote } from "./transcribe";
import { songFor } from "./transpose";

/** De quoi rejouer un air, le retoucher ou l'envoyer. Tout le reste (tonalité, accords, orchestre) s'en déduit. */
export interface Tune {
  readonly title: string;
  readonly beats: 3 | 4 | 5;
  readonly bpm: number;
  readonly style: Style;
  /** Combien de fois l'air est joué. */
  readonly times: number;
  readonly notes: readonly TuneNote[];
  /** L'instrument qui l'a joué. Absent : le sax. */
  readonly instrument?: InstrumentId;
  /** La musique du joueur sous ses notes, et la place de sa deuxième croche. */
  readonly recording?: Recording;
  readonly swing?: number;
}

export function tuneSong(tune: Tune): SongSource {
  if (isRecorded(tune)) return recordedSong(tune);
  const { title, style, bpm, times, instrument } = tune;
  return { ...songFromSheet(tuneSheet(tune.notes, tune), { title, part: 0, written: "mib", style, bpm, times }, instrument), mood: "Ton morceau", tune };
}

/** Le même air pour un autre instrument : les mêmes notes écrites, déplacées seulement si elles n'y tiennent pas. */
export function tuneFor(tune: Tune, to: InstrumentId): Tune {
  const { instrument = "sax", ...air } = tune;
  if (instrument === to) return tune;
  if (isRecorded(tune)) return recordedFor(tune, to);
  const there = compileScore(songFor(tuneSong({ ...tune, times: 1 }), to)).notes;
  return { ...air, notes: tune.notes.map((n, i) => ({ ...n, midi: there[i]!.midi })), ...(to !== "sax" && { instrument: to }) };
}

/** Par octaves entières, dans l'étendue de l'instrument. */
function within(midi: number, { lowest, highest }: Instrument): number {
  while (midi < lowest) midi += 12;
  while (midi > highest) midi -= 12;
  return midi;
}
/**
 * Entre les notes que lit le joueur et celles que garde l'air, écrit pour l'alto ou la trompette. Un vrai ténor lit les mêmes : l'orchestre
 * s'adapte à lui. Mais un enregistrement ne change pas de ton : là, ce sont les sons qu'on garde, et le ténor lit d'autres notes.
 */
export function translator({ instrument = "sax", recording }: Pick<Tune, "instrument" | "recording">, player: Instrument): { keep(played: number): number; read(kept: number): number } {
  const own = INSTRUMENTS[instrument];
  const up = recording ? player.transposition - own.transposition : 0;
  return { keep: (played) => within(played + up, own), read: (kept) => within(kept - up, player) };
}

const SLOWEST = 40;
const FASTEST = 300;
const MOST_BARS = 800;
/** Triolets et doubles croches tombent tous sur un multiple de quatre tics. */
const GRID = 4;

const whole = (v: unknown, low: number, high: number): v is number => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const real = (v: unknown, low: number, high: number): v is number => Number.isFinite(v) && (v as number) >= low && (v as number) <= high;
/** La plus longue musique qu'on ouvre, en secondes. */
export const LONGEST_MUSIC = 720;
/** Un accord que le jeu sait lire. */
function isChord(value: unknown): value is string {
  try {
    return typeof value === "string" && parseChords(value) !== undefined;
  } catch {
    return false;
  }
}
/** Des solistes ne se relaient pas plus souvent que ça. */
const MOST_RELAYS = 500;
/** D'où vient l'air, dans un fichier de `seconds` secondes. */
function readHush(value: unknown, seconds: number): Hush | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { places, gain } = value as Record<string, unknown>;
  if (!real(gain, 0, 40) || !Array.isArray(places) || places.length === 0 || places.length > MOST_RELAYS) return undefined;
  const read: Place[] = [];
  for (const place of places as unknown[]) {
    if (typeof place !== "object" || place === null) return undefined;
    const { from, side } = place as Record<string, unknown>;
    if (!real(from, 0, seconds) || !real(side, 0, Math.PI / 2 + 1e-4) || (read.length === 0 ? from !== 0 : from <= read.at(-1)!.from)) return undefined;
    read.push({ from, side });
  }
  // Chaque place demande un filtre de plus pendant qu'on joue.
  return new Set(read.map((p) => p.side)).size <= SOLOISTS ? { places: read, gain } : undefined;
}
function readRecording(value: unknown): Recording | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { id, file, seconds, beats, gain, cents, chords, hush } = value as Record<string, unknown>;
  if (typeof id !== "string" || !/^[a-z0-9]{1,40}$/.test(id) || typeof file !== "string") return undefined;
  if (!real(seconds, 1, LONGEST_MUSIC) || !real(gain, 0, 20) || !real(cents, -100, 100) || !Array.isArray(beats) || beats.length < 2 || beats.length > MOST_BARS * 5) return undefined;
  // Les temps avancent toujours, et restent près du fichier.
  if (!beats.every((b: unknown, i) => real(b, -60, LONGEST_MUSIC + 60) && (i === 0 || b > beats[i - 1]))) return undefined;
  if (chords !== undefined && (!Array.isArray(chords) || chords.length !== beats.length - 1 || !chords.every(isChord))) return undefined;
  const lower = readHush(hush, seconds);
  if (hush !== undefined && !lower) return undefined;
  return { id, file: plainText(file).slice(0, 200), seconds, beats: beats as number[], gain, cents, ...(chords !== undefined && { chords: chords as string[] }), ...(lower && { hush: lower }) };
}

/** Le plus tôt qu'une note commence, en tics : une mesure de levée avant la première. */
export const earliest = ({ beats }: Pick<Tune, "beats">): number => -beats * TICKS;
/** Toutes ses notes s'écrivent. Dans un fichier bricolé, certaines tombent là où aucune figure ne tombe. */
function writes(tune: Tune): boolean {
  try {
    return compileScore(tuneSong({ ...tune, times: 1 })).notes.length === tune.notes.length;
  } catch {
    return false;
  }
}

/** Relit un air venu d'un fichier ou du navigateur. On ne garde que ce qu'on connaît ; au moindre doute, rien. */
export function readTune(value: unknown): Tune | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { title, beats, bpm, style, times, notes, instrument = "sax", recording, swing } = value as Record<string, unknown>;
  if (typeof title !== "string" || (beats !== 3 && beats !== 4 && beats !== 5) || !isStyle(style) || !isInstrument(instrument)) return undefined;
  if (!whole(bpm, SLOWEST, FASTEST) || !whole(times, 1, MOST_TIMES) || !Array.isArray(notes) || notes.length === 0) return undefined;
  const music = readRecording(recording);
  if (recording !== undefined && (!music || !real(swing, 0.4, 0.75))) return undefined;
  const { lowest, highest } = INSTRUMENTS[instrument];
  const last = MOST_BARS * beats * TICKS;
  const read: TuneNote[] = [];
  let free = earliest({ beats });
  for (const n of notes as unknown[]) {
    if (typeof n !== "object" || n === null) return undefined;
    const { midi, tick, ticks } = n as Record<string, unknown>;
    if (!whole(midi, lowest, highest) || !whole(tick, free, last) || !whole(ticks, GRID, last - tick) || tick % GRID || ticks % GRID) return undefined;
    read.push({ midi, tick, ticks });
    free = tick + ticks;
  }
  const tune: Tune = {
    title: shortTitle(plainText(title)), beats, bpm, style, times, notes: read,
    ...(instrument !== "sax" && { instrument }),
    ...(music && { recording: music, swing: swing as number }),
  };
  return writes(tune) ? tune : undefined;
}

/** Version du format : un vieux jeu refuse un fichier qu'il ne comprendrait qu'à moitié. */
const versionOf = ({ recording }: Tune): number => (recording ? 2 : 1);
/** Le fichier qu'on envoie à un ami. Il ne contient que les notes et les réglages, jamais la musique. */
export const tuneFile = (tune: Tune): string => JSON.stringify({ saxhero: versionOf(tune), tune });
export const tuneFileName = ({ title }: Pick<Tune, "title">): string => `${plainName(title)}.saxhero`;
/** Un titre sans accent ni signe, pour nommer un fichier. */
export const plainName = (title: string): string =>
  title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mon-morceau";
/** Ouvre un fichier reçu. Il vient de quelqu'un d'autre : tout est contrôlé. */
export function openTuneFile(text: string): Tune | undefined {
  try {
    const file = JSON.parse(text) as { saxhero?: unknown; tune?: unknown } | null;
    const tune = readTune(file?.tune);
    return tune && file?.saxhero === versionOf(tune) ? tune : undefined;
  } catch {
    return undefined;
  }
}

const LENGTHS: Readonly<Record<number, string>> = {
  12: "une double croche", 24: "une croche", 36: "une croche pointée", 48: "une noire", 72: "une noire pointée",
  96: "une blanche", 144: "une blanche pointée", 192: "une ronde",
};
export const lengthName = (ticks: number): string => LENGTHS[ticks] ?? `${(Math.round((ticks / TICKS) * 100) / 100).toLocaleString("fr-FR")} temps`;

// ── Retouches ────────────────────────────────────────────────────────────────
// Chacune rend une nouvelle liste, ou la même si la place manque. Les autres notes ne bougent pas.

type Notes = readonly TuneNote[];
const EIGHTH = TICKS / 2;
/** Une note ne devient jamais plus courte que ça. */
const SHORTEST = TICKS / 4;

const end = (n: TuneNote): number => n.tick + n.ticks;
const upTo = (n: TuneNote, tick: number): TuneNote => ({ ...n, ticks: tick - n.tick });
/** La croche suivante, ou celle d'avant. */
const step = (tick: number, by: 1 | -1): number => (by > 0 ? Math.floor(tick / EIGHTH) + 1 : Math.ceil(tick / EIGHTH) - 1) * EIGHTH;
/** Change quelques notes d'un coup, si toutes gardent une durée. */
function change(notes: Notes, changed: ReadonlyMap<number, TuneNote>): Notes {
  if ([...changed.values()].some((n) => n.ticks < SHORTEST)) return notes;
  return notes.map((n, i) => changed.get(i) ?? n);
}

export const repitch = (notes: Notes, i: number, midi: number, { lowest, highest }: Instrument = INSTRUMENTS.sax): Notes =>
  change(notes, new Map([[i, { ...notes[i]!, midi: Math.min(highest, Math.max(lowest, midi)) }]]));

/** La note d'avant prend la place, si elles se touchaient. */
export function erase(notes: Notes, i: number): Notes {
  const [gone, before] = [notes[i]!, notes[i - 1]];
  return notes.flatMap((n, k) => (k === i ? [] : k === i - 1 && before && end(before) === gone.tick ? [upTo(n, end(gone))] : [n]));
}

/** Plus longue ou plus courte d'une croche. Plus longue, elle retarde la suivante si elles se touchent. */
export function resize(notes: Notes, i: number, by: 1 | -1): Notes {
  const [note, next] = [notes[i]!, notes[i + 1]];
  const stop = step(end(note), by);
  return change(notes, new Map([
    [i, upTo(note, stop)],
    ...(next && stop > next.tick ? [[i + 1, { ...next, tick: stop, ticks: end(next) - stop }] as const] : []),
  ]));
}

/** Plus tôt ou plus tard d'une croche, mais pas avant `least`. Les voisines qui la touchent s'allongent ou se raccourcissent. */
export function nudge(notes: Notes, i: number, by: 1 | -1, least = -Infinity): Notes {
  const [note, before, next] = [notes[i]!, notes[i - 1], notes[i + 1]];
  const tick = step(note.tick, by);
  if (tick < least) return notes;
  // Collée à la suivante, elle le reste. Sinon elle garde sa durée, sans dépasser.
  const stop = next && end(note) === next.tick ? next.tick : Math.min(tick + note.ticks, next?.tick ?? Infinity);
  const follows = before && (end(before) === note.tick || end(before) > tick);
  return change(notes, new Map([
    [i, { ...note, tick, ticks: stop - tick }],
    ...(follows ? [[i - 1, upTo(before, tick)] as const] : []),
  ]));
}

/** Met ce qu'on vient de rejouer, entre deux barres, à la place de ce qui y était. */
export function punchIn(notes: Notes, fresh: Notes, from: number, to: number): Notes {
  const start = Math.min(from, fresh[0]?.tick ?? from);
  const kept = notes.filter((n) => n.tick < start).map((n) => (end(n) > start ? upTo(n, start) : n));
  const after = notes.filter((n) => n.tick >= to);
  const stop = after[0]?.tick ?? Infinity;
  return [...kept, ...fresh.filter((n) => n.tick < stop).map((n) => (end(n) > stop ? upTo(n, stop) : n)), ...after];
}
