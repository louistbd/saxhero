import { describe, expect, it } from "vitest";
import { midiFile, tune, type Fixture, type FixtureNote } from "./midi.fixture";
import { readMidi } from "./midi";
import { SheetError, type Sheet } from "./musicxml";
import { compileScore, type SongSource } from "./notation";
import { firstChoice, songFromSheet } from "./sheetSong";

const read = (f: Fixture): Sheet => readMidi(midiFile(f));
const song = (s: Sheet): SongSource => songFromSheet(s, { ...firstChoice(s), times: 1 });
const pitches = (s: Sheet, part = 0): string[] => s.parts[part]!.notes.map((n) => n.pitch.step + ({ 1: "#", "-1": "b" }[n.pitch.alter] ?? "") + n.pitch.octave);
const places = (s: Sheet, part = 0): number[][] => s.parts[part]!.notes.map((n) => [n.tick, n.ticks]);

/** Huit mesures simples en do. */
const AIR = "C5:4 D5:4 E5:4 G5:4 E5:2 C5:2 A4:4 C5:4 D5:4 F5:4 E5:1 G5:4 E5:4 D5:4 C5:4 A4:2 F5:2 E5:4 D5:4 B4:4 D5:4 C5:1";
const BASS: FixtureNote[] = [36, 36, 41, 36, 36, 41, 43, 36].flatMap((midi, bar) => [{ midi, tick: bar * 192, ticks: 96 }, { midi: midi + 7, tick: bar * 192 + 96, ticks: 96 }]);
const PADS: FixtureNote[] = [[60, 64, 67], [60, 64, 67], [60, 65, 69], [60, 64, 67], [60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 67]]
  .flatMap((chord, bar) => chord.map((midi) => ({ midi, tick: bar * 192, ticks: 186 })));
const HATS: FixtureNote[] = Array.from({ length: 64 }, (_, i) => ({ midi: 42, tick: i * 24, ticks: 6 }));

