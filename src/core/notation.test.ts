import { describe, expect, it } from "vitest";
import { compileScore, keyAlter, makeTimeline, parseChords, TICKS, type SongSource } from "./notation";

const song = (over: Partial<SongSource>): SongSource => ({
  id: "t", title: "Test", credit: "", level: "Facile", mood: "Essai", preview: { from: 1, to: 1 }, reed: "2",
  bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0,
  melody: "C5:4 D5:4 E5:2 | r:4 C5:2.", chords: "C | C", sections: [{ name: "A", from: 1, to: 2 }],
  style: "swing", ...over,
});

describe("notation", () => {
  it("place les notes et les silences", () => {
    const s = compileScore(song({}));
    expect(s.notes.map((n) => [n.midi, n.tick, n.ticks])).toEqual([
      [72, 0, TICKS], [74, TICKS, TICKS], [76, 2 * TICKS, 2 * TICKS], [72, 5 * TICKS, 3 * TICKS],
    ]);
    expect(s.symbols.filter((x) => x.kind === "rest")).toHaveLength(1);
    expect(s.measures.map((m) => m.tick)).toEqual([0, 4 * TICKS]);
  });
  it("refuse une mesure fausse en disant laquelle", () => {
    expect(() => compileScore(song({ melody: "C5:4 D5:4 | r:1", chords: "C | C" }))).toThrow(/mesure 1/i);
  });
  it("refuse un nombre d'accords différent du nombre de mesures", () => {
    expect(() => compileScore(song({ chords: "C" }))).toThrow(/accords/i);
  });
  it("réunit les notes liées en une seule note à jouer", () => {
    const s = compileScore(song({ melody: "C5:2 D5:2~ | D5:2 E5:2" }));
    expect(s.notes).toHaveLength(3);
    expect(s.notes[1]!.ticks).toBe(4 * TICKS);
    expect(s.symbols.filter((x) => x.kind === "note")).toHaveLength(4);
    expect(() => compileScore(song({ melody: "C5:2 D5:2~ | E5:1" }))).toThrow(/liaison/i);
  });
  it("comprend triolets et notes pointées", () => {
    const s = compileScore(song({ melody: "C5:8t D5:8t E5:8t C5:4. D5:8 E5:4 | r:1" }));
    expect(s.notes[2]!.tick).toBe((2 * TICKS) / 3);
    expect(s.notes[3]!.ticks).toBe(1.5 * TICKS);
  });
  it("groupe les croches par temps", () => {
    const s = compileScore(song({ melody: "C5:8 D5:8 E5:16 F5:16 G5:8 r:8 C5:8 C5:4 | r:1" }));
    const beams = s.symbols.slice(0, 7).map((x) => x.beam);
    expect(beams[0]).toBe(beams[1]);
    expect(beams[2]).toBe(beams[4]);
    expect(beams[0]).not.toBe(beams[2]);
    expect(beams[6]).toBeUndefined();
  });
  it("n'écrit que les altérations utiles", () => {
    // fa majeur : si♭ à la clé.
    const s = compileScore(song({ fifths: -1, melody: "Bb4:4 B4:4 B4:4 Bb4:4 | Bb4:1" }));
    expect(s.symbols.map((x) => x.accidental)).toEqual([undefined, "natural", undefined, "flat", undefined]);
    expect(keyAlter(1, "F")).toBe(1);
    expect(keyAlter(-1, "B")).toBe(-1);
    expect(keyAlter(-1, "E")).toBe(0);
  });
});

describe("temps", () => {
  it("convertit les positions en secondes selon la vitesse", () => {
    const s = compileScore(song({}));
    expect(makeTimeline(s, 1).seconds(4 * TICKS)).toBeCloseTo(2);
    expect(makeTimeline(s, 0.5).seconds(4 * TICKS)).toBeCloseTo(4);
    expect(makeTimeline(s, 1).seconds(-4 * TICKS)).toBeCloseTo(-2);
  });
  it("fait balancer les croches sans toucher aux temps ni aux triolets", () => {
    const s = compileScore(song({ swing: 2 / 3, melody: "C5:8 D5:8 C5:8t D5:8t E5:8t C5:2 | r:1" }));
    const t = makeTimeline(s, 1);
    expect(t.notes[1]!.start).toBeCloseTo(0.5 * (2 / 3));
    expect(t.notes[2]!.start).toBeCloseTo(0.5);
    expect(t.notes[3]!.start).toBeCloseTo(0.5 + 0.5 / 3);
    expect(t.notes[0]!.end).toBeCloseTo(t.notes[1]!.start);
  });
});

