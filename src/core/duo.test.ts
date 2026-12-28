import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { chordsOf, harmonyAt } from "./chorus";
import { hasSecondVoice, partKey, secondVoice } from "./duo";
import { INSTRUMENTS, type InstrumentId } from "./instruments";
import { compileScore, TICKS, type ScoreNote, type SongSource } from "./notation";
import { songFor } from "./transpose";

const base = SONGS.find((s) => s.id === "georgia")!;
/** Un air en do écrit, avec ses accords réels à l'alto : mi♭ y sonne comme un do écrit. */
const tune = (melody: string, chords: string, more: Partial<SongSource> = {}): SongSource => ({ ...base, title: "Essai", fifths: 0, melody, chords, arrangement: "", ...more });
const pitches = (song: SongSource): string => compileScore(song).notes.map(({ pitch: { step, alter, octave } }) => step + ["b", "", "#"][alter + 1] + octave).join(" ");

interface Pair {
  readonly air: ScoreNote;
  readonly second: ScoreNote;
  /** Elle bouge sous la note que tient l'air. */
  readonly inside: boolean;
}
/** Chaque note de la deuxième voix, avec celle de l'air qu'elle accompagne. */
function both(song: SongSource): Pair[] {
  const air = compileScore(song).notes;
  return compileScore(secondVoice(song, "trompette")).notes.map((second) => {
    const under = air.findLast((n) => n.tick <= second.tick)!;
    return { air: under, second, inside: under.tick !== second.tick };
  });
}
const gap = ({ air, second }: Pair): number => Math.abs(air.midi - second.midi);
const share = (list: readonly boolean[]): number => list.filter(Boolean).length / list.length;

