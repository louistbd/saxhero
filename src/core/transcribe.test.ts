import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { compileScore, makeTimeline } from "./notation";
import { firstChoice, songFromSheet } from "./sheetSong";
import { liveSong, Recorder, tuneSheet, writeDown, type Played, type TuneNote } from "./transcribe";

const SWING = { bpm: 120, swing: 0.62 };
const STRAIGHT = { bpm: 120, swing: 0.5 };
/** Des attaques en temps (0 = premier temps), tenues jusqu'à la suivante. À 120, un temps dure une demi-seconde. */
const played = (beats: readonly number[], last = 1): Played[] =>
  beats.map((b, i) => ({ midi: 67 + (i % 5), start: b / 2, end: (beats[i + 1] ?? b + last) / 2, legato: i > 0 }));
const ticks = (notes: readonly TuneNote[]): number[] => notes.map((n) => n.tick);
const lengths = (notes: readonly TuneNote[]): number[] => notes.map((n) => n.ticks);
/** Des doigts humains : un peu avant, un peu après, toujours pareil. */
const wobble = (i: number): number => [0.011, -0.024, 0.03, -0.008, 0.019, -0.031, 0.004, 0.026, -0.017][i % 9]!;
const human = (notes: readonly Played[], late = 0): Played[] =>
  notes.map((n, i) => ({ ...n, start: n.start + wobble(i) + late, end: n.end + wobble(i + 1) + late }));

describe("ce qu'on joue", () => {
  it("ouvre une note quand le souffle ou les doigts changent, et la ferme quand ça s'arrête", () => {
    const r = new Recorder();
    r.input(0, 1, 67);
    r.input(0.5, 1, 69);
    r.input(0.6, 1, 69);
    r.input(1, 2, 69);
    r.input(1.4, 0, 69);
    r.input(2, 3, 71);
    expect(r.notes(2.5)).toEqual([
      { midi: 67, start: 0, end: 0.5, legato: false }, { midi: 69, start: 0.5, end: 1, legato: true },
      { midi: 69, start: 1, end: 1.4, legato: false }, { midi: 71, start: 2, end: 2.5, legato: false },
    ]);
  });
});

