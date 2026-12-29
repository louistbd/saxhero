import { describe, expect, it } from "vitest";
import { compileScore, makeTimeline, parseChords, type SongSource } from "../core/notation";
import { SONGS } from "../songs";
import { accompany, arrange, colours, modern, parsePart, voice, walk, type BandEvent, type NoteEvent } from "./band";
import { modelNotes, nearestSound } from "./studio";
import { SAX_SOUNDS } from "./sax";
import { PIANO_SOUNDS } from "./sounds";

const song = (extra: Partial<SongSource>): SongSource => ({
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "Essai", preview: { from: 1, to: 1 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 2 / 3,
  fifths: 0, style: "swing", melody: "C5:1 | C5:1 | C5:1 | C5:1", chords: "Bb7 | Eb7 | Cm7 F7 | Bb7",
  sections: [{ name: "A", from: 1, to: 4 }], ...extra,
});
const notesOf = (s: SongSource, part: NoteEvent["part"]): NoteEvent[] =>
  arrange(compileScore(s)).filter((e): e is NoteEvent => e.part === part);

describe("accompagnement", () => {
  it("est toujours le même, trié, dans le morceau et sous le volume maximum", () => {
    for (const style of ["swing", "nouvelle-orleans"] as const) {
      const score = compileScore(song({ style }));
      const events = arrange(score);
      expect(events).toEqual(arrange(score));
      events.forEach((e, i) => {
        expect(e.tick).toBeGreaterThanOrEqual(events[i - 1]?.tick ?? 0);
        expect(e.tick).toBeLessThan(score.ticks);
        expect(e.gain).toBeGreaterThan(0);
        expect(e.gain).toBeLessThanOrEqual(1.2);
      });
    }
  });

  it("marche en noires, pose la fondamentale au changement d'accord et y mène par un pas", () => {
    const line = notesOf(song({}), "bass").filter((e) => e.tick % 48 === 0 && e.tick < 576);
    expect(line).toHaveLength(12);
    const at = (tick: number): number => line.find((e) => e.tick === tick)!.midi;
    expect(at(0) % 12).toBe(10);
    expect(at(192) % 12).toBe(3);
    expect(at(384) % 12).toBe(0);
    expect(at(480) % 12).toBe(5);
    expect(Math.abs(at(144) - at(192))).toBeLessThanOrEqual(7);
    for (let i = 1; i < line.length; i++) {
      expect(line[i]!.midi).not.toBe(line[i - 1]!.midi);
      expect(Math.abs(line[i]!.midi - line[i - 1]!.midi)).toBeLessThanOrEqual(12);
    }
  });

  it("reste dans l'étendue de la contrebasse quel que soit l'accord", () => {
    for (const a of ["C7", "F#7", "Bm7b5", "Ddim7", "Ab"]) for (const b of ["C7", "F#7", "Eb", "G7"]) for (let seed = 0; seed < 12; seed++)
      for (const m of walk(parseChords(a), 4, parseChords(b), 38, seed, seed % 2 === 0)) {
        expect(m).toBeGreaterThanOrEqual(26);
        expect(m).toBeLessThanOrEqual(50);
      }
  });

  it("joue au piano la tierce et la septième, et bouge peu d'un accord à l'autre", () => {
    const [bb, eb] = [parseChords("Bb7"), parseChords("Eb7")];
    const first = voice(bb, colours(bb, eb, true), 52, 71, [], true);
    const second = voice(eb, colours(eb, bb, true), 52, 71, first, true);
    expect(first.map((n) => n % 12)).toEqual(expect.arrayContaining([2, 8]));
    expect(second.map((n) => n % 12)).toEqual(expect.arrayContaining([7, 1]));
    expect([2, 8]).toContain(first[0]! % 12);
    expect([7, 1]).toContain(second[0]! % 12);
    expect(Math.abs(first[0]! - second[0]!)).toBeLessThanOrEqual(4);
  });

  it("ne joue jamais la voisine d'un demi-ton d'une note tenue par le sax", () => {
    const comping = ["piano", "keys", "guitar", "banjo", "strings"];
    const classes = (extra: Partial<SongSource>): Set<number> =>
      new Set(arrange(compileScore(song(extra))).flatMap((e) => (e.part !== "drums" && comping.includes(e.part) ? [e.midi % 12] : [])));
    const all = (chord: string): string => Array(4).fill(chord).join(" | ");
    const held = (written: string): string => Array(4).fill(`${written}:1`).join(" | ");
    for (const style of ["swing", "manouche", "bossa", "nouvelle-orleans", "soul", "funk", "house"] as const) {
      // Si♭7 : le sax tient mi♭, la quarte. Le ré laisse sa place au mi♭ ; il revient quand le sax tient fa.
      const fourth = classes({ style, chords: all("Bb7"), melody: held("C5") });
      expect([fourth.has(2), fourth.has(3)], style).toEqual([false, true]);
      expect(classes({ style, chords: all("Bb7"), melody: held("D5") }).has(2), style).toBe(true);
      // La♭m7 : le sax tient sol, comme dans « Star Dust ». Plus de sol♭.
      expect(classes({ style, chords: all("Abm7"), melody: held("E5") }).has(6), style).toBe(false);
    }
    // Une note bleue, ré♭ sur si♭7, garde sa tierce majeure ; une note brève ne change rien.
    expect(classes({ chords: all("Bb7"), melody: held("Bb4") }).has(2)).toBe(true);
    expect(classes({ chords: all("Bb7"), melody: Array(4).fill("C5:8 C5:8 C5:8 C5:8 C5:8 C5:8 C5:8 C5:8").join(" | ") }).has(2)).toBe(true);
    // À la trompette, un do écrit s'entend si♭ : c'est la quarte de fa7, et la tierce, la, lui laisse la place.
    expect(classes({ instrument: "trompette", chords: all("F7"), melody: held("C5") }).has(9)).toBe(false);
    expect(classes({ instrument: "trompette", chords: all("F7"), melody: held("D5") }).has(9)).toBe(true);
  });

  it("ne rejoue pas la même mesure de basse quand les accords tournent en rond", () => {
    for (const style of ["swing", "bossa"] as const) for (const mode of ["groove", "light"]) {
      const chords = style === "swing" ? "Bbm7 Eb7" : "Eb";
      const line = notesOf(song({
        style, melody: Array(9).fill("r:1").join(" | "), chords: Array(9).fill(chords).join(" | "),
        arrangement: [...Array(8).fill(mode), "end"].join(" | "),
      }), "bass");
      const bars = Array.from({ length: 8 }, (_, i) =>
        line.filter((e) => e.tick >= i * 192 && e.tick < (i + 1) * 192).map((e) => `${e.tick - i * 192}:${e.midi}`).join(" "));
      const repeats = bars.filter((b, i) => i > 0 && b === bars[i - 1]).length;
      expect(repeats, `${style}, ${mode} : ${bars.join(" / ")}`).toBeLessThanOrEqual(style === "swing" ? 0 : 3);
    }
  });

  it("à cinq temps, compte trois puis deux", () => {
    const modes = ["light", "light+", "groove", "groove", "groove", "shout+", "stop", "end"];
    const events = arrange(compileScore(song({
      beats: 5, melody: modes.map(() => "C5:2. C5:2").join(" | "), chords: modes.map(() => "Cm7 Cm7 Cm7 Fm7 Fm7").join(" | "),
      sections: [{ name: "A", from: 1, to: 8 }], arrangement: modes.join(" | "),
    })));
    const ticks = (bar: number, keep: (e: (typeof events)[number]) => boolean): number[] =>
      [...new Set(events.filter((e) => e.tick >= bar * 240 && e.tick < (bar + 1) * 240 && keep(e)).map((e) => e.tick - bar * 240))].sort((a, b) => a - b);
    const bass = (e: (typeof events)[number]): boolean => e.part === "bass" && e.tick % 48 === 0;
    const drum = (...names: string[]) => (e: (typeof events)[number]): boolean => e.part === "drums" && names.includes(e.drum);
    // La basse pose chaque accord au début, puis marche sur les cinq temps.
    expect([ticks(0, bass), ticks(2, bass)]).toEqual([[0, 144], [0, 48, 96, 144, 192]]);
    // Une mesure sur deux seulement : quand la grille tourne en rond, la suivante change de note.
    for (const bar of [0, 2, 4]) for (const [at, pc] of [[0, 0], [144, 5]] as const) expect(events.find((e): e is NoteEvent => e.part === "bass" && e.tick === bar * 240 + at)!.midi % 12).toBe(pc);
    // Grosse caisse sur le un et le quatre, cymbale jusqu'au bout, coups secs au même endroit.
    expect(ticks(3, drum("kick"))).toEqual([0, 144]);
    expect(Math.max(...ticks(3, drum("ride")))).toBeGreaterThanOrEqual(192);
    expect(ticks(6, () => true)).toEqual([0, 144]);
    // La relance mène au premier temps de la mesure suivante.
    expect(Math.max(...ticks(1, drum("snare", "brush")))).toBeGreaterThanOrEqual(216);
    expect(events.at(-1)!.tick).toBeLessThan(8 * 240);
  });

  it("se tait pendant un break et signe la fin", () => {
    const events = arrange(compileScore(song({ arrangement: "groove+ | break | tacet | end" })));
    expect(events.filter((e) => e.tick > 192 && e.tick < 576)).toEqual([]);
    expect(events.some((e) => e.tick === 192)).toBe(true);
    expect(events.filter((e) => e.tick >= 576).length).toBeGreaterThan(5);
  });

  it("pour accompagner un joueur qu'il attend : ni batterie ni cuivres, et l'harmonie s'entend dans chaque mesure, même là où l'orchestre s'arrête", () => {
    for (const song of SONGS) {
      const score = compileScore(song);
      const events = accompany(score);
      expect([...new Set(events.map((e) => e.part))].filter((p) => (p as string) === "drums" || p === "horn"), song.id).toEqual([]);
      for (const { tick, ticks } of score.measures) {
        const bar = events.filter((e) => e.tick < tick + ticks && e.tick + e.ticks > tick);
        expect(bar.length, `${song.id}, mesure ${tick / ticks + 1}`).toBeGreaterThan(1);
      }
    }
  });
  it("personne n'y laisse un trou de plus d'un temps, sauf quand l'accord change : c'est l'harmonie qui porte le joueur", () => {
    for (const song of SONGS) {
      const score = compileScore(song);
      const events = accompany(score);
      const changes = score.chords.filter((c, i) => i === 0 || c.symbol !== score.chords[i - 1]!.symbol).map((c) => c.tick);
      for (const part of new Set(events.map((e) => e.part))) {
        const mine = events.filter((e) => e.part === part);
        const ticks = [...new Set(mine.map((e) => e.tick))];
        ticks.slice(1).forEach((next, i) => {
          const end = Math.max(...mine.filter((e) => e.tick === ticks[i]).map((e) => e.tick + e.ticks));
          if (next - end > 48) expect(changes, `${song.id}, ${part}, tic ${ticks[i]}`).toContain(end);
        });
      }
    }
  });
  it("il finit comme l'orchestre, et ne change pas les notes des mesures légères", () => {
    const score = compileScore(SONGS.find((s) => s.id === "georgia")!);
    const last = score.measures.at(-1)!.tick;
    const ending = (events: readonly BandEvent[]) => events.filter((e) => e.tick >= last && e.part === "bass").map((e) => e.tick);
    expect(ending(accompany(score))).toEqual(ending(arrange(score)));
    const { arrangement: _, horns: _h, ...plain } = score.song;
    const light = arrange(compileScore({ ...plain, arrangement: score.measures.map(() => "light").join(" | ") }));
    const notes = (events: readonly BandEvent[]) => events.filter((e): e is NoteEvent => e.part !== "drums" && e.tick < last - 192).map(({ part, tick, midi, gain }) => ({ part, tick, midi, gain }));
    expect(notes(accompany(score))).toEqual(notes(light));
  });
  it("refuse un plan d'arrangement faux", () => {
    expect(() => arrange(compileScore(song({ arrangement: "groove | groove" })))).toThrow(/consignes/);
    expect(() => arrange(compileScore(song({ arrangement: "groove | groove | bazar | end" })))).toThrow(/inconnue/);
  });

  it("lit une partie écrite, avec accords et liaisons, et refuse une mesure fausse", () => {
    expect(parsePart("C2:4 [E3 G3]:4~ | [E3 G3]:2", 96)).toEqual([
      { tick: 0, ticks: 48, midis: [36] }, { tick: 48, ticks: 144, midis: [52, 55] },
    ]);
    expect(() => parsePart("C2:4 | C2:2", 96)).toThrow(/mesure 1/);
  });
});

describe("sons", () => {
  it("a une note de sax par demi-ton de l'alto et une boucle de plus d'une seconde", () => {
    for (let midi = 49; midi <= 81; midi++) expect(SAX_SOUNDS.some((s) => Math.abs(s.midi - midi) <= 1)).toBe(true);
    for (const s of SAX_SOUNDS) {
      expect(s.loopEnd - s.loopStart).toBeGreaterThan(1);
      expect(s.onset).toBeLessThan(0.07);
    }
  });
  it("ne transpose jamais le piano de plus de deux demi-tons entre ses notes", () => {
    for (let m = 29; m <= 85; m++) expect(Math.abs(nearestSound(PIANO_SOUNDS, m).midi - m)).toBeLessThanOrEqual(2);
  });
});

describe("mélodie modèle", () => {
  it("lie les croches, attaque les notes répétées et celles qui suivent un silence", () => {
    const score = compileScore(song({ melody: "C5:8 D5:8 D5:8 r:8 E5:2 | C5:1 | C5:1 | C5:1" }));
    const notes = modelNotes(makeTimeline(score, 1));
    expect(notes.slice(0, 4).map((n) => n.attack)).toEqual([true, false, true, true]);
    expect(notes[1]!.end).toBeLessThan(notes[2]!.start);
    expect(notes[0]!.end).toBe(notes[1]!.start);
  });

  it.each(["swing", "bossa", "manouche", "nouvelle-orleans", "ragtime", "soul", "funk", "house"] as const)("%s : n'écrit que des notes qui existent, quel que soit l'accord", (style) => {
    const kinds = ["", "m", "6", "m6", "7", "m7", "maj7", "m7b5", "dim", "dim7", "aug", "9", "13"];
    const words = ["light", "groove", "shout", "groove+", "groove", "break", "stop", "drums", "groove", "shout+", "groove"];
    // Chaque accord revient à plusieurs endroits : le piano change de tour d'une mesure à l'autre.
    const bars = Array.from({ length: 6 }, () => kinds.flatMap((kind) => [`C${kind}`, `F#${kind}`, `Bb${kind} Eb${kind}`])).flat();
    for (const beats of style === "ragtime" ? [2] : style === "swing" ? [3, 4, 5] : [4]) {
      const score = compileScore(song({
        style, beats, chords: bars.join(" | "), melody: bars.map(() => ({ 2: "C5:2", 3: "C5:2.", 4: "C5:1", 5: "C5:2. C5:2" })[beats]).join(" | "),
        arrangement: bars.map((_, i) => (i === bars.length - 1 ? "end" : words[i % words.length])).join(" | "), sections: [{ name: "A", from: 1, to: bars.length }],
      }));
      const lost = arrange(score).filter((e) => e.part !== "drums" && !Number.isFinite(e.midi)).map((e) => `${e.part}, ${beats} temps, ${bars[Math.floor(e.tick / (beats * 48))]}`);
      expect([...new Set(lost)]).toEqual([]);
    }
  });

  it("trouve toujours une main pour un accord, même sans place pour la tierce en bas", () => {
    for (const root of ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"])
      for (const kind of ["", "m", "6", "m6", "7", "m7", "maj7", "m7b5", "dim7", "aug", "9", "13"])
        for (const [low, high] of [[50, 71], [52, 73], [53, 74], [57, 76], [60, 81]] as const)
          expect(voice(parseChords(root + kind), modern(parseChords(root + kind)), low, high, [], true).length, `${root}${kind} ${low}`).toBeGreaterThanOrEqual(3);
  });
});