describe("un fichier MIDI lu", () => {
  it("donne le tempo, la mesure, l'armure, les parties et leurs notes à leur place", () => {
    const s = read({ bpm: 132, fifths: -1, title: "Rue et pluie", meters: [{ tick: 0, beats: 3, beatType: 4 }], tracks: [{ name: "Flûte", program: 73, notes: tune("F4:4 G4:8 A4:8 Bb4:4 C5:2.") }] });
    expect([s.title, Math.round(s.bpm!), s.parts.length]).toEqual(["Rue et pluie", 132, 1]);
    expect(s.parts[0]).toMatchObject({ name: "Flûte", transpose: 0, fifths: -1, beats: 3, beatType: 4, pickup: 0, ticks: 288, chords: [] });
    expect(pitches(s)).toEqual(["F4", "G4", "A4", "Bb4", "C5"]);
    expect(places(s)).toEqual([[0, 48], [48, 24], [72, 24], [96, 48], [144, 144]]);
  });
  it("lit aussi un fichier à une seule piste, où les canaux séparent les instruments", () => {
    const s = read({ format: 0, division: 96, tracks: [{ program: 32, notes: BASS }, { program: 56, notes: tune(AIR) }, { channel: 9, notes: HATS }] });
    expect(s.parts.map((p) => p.name)).toEqual(["Trompette", "Basse"]);
    expect(s.parts[0]!.notes).toHaveLength(tune(AIR).length);
  });
  it("rend leur vraie durée aux notes que les logiciels coupent un peu court, et garde les vrais silences", () => {
    const gate = (notes: FixtureNote[], ratio: number): FixtureNote[] => notes.map((n) => ({ ...n, ticks: n.ticks * ratio }));
    const line = "C5:4 D5:8 E5:8 r:4 G5:4 E5:2 r:2 C5:8 r:8 D5:8 r:8 E5:4 G5:4 C5:1";
    const exact = places(read({ tracks: [{ notes: tune(line) }] }));
    expect(exact.slice(0, 6)).toEqual([[0, 48], [48, 24], [72, 24], [144, 48], [192, 96], [384, 24]]);
    for (const ratio of [0.95, 0.88]) expect(places(read({ tracks: [{ notes: gate(tune(line), ratio) }] }))).toEqual(exact);
  });
  it("garde la note du haut des accords, et ne s'arrête pas aux notes jouées dessous", () => {
    const top = tune("E5:2 G5:2 F5:1");
    const under = tune("r:8 C4:8 G4:8 C4:8 B3:4 D4:4 A3:4 C4:4 A3:4 C4:4");
    const s = read({ tracks: [{ program: 0, notes: [...top, ...under, { midi: 72, tick: 0, ticks: 96 }] }] });
    expect(pitches(s)).toEqual(["E5", "G5", "F5"]);
    expect(places(s)).toEqual([[0, 96], [96, 96], [192, 192]]);
    expect(s.parts[0]!.everything).toHaveLength(13);
  });
  it("sépare les notes qui se chevauchent un peu quand elles descendent liées", () => {
    const legato = tune("G5:4 F5:4 E5:4 D5:4").map((n) => ({ ...n, ticks: n.ticks + 6 }));
    expect(places(read({ tracks: [{ notes: legato }] }))).toEqual([[0, 48], [48, 48], [96, 48], [144, 48]]);
  });
  it("laisse la main gauche d'un piano de côté, même quand la droite se tait", () => {
    const right = tune("r:2 E5:8 G5:8 C6:4 B5:2 G5:2 r:4 A5:8 C6:8 E6:4 D6:4 C6:1");
    const left = Array.from({ length: 16 }, (_, i) => ({ midi: i % 2 ? 55 : 43, tick: i * 48, ticks: 40 }));
    const s = read({ tracks: [{ program: 0, notes: [...right, ...left] }] });
    expect(pitches(s)).toEqual(["E5", "G5", "C6", "B5", "G5", "A5", "C6", "E6", "D6", "C6"]);
  });
  it("écrit en croches le balancement joué, et garde les vrais triolets", () => {
    const swung = tune(`${"C5:4t D5:8t ".repeat(6)}E5:4 G5:4 A5:8t G5:8t E5:8t C5:4 D5:4t E5:8t C5:4`);
    const s = read({ tracks: [{ notes: swung }] });
    expect(places(s).slice(0, 4)).toEqual([[0, 24], [24, 24], [48, 24], [72, 24]]);
    expect(places(s).slice(14, 17)).toEqual([[384, 16], [400, 16], [416, 16]]);
    expect(firstChoice(s).style).toBe("swing");
  });
  it("écrit au propre une main qui tremble", () => {
    const wobble = [5, -4, 2, -6, 4, 0, -3, 6, -2, 3, -5, 1, 5, -4, 2, -3, 4, -6, 3, -1, 2, -2];
    const s = read({ bpm: 120, tracks: [{ notes: tune(AIR).map((n, i) => ({ ...n, tick: Math.max(0, n.tick + wobble[i % wobble.length]!), ticks: n.ticks * 0.9 })) }] });
    expect(places(s)).toEqual(tune(AIR).map((n) => [n.tick, n.ticks]));
  });
  it("garde un triolet de noires, étalé sur deux temps, même au milieu de croches balancées", () => {
    const s = read({ tracks: [{ notes: tune("C5:4t D5:8t E5:4t F5:8t G5:4t F5:8t E5:4t D5:8t G5:4t F5:4t E5:4t D5:2") }] });
    expect(places(s).map(([at]) => at)).toEqual([0, 24, 48, 72, 96, 120, 144, 168, 192, 224, 256, 288]);
  });
  it("met d'abord la partie qui porte la mélodie, même sans nom", () => {
    const s = read({ tracks: [{ program: 32, notes: BASS }, { program: 48, notes: PADS }, { program: 73, notes: tune(AIR) }, { channel: 9, notes: HATS }] });
    expect(s.parts.map((p) => p.name).sort()).toEqual(["Basse", "Cordes", "Flûte"]);
    expect(s.parts[0]!.name).toBe("Flûte");
    expect(firstChoice(s).part).toBe(0);
    // Son nom passe avant tout.
    const named = read({ tracks: [{ name: "Melody", program: 0, notes: tune(AIR).map((n) => ({ ...n, midi: n.midi - 24 })) }, { name: "Violons", program: 48, notes: tune(AIR) }] });
    expect(named.parts[firstChoice(named).part]!.name).toBe("Melody");
  });
  it("saute les mesures vides du début, et reconnaît une levée écrite dans une petite mesure", () => {
    const late = read({ tracks: [{ notes: tune(AIR, 3 * 192) }, { channel: 9, notes: HATS }] });
    expect([late.parts[0]!.notes[0]!.tick, late.parts[0]!.ticks]).toEqual([0, 8 * 192]);
    const upbeat = read({ meters: [{ tick: 0, beats: 1, beatType: 4 }, { tick: 48, beats: 4, beatType: 4 }], tracks: [{ notes: tune(`G4:4 ${AIR}`) }] });
    expect([upbeat.parts[0]!.pickup, upbeat.parts[0]!.ticks, upbeat.parts[0]!.beats]).toEqual([48, 48 + 8 * 192, 4]);
  });
  it("garde les barres en place après une mesure plus courte", () => {
    const s = read({ meters: [{ tick: 0, beats: 4, beatType: 4 }, { tick: 384, beats: 2, beatType: 4 }, { tick: 480, beats: 4, beatType: 4 }], tracks: [{ notes: tune("C5:1 D5:1 E5:2 F5:1 G5:1 C5:1") }] });
    expect(places(s).map(([tick]) => tick)).toEqual([0, 192, 384, 576, 768, 960]);
  });
  it("retrouve la tonalité quand le fichier ne la dit pas, et écrit les bonnes altérations", () => {
    const flat = (notes: readonly FixtureNote[], by: number): FixtureNote[] => notes.map((n) => ({ ...n, midi: n.midi + by }));
    const s = read({ tracks: [{ notes: flat(tune(AIR), 3) }, { program: 32, notes: flat(BASS, 3) }, { program: 0, notes: flat(PADS, 3) }] });
    expect(s.parts[0]!.fifths).toBe(-3);
    expect(pitches(s).slice(0, 5)).toEqual(["Eb5", "F5", "G5", "Bb5", "G5"]);
    // « Do majeur » est ce qu'écrit un logiciel qui n'en sait rien.
    expect(read({ fifths: 0, tracks: [{ notes: flat(tune(AIR), 4) }, { program: 32, notes: flat(BASS, 4) }] }).parts[0]!.fifths).toBe(4);
    // En la mineur, la sensible est un sol dièse.
    expect(pitches(read({ fifths: 0, minor: true, tracks: [{ notes: tune("A4:4 C5:4 E5:4 G#4:4 A4:1 E5:4 D5:4 C5:4 B4:4 A4:1") }] }))[3]).toBe("G#4");
  });
  it("garde les repères du fichier", () => {
    const s = read({ marks: [{ tick: 0, name: "Couplet" }, { tick: 4 * 192, name: "Refrain" }], tracks: [{ notes: tune(AIR) }] });
    expect(s.parts[0]!.marks).toEqual([{ tick: 0, name: "Couplet" }, { tick: 768, name: "Refrain" }]);
  });
  it("prend le tempo qui dure le plus longtemps : un ralenti final ne compte pas", () => {
    const tempos = [{ tick: 0, bpm: 90 }, { tick: 192, bpm: 132 }, { tick: 192 * 7, bpm: 70 }, { tick: 192 * 7 + 96, bpm: 40 }];
    expect(read({ tempos, tracks: [{ notes: tune(AIR) }] }).bpm).toBeCloseTo(132, 1);
  });
  it("explique ce qui ne va pas", () => {
    const said = (bytes: Uint8Array): string => { try { readMidi(bytes); } catch (e) { return e instanceof SheetError ? e.message : `autre : ${String(e)}`; } return ""; };
    expect(said(new Uint8Array([1, 2, 3]))).toMatch(/abîmé/);
    expect(said(midiFile({ tracks: [{ notes: tune(AIR) }] }).slice(0, 40))).toMatch(/abîmé|aucune note/);
    expect(said(midiFile({ tracks: [{ channel: 9, notes: HATS }] }))).toMatch(/batterie/);
    expect(said(midiFile({ tracks: [] }))).toMatch(/aucune note/);
    expect(said(midiFile({ tracks: [{ notes: [...tune(AIR), { midi: 72, tick: 5_000_000, ticks: 48 }] }] }))).toMatch(/trop long/);
  });
  it("ne se bloque jamais sur un fichier abîmé", () => {
    const good = midiFile({ tracks: [{ notes: tune(AIR) }, { program: 32, notes: BASS }] });
    let seed = 7;
    const chance = (): number => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
    for (let i = 0; i < 100; i++) {
      const bytes = good.slice(0, chance() < 0.3 ? Math.floor(chance() * good.length) : good.length);
      for (let k = Math.floor(chance() * 6); k > 0; k--) bytes[Math.floor(chance() * bytes.length)] = Math.floor(chance() * 256);
      try { const sheet = readMidi(bytes); songFromSheet(sheet, firstChoice(sheet)); } catch (e) { if (!(e instanceof SheetError)) throw e; }
    }
  });
});