describe("notes écrites", () => {
  it("écrit des noires et des croches jouées à peu près en place", () => {
    const beats = [0, 1, 2, 2.5, 3, 4, 5.5, 6, 7];
    expect(ticks(writeDown(human(played(beats)), STRAIGHT))).toEqual(beats.map((b) => b * 48));
  });
  it("comprend le balancement : la deuxième croche vient tard, et s'écrit croche", () => {
    for (const late of [0.58, 0.62, 0.67]) expect(ticks(writeDown(played([0, late, 1, 1 + late, 2, 2 + late, 3]), SWING))).toEqual([0, 24, 48, 72, 96, 120, 144]);
  });
  it("reconnaît un triolet et des doubles croches", () => {
    expect(ticks(writeDown(human(played([0, 1, 4 / 3, 5 / 3, 2])), SWING))).toEqual([0, 48, 64, 80, 96]);
    expect(ticks(writeDown(human(played([0, 0.25, 0.5, 0.75, 1, 1.75, 2])), STRAIGHT))).toEqual([0, 12, 24, 36, 48, 84, 96]);
  });
  it("reconnaît un triolet de noires, étalé sur deux temps", () => {
    const beats = [0, 2 / 3, 4 / 3, 2, 3, 4, 14 / 3, 16 / 3, 6, 6.5, 7];
    const written = beats.map((b) => Math.round(b * 48));
    expect(ticks(writeDown(played(beats), STRAIGHT))).toEqual(written);
    expect(ticks(writeDown(human(played(beats.map((b) => (b === 6.5 ? 6 + SWING.swing : b)))), SWING))).toEqual(written);
  });
  it("oublie les notes de passage, quand les doigts n'arrivent pas ensemble", () => {
    const notes: Played[] = [
      { midi: 71, start: 0, end: 0.03, legato: false }, { midi: 69, start: 0.03, end: 0.05, legato: true }, { midi: 67, start: 0.05, end: 0.5, legato: true },
      { midi: 69, start: 0.5, end: 0.96, legato: true }, { midi: 71, start: 0.96, end: 1, legato: true },
    ];
    expect(writeDown(notes, STRAIGHT)).toEqual([{ midi: 67, tick: 0, ticks: 48 }, { midi: 69, tick: 48, ticks: 48 }]);
    // Un doigt qui tremble au milieu d'une note ne la coupe pas.
    const shaky: Played[] = [{ midi: 67, start: 0, end: 0.4, legato: false }, { midi: 65, start: 0.4, end: 0.43, legato: true }, { midi: 67, start: 0.43, end: 1, legato: true }];
    expect(writeDown(shaky, STRAIGHT)).toEqual([{ midi: 67, tick: 0, ticks: 96 }]);
  });
  it("ne prend pas une main qui se pose lentement pour des notes, ni un glissé pour un long début", () => {
    const run = (midis: readonly number[], each: number, last: number): Played[] =>
      midis.map((midi, i) => ({ midi, start: 1 + i * each, end: i === midis.length - 1 ? last : 1 + (i + 1) * each, legato: i > 0 }));
    expect(writeDown(run([71, 69, 67], 0.05, 1.5), STRAIGHT)).toEqual([{ midi: 67, tick: 96, ticks: 48 }]);
    // Huit notes en un tiers de seconde : la dernière commence là où elle se pose, pas là où le glissé est parti.
    expect(writeDown(run([60, 62, 64, 65, 67, 69, 71, 72], 0.07, 2.5), STRAIGHT)).toEqual([{ midi: 72, tick: 144, ticks: 96 }]);
  });
  it("remplit les petits trous entre deux notes, et garde les vrais silences", () => {
    const short = (start: number, end: number): Played => ({ midi: 67, start: start / 2, end: end / 2, legato: false });
    // Des noires détachées restent des noires ; une note suivie de deux temps de silence s'arrête sur un temps.
    const notes = writeDown([short(0, 0.5), short(1, 1.5), short(2, 2.4), short(5, 6.8), short(8, 11.9)], STRAIGHT);
    expect([ticks(notes), lengths(notes)]).toEqual([[0, 48, 96, 240, 384], [48, 48, 48, 96, 192]]);
    // Une croche en l'air, courte, puis rien.
    expect(writeDown([short(0, 1), short(1.5, 1.7), short(4, 5)], STRAIGHT)[1]).toEqual({ midi: 67, tick: 72, ticks: 24 });
  });
  it("rattrape des doigts toujours en retard, ou toujours en avance", () => {
    const beats = [0, 1, 1.5, 2, 3, 4, 4.5, 5, 6, 7];
    for (const late of [0.07, -0.06]) expect(ticks(writeDown(human(played(beats), late), STRAIGHT))).toEqual(beats.map((b) => b * 48));
  });
  it("garde ce qui est joué pendant le décompte : c'est une levée", () => {
    expect(ticks(writeDown(human(played([-1.5, -1, -0.5, 0, 2])), STRAIGHT))).toEqual([-72, -48, -24, 0, 96]);
  });
  it("ne plante sur rien : aucune note, une seule, deux au même instant", () => {
    expect(writeDown([], STRAIGHT)).toEqual([]);
    expect(writeDown(played([0]), STRAIGHT)).toEqual([{ midi: 67, tick: 0, ticks: 48 }]);
    const both = writeDown([{ midi: 67, start: 0, end: 0.001, legato: false }, { midi: 69, start: 0.001, end: 0.4, legato: false }], STRAIGHT);
    expect(both.every((n) => n.ticks > 0)).toBe(true);
  });
  it("réécrit les morceaux du jeu joués par des mains humaines", () => {
    let right = 0;
    let all = 0;
    for (const song of SONGS) {
      const score = compileScore(song);
      const take = human(makeTimeline(score, 1).notes.map((n) => ({ midi: n.midi, start: n.start, end: n.end - 0.02, legato: false })));
      const found = new Map(writeDown(take, song).map((n) => [n.tick, n.midi]));
      for (const n of score.notes) { all++; if (found.get(n.tick) === n.midi) right++; }
    }
    expect(right / all).toBeGreaterThan(0.985);
  });
});

