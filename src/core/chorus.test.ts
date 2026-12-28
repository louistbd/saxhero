import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { SONGS } from "../songs";
import { chordsOf, harmonyAt, harmonyOf, inChord, keptSolo, soloSong } from "./chorus";
import { cover } from "./cover";
import { INSTRUMENTS, instrumentOf } from "./instruments";
import { compileScore, TICKS, type SongSource } from "./notation";
import { frenchName, pitchToMidi } from "./pitch";
import { isMine } from "./sheetSong";
import type { TuneNote } from "./transcribe";
import { REALS } from "./real";
import { songFor } from "./transpose";
import { readTune, tuneSong } from "./tune";

const { sax, trompette } = INSTRUMENTS;
const grid = (chords: string, more: Partial<SongSource> = {}): SongSource => {
  const count = chords.split("|").length;
  return {
    id: "essai", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.6,
    fifths: 0, melody: Array.from({ length: count }, () => "r:1").join(" | "), chords, sections: [{ name: "Thème", from: 1, to: count }], style: "swing", ...more,
  };
};
const names = (chord: string, player = sax): string => harmonyOf(compileScore(grid(chord)), player)[0]!.notes.map((n) => frenchName(n.pitch)).join(" ");
const song = (id: string): SongSource => SONGS.find((s) => s.id === id)!;

describe("les notes d'un accord", () => {
  it("se lisent dans le ton du joueur, dans l'octave qui demande le moins de doigts", () => {
    // Un fa 7 du piano est un ré 7 à l'alto, et un sol 7 à la trompette.
    const [alto] = harmonyOf(compileScore(grid("F7")), sax);
    expect(alto!.name).toBe("ré\u00a07");
    expect(alto!.notes.map((n) => n.midi)).toEqual([62, 66, 69, 72]);
    const [trumpet] = harmonyOf(compileScore(grid("F7")), trompette);
    expect(trumpet!.name).toBe("sol\u00a07");
    expect(trumpet!.notes.map((n) => n.midi)).toEqual([62, 65, 67, 71]);
  });

  it("s'écrivent comme l'accord : fa♯ dans un ré 7, la♭ dans un si♭ 7", () => {
    expect(names("F7")).toBe("ré fa♯ la do");
    expect(names("Db7")).toBe("ré fa la♭ si♭");
    expect(names("Ebm7")).toBe("mi♭ sol si♭ do");
    // La note qui mène à la tonique garde son dièse : si 7 en mi mineur a un ré♯, fa♯ 7 un la♯.
    expect(names("D7")).toBe("ré♯ fa♯ la si");
    expect(names("A7")).toBe("mi fa♯ la♯ do♯");
  });

  it("d'une treizième : la fondamentale, la tierce, la septième et la treizième ; la quinte et la neuvième vont aussi avec elle", () => {
    expect(names("Ab13")).toBe("ré mi♭ fa la");
    const chords = harmonyOf(compileScore(grid("Ab13")), sax);
    const fits = (midi: number): boolean => inChord(chords, { midi, tick: 0, ticks: 48 });
    expect([62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73].filter(fits)).toEqual([62, 63, 65, 67, 69, 72]);
  });

  it("suivent l'armure du morceau : en fa, l'accord du sixième degré baissé est un ré♭, pas un do♯", () => {
    // Maple Leaf Rag note cet accord « E » en la♭ : à l'alto, le morceau se lit en fa.
    const [h] = harmonyOf(compileScore(grid("E", { fifths: -1 })), sax);
    expect(h!.name).toBe("ré♭");
    expect(h!.notes.map((n) => frenchName(n.pitch))).toEqual(["ré♭", "fa", "la♭"].sort((a, b) => ["fa", "la♭", "ré♭"].indexOf(a) - ["fa", "la♭", "ré♭"].indexOf(b)));
    // Un accord diminué de passage garde son dièse : do, do♯ dim, ré m.
    const names = harmonyOf(compileScore(grid("Eb Edim7 Fm7 Bb7", { fifths: 0 })), sax).map((c) => c.name);
    expect(names).toEqual(["do", "do♯\u00a0dim7", "ré\u00a0m7", "sol\u00a07"]);
  });

  it("ne demandent jamais un mi♯, un si♯, un do♭ ou un fa♭ : ce serait compliqué pour rien", () => {
    const seen = new Set<string>();
    for (const player of [sax, trompette]) for (const source of SONGS) for (const h of harmonyOf(compileScore(songFor(source, player.id)), player)) {
      for (const n of h.notes) {
        seen.add(frenchName(n.pitch));
        expect(pitchToMidi(n.pitch), `${source.title}, ${h.name}`).toBe(n.midi);
      }
      expect(h.notes.length, h.name).toBeGreaterThanOrEqual(3);
      expect(h.notes.length, h.name).toBeLessThanOrEqual(4);
      expect([...h.notes].sort((a, b) => a.midi - b.midi), h.name).toEqual(h.notes);
      expect(h.name, "un nom lisible").toMatch(/^(do|ré|mi|fa|sol|la|si)[♯♭]?(\u00a0(m|7|m7|maj7|6|m6|9|13|dim|dim7|m7♭5|aug))?$/);
    }
    for (const name of ["mi♯", "si♯", "do♭", "fa♭"]) expect(seen).not.toContain(name);
  });

  it("tiennent dans une seule octave, sans clé d'octave au saxophone", () => {
    for (const source of SONGS) for (const { notes } of harmonyOf(compileScore(source), sax)) for (const { midi } of notes) {
      expect(midi).toBeGreaterThanOrEqual(62);
      expect(midi).toBeLessThanOrEqual(73);
      expect(sax.fingerings(midi)[0]!.keys.has("octave")).toBe(false);
    }
  });

  it("une basse étrangère ne change rien pour le soliste", () => {
    const [h] = harmonyOf(compileScore(grid("C/E")), sax);
    expect(h!.name).toBe("la");
    expect(h!.notes.map((n) => n.midi)).toEqual([64, 69, 73]);
  });
});

