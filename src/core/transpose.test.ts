import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { INSTRUMENTS, instrumentOf } from "./instruments";
import { REALS, realsOf } from "./real";
import { compileScore, keyAlter, parseChords, type SongSource } from "./notation";
import { parsePitch, pitchToMidi } from "./pitch";
import { JAMS } from "../songs/jams";
import { secondVoice } from "./duo";
import { inKey, scaleFor, songFor } from "./transpose";

const midis = (song: SongSource): number[] => compileScore(song).notes.map((n) => n.midi);
const real = (song: SongSource): number[] => midis(song).map((m) => m + instrumentOf(song).transposition);
const parts = (text: string | undefined): number[] => [...(text ?? "").matchAll(/[A-G][#b]?\d/g)].map(([n]) => pitchToMidi(parsePitch(n)));
const mod12 = (n: number): number => ((n % 12) + 12) % 12;
const tiny: SongSource = {
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2", bpm: 100, beats: 4, beatUnit: 4, swing: 0.5,
  fifths: 1, melody: "G4:4 A4:4 F#5:2 | B4:1", chords: "Bb Eb7 | Dm7b5/Ab", sections: [{ name: "Thème", from: 1, to: 2 }], style: "swing",
  horns: "[D4 F4]:2 r:2 | Bb3:1",
};

describe("le même morceau à la trompette", () => {
  it("se lit pareil, et l'orchestre monte d'une quinte pour l'accompagner", () => {
    const song = songFor(tiny, "trompette");
    expect(song.instrument).toBe("trompette");
    expect(song.melody).toBe(tiny.melody);
    expect(song.fifths).toBe(1);
    expect(song.chords).toBe("F Bb7 | Am7b5/Eb");
    expect(song.horns).toBe("[A4 C5]:2 r:2 | F4:1");
  });
  it("descend, notes et armure comprises, quand la trompette ne monte pas assez haut", () => {
    const high = { ...tiny, fifths: -1, melody: "D5:4 Bb5:4 D6:2 | C#6:1", chords: "Ab Eb7 | Fm" };
    const song = songFor(high, "trompette");
    expect(song.fifths).toBe(0);
    expect(song.melody).toBe("A4:4 F5:4 A5:2 | G#5:1");
    expect(Math.max(...midis(song))).toBeLessThanOrEqual(INSTRUMENTS.trompette.highest);
    expect(song.chords).toBe("Bb F7 | Gm");
  });
  it("revient au sax sans rien perdre", () => {
    const back = songFor(songFor(tiny, "trompette"), "sax");
    expect(back.melody).toBe(tiny.melody);
    expect(back.chords).toBe(tiny.chords);
    expect(back.horns).toBe(tiny.horns);
    expect(instrumentOf(back).id).toBe("sax");
  });
  it("laisse tel quel un morceau déjà écrit pour l'instrument", () => {
    expect(songFor(tiny, "sax")).toBe(tiny);
    const native = songFor(tiny, "trompette");
    expect(songFor(native, "trompette")).toBe(native);
  });
  it("replie d'une octave les notes d'un morceau trop étendu, plutôt que de le refuser", () => {
    const wide = { ...tiny, melody: "Bb3:2 F#6:2 | C5:1" };
    for (const m of midis(songFor(wide, "trompette"))) expect(m).toBeGreaterThanOrEqual(INSTRUMENTS.trompette.lowest);
    for (const m of midis(songFor(wide, "trompette"))) expect(m).toBeLessThanOrEqual(INSTRUMENTS.trompette.highest);
  });
});

describe("le même morceau pour un vrai saxophone", () => {
  const for_ = (id: "soprano" | "alto" | "tenor" | "baryton"): SongSource => songFor(tiny, "sax", REALS[id].player.transposition);
  it("se lit toujours pareil", () => {
    for (const { id } of realsOf("sax")) {
      const song = for_(id as "alto");
      expect([song.melody, song.fifths, instrumentOf(song).id]).toEqual([tiny.melody, 1, "sax"]);
    }
    expect(for_("alto")).toBe(tiny);
  });
  it("sonne à la hauteur de l'instrument, et l'orchestre le suit", () => {
    expect(instrumentOf(for_("tenor")).transposition).toBe(-14);
    // Le ténor sonne une quarte plus bas que l'alto : l'orchestre aussi.
    expect([for_("tenor").chords, for_("tenor").horns]).toEqual(["F Bb7 | Am7b5/Eb", "[A3 C4]:2 r:2 | F3:1"]);
    expect([for_("soprano").chords, for_("soprano").horns]).toEqual(["F Bb7 | Am7b5/Eb", "[A4 C5]:2 r:2 | F4:1"]);
    // Le baryton joue l'octave en dessous : l'orchestre ne bouge pas.
    expect([for_("baryton").chords, for_("baryton").horns]).toEqual([tiny.chords, tiny.horns]);
  });
  it("revient à l'alto du jeu sans rien perdre", () => {
    const back = songFor(for_("tenor"), "sax");
    expect([back.melody, back.chords, back.horns, instrumentOf(back)]).toEqual([tiny.melody, tiny.chords, tiny.horns, INSTRUMENTS.sax]);
  });
  it("un air écrit pour la trompette se joue aussi au ténor", () => {
    const song = songFor(songFor(tiny, "trompette"), "sax", -14);
    expect([song.melody, song.chords, song.horns]).toEqual([tiny.melody, "F Bb7 | Am7b5/Eb", "[A4 C5]:2 r:2 | F4:1"]);
    expect([instrumentOf(song).id, instrumentOf(song).transposition]).toEqual(["sax", -14]);
  });
});

describe("les bonnes notes du jeu libre", () => {
  it("sonnent pareil à la trompette et sur tous les vrais instruments, là où ils jouent sans effort", () => {
    expect(scaleFor(["D4", "E4", "G4", "A4", "C5"], INSTRUMENTS.trompette)).toEqual(["G4", "A4", "C5", "D5", "F5"]);
    expect(scaleFor(["D4", "F4", "G4", "Bb4", "C5"], INSTRUMENTS.trompette)).toEqual(["G4", "Bb4", "C5", "Eb5", "F5"]);
    // Le baryton lit comme l'alto ; le ténor et le soprano, comme la trompette.
    for (const [id, notes] of [["alto", "D4 E4 G4"], ["baryton", "D4 E4 G4"], ["tenor", "G4 A4 C5"], ["soprano", "G4 A4 C5"]] as const) expect(scaleFor(["D4", "E4", "G4"], REALS[id].player).join(" "), id).toBe(notes);
    for (const jam of JAMS) for (const { id, player } of Object.values(REALS)) {
      const [sax, other] = [jam.notes, scaleFor(jam.notes, player)].map((list) => list.map((n) => pitchToMidi(parsePitch(n)))) as [number[], number[]];
      expect(other.map((m) => mod12(m + player.transposition)), `${jam.name}, ${id}`).toEqual(sax.map((m) => mod12(m + INSTRUMENTS.sax.transposition)));
      expect([Math.min(...other) >= 60, Math.max(...other) <= 79], `${jam.name}, ${id}`).toEqual([true, true]);
    }
  });
});

describe.each(realsOf("sax").filter((r) => r.id !== "alto"))("tous les morceaux au $name", ({ player }) => {
  it("gardent leur mélodie, et un orchestre d'accord avec elle", () => {
    for (const song of SONGS) {
      const there = songFor(song, "sax", player.transposition);
      expect(there.melody, song.id).toBe(song.melody);
      const move = player.transposition - INSTRUMENTS.sax.transposition;
      const [before, after] = [compileScore(song), compileScore(there)];
      after.chords.forEach((c, i) => {
        if (c.symbol === "N") return;
        const [a, b] = [parseChords(c.symbol), parseChords(before.chords[i]!.symbol)];
        expect([a.root, a.bass, a.intervals], `${song.id}, accord ${i}`).toEqual([mod12(b.root + move), mod12(b.bass + move), b.intervals]);
      });
      // Les cuivres et le piano restent à portée : jamais plus d'une quinte d'écart avec l'original.
      for (const part of ["horns", "leftHand"] as const) {
        const [was, is] = [parts(song[part]), parts(there[part])];
        expect(is.map((m) => mod12(m - move)), `${song.id}, ${part}`).toEqual(was.map(mod12));
        for (const [i, m] of is.entries()) expect(Math.abs(m - was[i]!), `${song.id}, ${part}`).toBeLessThanOrEqual(7);
      }
    }
  });
});

describe.each(SONGS)("$id à la trompette", (song) => {
  const trumpet = songFor(song, "trompette");
  const { lowest, highest } = INSTRUMENTS.trompette;
  it("tient dans l'étendue et garde sa mélodie, note pour note", () => {
    const [before, after] = [midis(song), midis(trumpet)];
    const shift = after[0]! - before[0]!;
    expect(after).toEqual(before.map((m) => m + shift));
    expect(Math.min(...after)).toBeGreaterThanOrEqual(lowest);
    expect(Math.max(...after)).toBeLessThanOrEqual(highest);
  });
  it("garde l'orchestre d'accord avec la mélodie", () => {
    const move = real(trumpet)[0]! - real(song)[0]!;
    const [before, after] = [compileScore(song), compileScore(trumpet)];
    expect(after.chords.map((c) => c.tick)).toEqual(before.chords.map((c) => c.tick));
    after.chords.forEach((c, i) => {
      if (c.symbol === "N") return expect(before.chords[i]!.symbol).toBe("N");
      const [a, b] = [parseChords(c.symbol), parseChords(before.chords[i]!.symbol)];
      expect([a.root, a.bass, a.intervals]).toEqual([mod12(b.root + move), mod12(b.bass + move), b.intervals]);
    });
    expect(parts(trumpet.horns)).toEqual(parts(song.horns).map((m) => m + move));
    expect(parts(trumpet.leftHand)).toEqual(parts(song.leftHand).map((m) => m + move));
  });
  it("ne demande pas plus d'altérations", () => {
    const signs = (s: SongSource): number => compileScore(s).notes.filter((n) => n.pitch.alter !== keyAlter(s.fifths, n.pitch.step)).length;
    expect(Math.abs(trumpet.fifths)).toBeLessThanOrEqual(Math.max(1, Math.abs(song.fifths)));
    expect(signs(trumpet)).toBe(signs(song));
  });
});

describe("le même passage dans les douze tons", () => {
  it("monte tout d'autant : l'air, l'armure, les accords et les cuivres", () => {
    const song = inKey(tiny, 2);
    expect(song.melody).toBe("A4:4 B4:4 G#5:2 | C#5:1");
    expect(song.fifths).toBe(3);
    expect(song.chords).toBe("C F7 | Em7b5/Bb");
    expect(song.horns).toBe("[E4 G4]:2 r:2 | C4:1");
    expect(instrumentOf(song)).toEqual(instrumentOf(tiny));
  });
  it("ne touche à rien dans le ton du départ, et y revient au bout de douze", () => {
    expect(inKey(tiny, 0)).toBe(tiny);
    expect(inKey(tiny, 12)).toBe(tiny);
  });
  it("passe à l'octave du dessous quand le passage monterait trop haut", () => {
    const high = { ...tiny, melody: "D6:2 F#6:2 | B4:1" };
    expect(midis(inKey(high, 1, { from: 1, to: 1 }))).toEqual([75, 79, 60]);
  });
  it("emmène aussi l'air du duo", () => {
    const duo = secondVoice(tiny, "cuivre");
    const gap = (song: SongSource): number[] => parts(song.lead!.melody).map((m, i) => m - parts(song.melody)[i]!);
    expect(gap(inKey(duo, 3))).toEqual(gap(duo));
    expect(inKey(duo, 3).lead!.voice).toBe("cuivre");
  });
  for (const id of ["sax", "trompette"] as const)
    it(`garde chaque passage entier, sans replier une note, dès qu'une des deux octaves le permet : ${id}`, () => {
      const broken: string[] = [];
      for (const source of SONGS) {
        const song = songFor(source, id);
        const notes = compileScore(song).notes;
        for (const s of song.sections) {
          const at = notes.flatMap((n, i) => (n.measure + 1 >= s.from && n.measure + 1 <= s.to ? [i] : []));
          const { lowest, highest } = INSTRUMENTS[id];
          for (let up = 1; at.length && up < 12; up++) {
            const there = midis(inKey(song, up, s));
            if (there.some((m) => m < lowest || m > highest)) broken.push(`${song.id} ${s.name} +${up} sort de l'étendue`);
            // Un passage de plus de deux octaves ne tient pas partout : une note y change d'octave.
            if (![up, up - 12].some((by) => at.every((i) => notes[i]!.midi + by >= lowest && notes[i]!.midi + by <= highest))) continue;
            const by = new Set(at.map((i) => there[i]! - notes[i]!.midi));
            if (by.size !== 1 || mod12([...by][0]!) !== up) broken.push(`${song.id} ${s.name} +${up}`);
          }
        }
      }
      expect(broken).toEqual([]);
    });
});