describe("morceau tiré d'un fichier MIDI", () => {
  it("dit ce qu'on entend : une partie nommée « Alto Sax » n'est pas transposée deux fois", () => {
    const made = song(read({ tracks: [{ name: "Alto Sax", program: 65, notes: tune(AIR) }, { program: 32, notes: BASS }] }));
    const first = compileScore(made).notes[0]!;
    // Do entendu, la écrit.
    expect((first.midi - 9) % 12).toBe(0);
    expect(made.fifths).toBe(3);
  });
  it("retrouve les accords dans la basse et l'accompagnement", () => {
    const made = song(read({ tracks: [{ notes: tune(AIR) }, { program: 32, notes: BASS }, { program: 0, notes: PADS }] }));
    expect(made.chords.split(" | ").slice(2, 10)).toEqual(["C", "C", "F", "C", "C", "F", "G", "C"]);
  });
  it("choisit un orchestre qui va avec les croches droites", () => {
    const straight = tune("C5:8 D5:8 E5:8 G5:8 E5:4 C5:4 ".repeat(8));
    expect(firstChoice(read({ bpm: 80, tracks: [{ notes: straight }, { channel: 9, notes: HATS }] })).style).toBe("soul");
    expect(firstChoice(read({ bpm: 124, tracks: [{ notes: straight }, { channel: 9, notes: HATS }] })).style).not.toBe("swing");
  });
});