describe("la suite des accords", () => {
  it("un accord qui dure ne compte qu'une fois, et rien ne manque", () => {
    const chords = harmonyOf(compileScore(grid("C | C | F7 G7 | C")), sax);
    expect(chords.map((h) => [h.tick / TICKS, h.ticks / TICKS])).toEqual([[0, 8], [8, 2], [10, 2], [12, 4]]);
    for (const source of SONGS) {
      const score = compileScore(source);
      const all = harmonyOf(score, sax);
      expect(all[0]!.tick).toBe(0);
      expect(all.reduce((sum, h) => sum + h.ticks, 0)).toBeCloseTo(score.ticks);
      all.forEach((h, i) => expect(h.tick).toBeCloseTo(i ? all[i - 1]!.tick + all[i - 1]!.ticks : 0));
    }
  });

  it("se lit sur le morceau, pour l'instrument à qui il est écrit", () => {
    const source = grid("F7 | C");
    expect(chordsOf(source)).toEqual(harmonyOf(compileScore(source), sax));
    // À la trompette, on lit les mêmes accords : c'est l'orchestre qui change de ton.
    expect(chordsOf(songFor(source, "trompette")).map((h) => h.name)).toEqual(["ré\u00a07", "la"]);
    // Le ténor sonne plus bas que l'alto.
    expect(chordsOf({ ...source, transposition: -14 })[0]!.name).toBe("sol\u00a07");
  });
  it("on retrouve l'accord d'un instant, avant le début et après la fin aussi", () => {
    const chords = harmonyOf(compileScore(grid("C | F")), sax);
    expect(harmonyAt(chords, -10)).toBe(chords[0]);
    expect(harmonyAt(chords, 0)).toBe(chords[0]);
    expect(harmonyAt(chords, 4 * TICKS - 1)).toBe(chords[0]);
    expect(harmonyAt(chords, 4 * TICKS)).toBe(chords[1]);
    expect(harmonyAt(chords, 400 * TICKS)).toBe(chords[1]);
  });
});