describe("temps musical", () => {
  it("compte les temps, balancement ou pas, même avant le début", () => {
    const t = makeTimeline(compileScore(song({ swing: 0.6 })), 0.5);
    expect(t.beat(t.seconds(3 * TICKS))).toBeCloseTo(3);
    expect(t.beat(t.seconds(-4 * TICKS))).toBeCloseTo(-4);
  });
  it("compte des croches à six huit et des blanches à deux deux", () => {
    const six = makeTimeline(compileScore(song({ beats: 6, beatUnit: 8, melody: "C5:4. D5:4. | r:2.", chords: "C | C" })), 1);
    expect(six.beat(six.seconds(3 * TICKS))).toBeCloseTo(6);
    const two = makeTimeline(compileScore(song({ beats: 2, beatUnit: 2 })), 1);
    expect(two.beat(two.seconds(4 * TICKS))).toBeCloseTo(2);
  });
});

describe("un morceau posé sur un enregistrement", () => {
  /** Un temps par demi-seconde, puis la musique ralentit. */
  const recording = { id: "essai", file: "essai.mp3", seconds: 8, gain: 1, cents: 0, beats: [0.5, 1, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5] };
  const on = (over: Partial<typeof recording> = {}, speed = 1, swing = 0.5) => makeTimeline(compileScore(song({ swing, recording: { ...recording, ...over } })), speed);

  it("suit chaque temps du fichier", () => {
    const t = on();
    expect([0, 1, 2, 3, 4, 7].map((k) => t.seconds(k * TICKS)).map((v) => Math.round(v * 1000) / 1000)).toEqual([0, 0.5, 1, 1.6, 2.2, 4]);
    expect(t.notes[1]!.start).toBeCloseTo(0.5);
    expect(t.notes[2]!.end).toBeCloseTo(2.2);
  });
  it("garde la vitesse du bout au-delà des temps connus", () => {
    const t = on();
    expect(t.seconds(-2 * TICKS)).toBeCloseTo(-1);
    expect(t.seconds(9 * TICKS)).toBeCloseTo(5.2);
    expect(t.duration).toBeCloseTo(4.6);
  });
  it("balance les croches entre deux vrais temps", () => {
    expect(on({}, 1, 0.6).seconds(2.5 * TICKS)).toBeCloseTo(1 + 0.6 * 0.6);
  });
  it("s'étire quand on ralentit, et quand le disque est trop haut", () => {
    expect(on({}, 0.5).seconds(3 * TICKS)).toBeCloseTo(3.2);
    expect(on({ cents: 100 }).seconds(3 * TICKS)).toBeCloseTo(1.6 * 2 ** (1 / 12));
  });
  it("sait à quel temps on en est, partout", () => {
    const t = on({ cents: -20 }, 0.7);
    for (const k of [-3, 0, 0.5, 2.25, 6, 9]) expect(t.beat(t.seconds(k * TICKS))).toBeCloseTo(k);
  });
});

describe("accords", () => {
  it("répartit les accords dans la mesure", () => {
    const s = compileScore(song({ chords: "Ab Db7 | Bbm7" }));
    expect(s.chords.map((c) => [c.symbol, c.tick, c.ticks])).toEqual([
      ["Ab", 0, 2 * TICKS], ["Db7", 2 * TICKS, 2 * TICKS], ["Bbm7", 4 * TICKS, 4 * TICKS],
    ]);
  });
  it("à cinq temps, réunit un accord répété : trois temps, puis deux", () => {
    const five = compileScore(song({ beats: 5, melody: "C5:2. C5:2 | C5:2.~ C5:2", chords: "Cm7 Cm7 Cm7 F7 F7 | Cm7" }));
    expect(five.chords.map((c) => [c.symbol, c.tick, c.ticks])).toEqual([["Cm7", 0, 144], ["F7", 144, 96], ["Cm7", 240, 240]]);
  });
  it("lit fondamentale et notes", () => {
    expect(parseChords("Bb7")).toEqual({ root: 10, bass: 10, intervals: [0, 4, 7, 10] });
    expect(parseChords("C/E").bass).toBe(4);
    // La basse et le piano cherchent la quinte à la troisième place, dans tous les accords.
    expect(parseChords("C13").intervals).toEqual([0, 4, 7, 10, 14, 21]);
    expect(() => parseChords("Hz")).toThrow();
  });
});