describe("partition tirée de ce qu'on joue", () => {
  const melody = (notes: readonly TuneNote[], beats: 3 | 4 | 5 = 4): string[] => {
    const sheet = tuneSheet(notes, { title: "Mon air", beats, bpm: 120 });
    return songFromSheet(sheet, { ...firstChoice(sheet), times: 1 }).melody.split(" | ");
  };
  const quarters = (midis: readonly number[], from = 0): TuneNote[] => midis.map((midi, i) => ({ midi, tick: from + i * 48, ticks: 48 }));

  it("trouve l'armure et écrit les bonnes altérations", () => {
    // Sol majeur : fa♯, jamais sol♭. Fa majeur : si♭, jamais la♯.
    const g = tuneSheet(quarters([67, 69, 71, 72, 74, 76, 78, 79]), { title: "", beats: 4, bpm: 120 });
    expect([g.parts[0]!.fifths, g.parts[0]!.transpose]).toEqual([1, -9]);
    expect(melody(quarters([67, 69, 71, 72, 74, 76, 78, 79]))[3]).toBe("D5:4 E5:4 F#5:4 G5:4");
    expect(melody(quarters([65, 67, 69, 70, 72, 74, 70, 65]))[2]).toBe("F4:4 G4:4 A4:4 Bb4:4");
    // Une note étrangère s'écrit au plus près : do♯ en sol, mi♭ en fa.
    expect(melody(quarters([67, 71, 73, 74, 78, 74, 71, 67]))[2]).toBe("G4:4 B4:4 C#5:4 D5:4");
    expect(melody(quarters([65, 63, 65, 70, 72, 70, 69, 65]))[2]).toBe("F4:4 Eb4:4 F4:4 Bb4:4");
  });
  it("met la levée dans l'introduction, et saute les mesures attendues avant de jouer", () => {
    expect(melody(quarters([67, 72, 74, 76, 77, 79, 76, 72, 79], -48)).slice(0, 4)).toEqual(["r:1", "r:2 r:4 G4:4", "C5:4 D5:4 E5:4 F5:4", "G5:4 E5:4 C5:4 G5:4"]);
    // Trois mesures d'attente : elles ne sont pas dans le morceau.
    expect(melody(quarters([72, 74, 76, 77], 3 * 192)).slice(0, 3)).toEqual(["r:1", "r:1", "C5:4 D5:4 E5:4 F5:4"]);
  });
  it("garde un silence au début quand il fait partie des quatre mesures", () => {
    const four = [...quarters([72, 74, 76], 48), ...quarters([72, 74, 76, 77, 79, 77, 76, 74, 72, 72, 72, 72], 192)];
    expect(melody(four)[2]).toBe("r:4 C5:4 D5:4 E5:4");
  });
  it("complète une dernière mesure vide, et ne garde pas la queue d'une note trop tenue", () => {
    const count = (notes: readonly TuneNote[]): number => tuneSheet(notes, { title: "", beats: 4, bpm: 120 }).parts[0]!.ticks / 192;
    const bar = (i: number): TuneNote => ({ midi: 72, tick: i * 192, ticks: 192 });
    expect(count([0, 1, 2].map(bar))).toBe(4);
    expect(count([bar(0), bar(1), bar(2), { ...bar(3), ticks: 240 }])).toBe(4);
    expect(count([0, 1, 2, 3, 4, 5].map(bar))).toBe(6);
  });
  it("se joue en trois, quatre ou cinq temps, avec un orchestre", () => {
    for (const beats of [3, 4, 5] as const) {
      const sheet = tuneSheet(quarters(Array.from({ length: beats * 8 }, (_, i) => 67 + (i % 3) * 2)), { title: "Mon air", beats, bpm: 120 });
      const song = songFromSheet(sheet, { ...firstChoice(sheet), style: "bossa" });
      expect([song.beats, song.title, song.credit]).toEqual([beats, "Mon air", "Joué par toi"]);
      expect(compileScore(song).notes.length).toBeGreaterThanOrEqual(beats * 8);
    }
  });
});

describe("partition qui s'écrit pendant qu'on joue", () => {
  it("met une mesure de décompte devant, puis chaque note à sa place", () => {
    const song = liveSong([{ midi: 67, tick: -24, ticks: 24 }, { midi: 70, tick: 0, ticks: 72 }, { midi: 73, tick: 200, ticks: 40 }], { beats: 4, bpm: 120, swing: 0.62, style: "swing" }, 3);
    const score = compileScore(song);
    expect(score.notes.map((n) => [n.midi, n.tick - 192, n.ticks])).toEqual([[67, -24, 24], [70, 0, 72], [73, 200, 40]]);
    expect([score.measures.length, song.fifths, song.bpm, song.swing]).toEqual([4, 0, 120, 0.62]);
  });
  it("ne plante pas sans note, ni avec une note plus vieille que le décompte", () => {
    const at = { beats: 5, bpm: 120, swing: 0.5, style: "swing" } as const;
    expect(compileScore(liveSong([], at, 2)).measures).toHaveLength(3);
    expect(compileScore(liveSong([{ midi: 67, tick: -300, ticks: 24 }, { midi: 67, tick: 468, ticks: 48 }], at, 2)).notes.map((n) => [n.tick - 240, n.ticks])).toEqual([[468, 12]]);
  });
});