describe("une note va avec son accord", () => {
  // Alto : do devient la, fa devient ré.
  const chords = harmonyOf(compileScore(grid("C | F9 | C")), sax);
  const note = (midi: number, tick: number, ticks = TICKS): TuneNote => ({ midi, tick, ticks });

  it("à toutes les octaves", () => {
    expect(inChord(chords, note(69, 0))).toBe(true);
    expect(inChord(chords, note(81, 0))).toBe(true);
    expect(inChord(chords, note(70, 0))).toBe(false);
  });
  it("la neuvième d'un accord de neuvième en fait partie, même si on ne la montre pas", () => {
    expect(inChord(chords, note(76, 4 * TICKS))).toBe(true);
    expect(chords[1]!.notes).toHaveLength(4);
  });
  it("une note qui annonce l'accord suivant compte pour lui, si elle dure jusque-là", () => {
    // Un ré sur le dernier demi-temps : il n'est pas dans la, mais il est dans ré 9.
    expect(inChord(chords, note(74, 3.5 * TICKS, TICKS / 2))).toBe(false);
    expect(inChord(chords, note(74, 3.5 * TICKS, TICKS))).toBe(true);
  });
});

describe("le solo prend la place de la mélodie", () => {
  const solo: TuneNote[] = [
    { midi: 62, tick: -24, ticks: 48 }, { midi: 66, tick: 48, ticks: 24 }, { midi: 69, tick: 72, ticks: 24 }, { midi: 72, tick: 204, ticks: 90000 },
  ];
  it("même grille, mêmes mesures, même orchestre : seules les notes changent", () => {
    for (const source of SONGS) {
      const score = compileScore(source);
      const mine = soloSong(source, solo);
      const written = compileScore(mine);
      expect(written.measures.length, source.title).toBe(score.measures.length);
      expect(written.chords).toEqual(score.chords);
      expect(written.notes.map((n) => n.midi)).toEqual([62, 66, 69, 72]);
      // Ce qui dépasse du morceau est coupé.
      expect(written.notes[0]!.tick).toBe(0);
      expect(written.notes.at(-1)!.tick + written.notes.at(-1)!.ticks).toBe(score.ticks);
    }
  });
  it("une page encore vide est une vraie partition", () => {
    expect(compileScore(soloSong(song("saints"), [])).notes).toEqual([]);
  });
  it("une note de l'accord s'écrit comme dans l'accord : la♭ sur si♭ 7, sol♯ sur mi 7", () => {
    const at = (tick: number, ticks = TICKS): TuneNote => ({ midi: 68, tick, ticks });
    const written = compileScore(soloSong(grid("Db7 | G7"), [at(0), at(4 * TICKS)])).notes;
    expect(written.map((n) => frenchName(n.pitch))).toEqual(["la♭", "sol♯"]);
    // Elle annonce mi 7, et dure jusqu'à lui.
    expect(frenchName(compileScore(soloSong(grid("Db | G7"), [at(3.5 * TICKS)])).notes[0]!.pitch)).toBe("sol♯");
  });
  it("les autres s'écrivent avec l'armure du morceau", () => {
    // Do♯ ou ré♭, sur un accord de do : c'est l'armure qui tranche.
    const name = (fifths: number): string => frenchName(compileScore(soloSong(grid("Eb", { fifths }), [{ midi: 73, tick: 0, ticks: 48 }])).notes[0]!.pitch);
    expect(name(-4)).toBe("ré♭");
    expect(name(3)).toBe("do♯");
  });
});