describe("la deuxième voix", () => {
  it("suit l'air en sixtes ou en tierces, avec les notes de l'accord", () => {
    // Do ré mi sur un accord de do : la voix du dessous fait mi fa sol.
    expect(pitches(secondVoice(tune("C5:4 D5:4 E5:2 | D5:2 C5:2", "Eb | Bb7 Eb"), "trompette"))).toBe("E4 F4 G4 F4 E4");
  });
  it("garde l'air à part, pour l'autre musicien, et ne change rien d'autre", () => {
    const song = tune("C5:4 D5:4 E5:2 | D5:2 C5:2", "Eb | Bb7 Eb");
    const { melody, lead, ...rest } = secondVoice(song, "trompette");
    const { melody: air, ...same } = song;
    expect(lead).toEqual({ melody: air, voice: "trompette" });
    expect(melody).not.toBe(air);
    expect(rest).toEqual(same);
  });
  it("a ses propres records et ses propres leçons", () => {
    expect([partKey("georgia", false), partKey("georgia", true)]).toEqual(["georgia", "georgia/duo"]);
  });
  it("écrit une note tenue par une liaison comme une seule note", () => {
    const song = tune("r:4 E5:4 G5:2~ | G5:4 E5:8t D5:8t C5:8t C5:2", "Eb | Eb");
    const second = secondVoice(song, "trompette");
    expect(second.melody.replace(/[A-G][#b]?\d/g, "?")).toBe(song.melody.replace(/[A-G][#b]?\d/g, "?"));
    expect(compileScore(second).notes).toHaveLength(6);
  });
  it("bouge quand l'accord change sous une note tenue", () => {
    // Un sol tenu, de do à sol 7 puis à do : le mi descend au ré, et y remonte.
    expect(secondVoice(tune("G4:1 | G4:2. E4:4", "Eb Bb7 | Eb"), "trompette").melody).toBe("E4:2 D4:2 | E4:2. C4:4");
    // Une liaison s'ouvre là où l'accord change ; ailleurs, elle reste.
    expect(secondVoice(tune("r:2 G4:2~ | G4:2~ G4:4 r:4 | G4:1~ | G4:1", "Eb | Bb7 | Eb | Eb"), "trompette").melody).toBe("r:2 E4:2 | D4:2~ D4:4 r:4 | E4:1~ | E4:1");
  });
  it("passe au-dessus quand l'air descend trop bas pour l'instrument", () => {
    const low = both(tune("C4:4 Bb3:4 C4:2 | C4:1", "Eb | Eb"));
    expect(low.every(({ air, second }) => second.midi > air.midi)).toBe(true);
  });
  it("sur la musique du joueur, le disque garde l'air : pas d'autre musicien", () => {
    const beats = Array.from({ length: 9 }, (_, i) => i / 2);
    const song = tune("C5:4 D5:4 E5:2 | D5:2 C5:2", "Eb | Bb7 Eb", { recording: { id: "a", file: "a.mp3", seconds: 30, gain: 1, cents: 0, beats, chords: "Eb Eb Eb Eb Bb7 Bb7 Eb Eb".split(" ") } });
    const second = secondVoice(song, "trompette");
    expect(second.lead).toEqual({ melody: song.melody });
    expect(pitches(second)).toBe("E4 F4 G4 F4 E4");
    expect(second.recording).toBe(song.recording);
    // Alors on ne le baisse pas : plus personne ne jouerait l'air.
    expect(secondVoice({ ...song, hush: true }, "trompette")).toEqual(second);
  });
  it("ne se fait pas sur une musique dont on ne connaît pas les accords, ni sans air", () => {
    const mine = { ...base, recording: { id: "x" } } as unknown as SongSource;
    expect([hasSecondVoice(mine), hasSecondVoice(base)]).toEqual([false, true]);
    expect(secondVoice(mine, "trompette")).toBe(mine);
    const silent = tune("r:1 | r:1", "Eb | Eb");
    expect(secondVoice(silent, "trompette")).toBe(silent);
  });
});

describe.each(["sax", "trompette"] as const)("sur tous les morceaux, %s", (id: InstrumentId) => {
  const pairs = SONGS.map((s) => songFor(s, id)).map((song) => ({ song, pair: both(song) }));

  it("part avec chaque note de l'air, s'arrête avec elle, et tient dans l'instrument", () => {
    for (const { song, pair } of pairs) {
      const air = compileScore(song).notes;
      expect(pair.filter((p) => !p.inside).map(({ second }) => second.tick), song.title).toEqual(air.map((n) => n.tick));
      const ends = new Set(pair.map(({ second }) => second.tick + second.ticks));
      expect(air.every((n) => ends.has(n.tick + n.ticks)), song.title).toBe(true);
      // Quand elle bouge toute seule, elle laisse au joueur au moins un temps par note.
      expect(pair.filter((p) => p.inside && p.second.ticks < TICKS).length, song.title).toBe(0);
      expect(pair.every(({ second: { midi } }) => midi >= INSTRUMENTS[id].lowest && midi <= INSTRUMENTS[id].highest), song.title).toBe(true);
    }
  });
  it("ne frotte jamais avec l'air, et le suit surtout en tierces et en sixtes", () => {
    for (const { song, pair } of pairs) {
      expect(pair.filter((p) => [0, 1, 2, 11, 13, 14].includes(gap(p))).map(({ air }) => air.measure + 1), `${song.title}, mesures`).toEqual([]);
      expect(share(pair.map((p) => [3, 4, 8, 9, 15, 16].includes(gap(p)))), song.title).toBeGreaterThan(0.7);
    }
  });
  it("tient une note de l'accord quand l'air en tient une", () => {
    for (const { song, pair } of pairs) {
      const chords = chordsOf(song);
      const wrong = pair.filter(({ air, second: { tick, ticks, midi } }) => {
        const fits = (note: number): boolean => [tick, tick + ticks - 1].some((at) => harmonyAt(chords, at).tones.has(note % 12));
        return ticks >= TICKS * 1.5 && fits(air.midi) && !fits(midi);
      });
      // Tout en bas de l'instrument, il ne reste parfois qu'une sixte ajoutée.
      expect(wrong.length, `${song.title}, mesures ${wrong.map(({ second }) => second.measure + 1).join(", ")}`).toBeLessThanOrEqual(4);
    }
  });
  it("se chante : ni grand saut, ni note qui se répète pendant que l'air avance", () => {
    for (const { song, pair } of pairs) {
      const steps = pair.slice(1).map(({ air, second }, i) => [Math.abs(air.midi - pair[i]!.air.midi), Math.abs(second.midi - pair[i]!.second.midi)] as const);
      expect(Math.max(...steps.map(([, by]) => by)), song.title).toBeLessThanOrEqual(12);
      expect(share(steps.map(([air, by]) => air > 0 && by === 0)), song.title).toBeLessThan(0.2);
    }
  });
});
