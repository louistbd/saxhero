/** Chaque morceau du jeu, joué par tout l'orchestre dans un fichier MIDI, puis relu : retrouve-t-on la mélodie et les accords ? */
import { describe, expect, it } from "vitest";
import { arrange, type Part } from "../audio/band";
import { midiFile, type FixtureNote } from "../core/midi.fixture";
import { readMidi } from "../core/midi";
import { compileScore, parseChords, swingTick, TICKS, type SongSource } from "../core/notation";
import { firstChoice, songFromSheet } from "../core/sheetSong";
import { SONGS } from "./index";

const PROGRAM: Record<Part, number> = { bass: 32, ebass: 33, piano: 0, keys: 4, guitar: 25, banjo: 105, strings: 48, horn: 61 };
type Hand = (tick: number, i: number) => number;

/** Un faux hasard, toujours le même. */
const shake = (i: number): number => { const x = Math.sin(i * 12.9898) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

function fileOf(song: SongSource, move: Hand): Uint8Array<ArrayBuffer> {
  const score = compileScore(song);
  const place = (n: FixtureNote, i: number): FixtureNote => { const tick = Math.max(0, move(n.tick, i)); return { ...n, tick, ticks: Math.max(3, move(n.tick + n.ticks, i) - tick) * 0.93 }; };
  // Le jeu n'écrit pas l'armure dans ce fichier : à lui de la retrouver.
  const band = new Map<string, FixtureNote[]>();
  for (const e of arrange(score)) band.set(e.part, [...(band.get(e.part) ?? []), e.part === "drums" ? { midi: 42, tick: e.tick, ticks: 6 } : { midi: e.midi, tick: e.tick, ticks: e.ticks, velocity: Math.round(30 + 60 * Math.min(1, e.gain)) }]);
  const tracks = [...band].map(([part, notes]) => ({ ...(part === "drums" ? { channel: 9 } : { program: PROGRAM[part as Part] }), notes: notes.map(place) }));
  return midiFile({ bpm: song.bpm, meters: [{ tick: 0, beats: song.beats, beatType: song.beatUnit }], tracks: [...tracks, { program: 73, notes: score.notes.map((n) => ({ midi: n.midi - 9, tick: n.tick, ticks: n.ticks })).map(place) }] });
}

interface Found {
  /** Parts de la mélodie, des durées et des temps d'accords retrouvés. */
  readonly notes: number;
  readonly lengths: number;
  readonly chords: number;
  readonly key: boolean;
  readonly error: string;
}
function compare(song: SongSource, bytes: Uint8Array): Found {
  const none = { notes: 0, lengths: 0, chords: 0, key: false };
  try {
    const sheet = readMidi(bytes);
    const choice = { ...firstChoice(sheet), times: 1 };
    const back = compileScore(songFromSheet(sheet, choice));
    const own = compileScore(song);
    if (sheet.parts[choice.part]!.name !== "Flûte") return { ...none, error: `${song.id} : la mélodie n'est pas la bonne partie` };
    const bar = own.measures[0]!.ticks;
    // Le jeu peut changer d'octave, et ajouter ou retirer des mesures au début.
    let best = { found: 0, lengths: 0, shift: 0 };
    for (let k = -12; k <= 12; k++) {
      const at = new Map(back.notes.map((n) => [n.tick + k * bar, n]));
      const same = own.notes.filter((n) => at.has(n.tick) && at.get(n.tick)!.midi % 12 === n.midi % 12);
      if (same.length > best.found) best = { found: same.length, lengths: same.filter((n) => at.get(n.tick)!.ticks === n.ticks).length, shift: k };
    }
    const beats = own.measures.flatMap((m) => Array.from({ length: m.ticks / TICKS }, (_, b) => m.tick + b * TICKS)).filter((t) => own.notes.some((n) => n.tick < t + bar && n.tick + n.ticks > t - bar));
    const chordAt = (score: typeof own, tick: number): string | undefined => score.chords.findLast((c) => c.tick <= tick)?.symbol;
    const pairs = beats.flatMap((t) => { const [a, b] = [chordAt(own, t), chordAt(back, t - best.shift * bar)]; return a && b ? [[parseChords(a), parseChords(b)] as const] : []; });
    const third = (c: ReturnType<typeof parseChords>): boolean => c.intervals.includes(3);
    return {
      notes: best.found / own.notes.length, lengths: best.lengths / own.notes.length, key: back.song.fifths === song.fifths,
      chords: pairs.filter(([a, b]) => a.root === b.root && third(a) === third(b)).length / pairs.length, error: "",
    };
  } catch (e) { return { ...none, error: `${song.id} : ${String(e)}` }; }
}

const mean = (all: readonly Found[], f: (r: Found) => number): number => all.reduce((sum, r) => sum + f(r), 0) / all.length;
const some = (from: number): readonly SongSource[] => SONGS.filter((_, i) => i % 5 === from);

describe("un morceau du jeu, écrit en MIDI puis relu", () => {
  it("garde sa mélodie note pour note, son armure et presque tous ses accords", () => {
    const all = some(0).map((s) => compare(s, fileOf(s, (t) => t)));
    expect(all.filter((r) => r.error !== "")).toEqual([]);
    expect(mean(all, (r) => r.notes)).toBeGreaterThan(0.99);
    expect(mean(all, (r) => r.lengths)).toBeGreaterThan(0.94);
    expect(mean(all, (r) => (r.key ? 1 : 0))).toBeGreaterThan(0.9);
    expect(mean(all, (r) => r.chords)).toBeGreaterThan(0.85);
  });
  it("même balancé, et joué par des mains qui tremblent", () => {
    const all = some(2).map((s) => compare(s, fileOf(s, (t, i) => swingTick(t, s.swing) + shake(i) * 0.02 * (s.bpm / 60) * TICKS)));
    expect(all.filter((r) => r.error !== "")).toEqual([]);
    expect(mean(all, (r) => r.notes)).toBeGreaterThan(0.98);
    expect(mean(all, (r) => r.lengths)).toBeGreaterThan(0.93);
    expect(mean(all, (r) => r.chords)).toBeGreaterThan(0.75);
  });
});