describe("un solo gardé", () => {
  const solo: TuneNote[] = Array.from({ length: 12 }, (_, i) => ({ midi: 62 + (i % 5) * 2, tick: 192 + i * 48, ticks: 48 }));
  it("devient un morceau à soi, avec l'orchestre de l'original", () => {
    for (const id of ["georgia", "entertainer", "valse", "cancan"]) {
      const source = song(id);
      const mine = keptSolo(source, solo);
      expect(isMine(mine)).toBe(true);
      expect(mine.title).toBe(`${source.title}, mon solo`);
      expect(mine.credit).toBe("Joué par toi");
      expect(arrange(compileScore(mine)).length, id).toBeGreaterThan(50);
      expect(mine.sections.at(-1)!.to).toBe(source.sections.at(-1)!.to);
    }
  });
  it("deux solos différents ne s'écrasent pas, le même se retrouve", () => {
    const [a, b] = [keptSolo(song("georgia"), solo), keptSolo(song("georgia"), solo.slice(1))];
    expect(a.id).not.toBe(b.id);
    expect(keptSolo(song("georgia"), solo).id).toBe(a.id);
  });
  it("oublie l'air d'origine : le retoucher effacerait le solo", () => {
    const tune = { title: "Air", beats: 4, bpm: 120, style: "swing", times: 1, notes: solo } as const;
    expect(keptSolo({ ...song("georgia"), tune }, solo)).not.toHaveProperty("tune");
    // Improvisé sur un autre orchestre, il devient un morceau à part entière : cet orchestre est le sien.
    const bossa = keptSolo(cover(song("georgia"), "bossa"), solo);
    expect(bossa).toMatchObject({ style: "bossa", bpm: 112, title: "Georgia on My Mind en bossa, mon solo" });
    expect(bossa).not.toHaveProperty("cover");
  });
  it("a ses étoiles à lui, et un extrait qui commence avec ses notes", () => {
    const mine = keptSolo(song("georgia"), solo);
    expect(mine.level).toBe("Facile");
    expect(mine.preview.from).toBe(2);
    expect(mine.preview.to).toBeLessThanOrEqual(compileScore(mine).measures.length);
  });
  it("sur la musique du joueur, il reste sur elle : à la trompette ou au ténor, les mêmes sons", () => {
    const beats = Array.from({ length: 41 }, (_, i) => 1 + i / 2);
    const recording = { id: "abc", file: "a.mp3", seconds: 60, gain: 1, cents: 0, beats, chords: beats.slice(1).map((_, i) => (i % 8 < 4 ? "C" : "G7")) };
    const source = tuneSong({ title: "Ma chanson", beats: 4, bpm: 120, style: "soul", times: 1, swing: 0.5, notes: [{ midi: 69, tick: 0, ticks: 48 }, { midi: 71, tick: 7 * 192, ticks: 192 }], recording });
    const sounds = (s: SongSource): number[] => compileScore(s).notes.map((n) => (n.midi + instrumentOf(s).transposition) % 12);
    for (const there of [source, songFor(source, "trompette"), songFor(source, "sax", REALS.tenor.player.transposition)]) {
      const line = [0, 48, 96].map((tick, i) => ({ midi: [74, 76, 78][i]!, tick, ticks: 48 }));
      const played = line.map((n) => (n.midi + instrumentOf(there).transposition) % 12);
      const mine = keptSolo(there, line, ["Ma chanson, mon solo"]);
      expect([isMine(mine), mine.title, mine.credit, mine.mood]).toEqual([true, "Ma chanson, mon solo 2", "Joué par toi", "Ton solo"]);
      expect(mine.recording!.id).toBe("abc");
      expect(mine.recording!.chords!.slice(0, 5)).toEqual(["C", "C", "C", "C", "G7"]);
      for (const id of ["sax", "trompette"] as const) expect(sounds(songFor(mine, id))).toEqual(played);
      expect(readTune(JSON.parse(JSON.stringify(mine.tune)))).toEqual(mine.tune);
    }
  });
  it("se joue aussi à la trompette", () => {
    const there = songFor(keptSolo(song("georgia"), solo), "trompette");
    expect(compileScore(there).notes).toHaveLength(12);
  });
  it("le deuxième solo sur le même morceau porte un numéro", () => {
    const [first, second] = ["Georgia on My Mind, mon solo", "Georgia on My Mind, mon solo 2"];
    expect(keptSolo(song("georgia"), solo, ["Autre chose"]).title).toBe(first);
    expect(keptSolo(song("georgia"), solo, [first]).title).toBe(second);
    expect(keptSolo(song("georgia"), solo, [first, second]).title).toBe("Georgia on My Mind, mon solo 3");
    // Improviser sur son propre solo ne donne pas « mon solo, mon solo ».
    expect(keptSolo({ ...song("georgia"), title: second }, solo, [first, second]).title).toBe("Georgia on My Mind, mon solo 3");
  });
  it("un titre trop long est coupé", () => {
    expect(keptSolo({ ...song("georgia"), title: "x".repeat(90) }, solo).title.length).toBeLessThanOrEqual(60);
  });
});
