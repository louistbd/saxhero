import { describe, expect, it } from "vitest";
import type { Heard } from "./ear";
import { INSTRUMENTS, instrumentOf } from "./instruments";
import { knowsChords } from "./chorus";
import { compileScore, makeTimeline, TICKS } from "./notation";
import { firstWish, recordedTune, titleOf, wholeSong, type Listening, type RecordedTune, type Wish } from "./recorded";
import { fileTime } from "./recording";
import { realsOf } from "./real";
import { tonesOf } from "./tones.fixture";
import { songFor } from "./transpose";
import { openTuneFile, readTune, tuneFile, tuneFor, tuneSong } from "./tune";

/** Une musique au métronome : ♩ = 120, le premier temps d'une mesure à 1,2 s. */
const BEAT = 0.5, ZERO = 1.2;
const music = (over: Partial<Listening> = {}): Listening => ({
  seconds: 60, cents: 0, gain: 0.8, attacks: new Float64Array(6000), tones: new Float32Array(0),
  // Le fichier commence deux temps plus tôt : la mesure commence au troisième temps trouvé.
  beats: Array.from({ length: 118 }, (_, i) => ZERO - 2 * BEAT + i * BEAT), meter: { beats: 4, first: 2 }, heard: [], ...over,
});
/** `at` en temps depuis le premier temps de la première mesure. */
const note = (midi: number, at: number, long: number): Heard => ({ midi, start: ZERO + at * BEAT, end: ZERO + (at + long) * BEAT, legato: false });
const AIR = [note(60, 16, 1), note(62, 17, 1), note(64, 18, 2), note(65, 20, 0.5), note(64, 20.5, 0.5), note(62, 21, 1), note(60, 22, 2), note(67, 24, 4), note(67, 28, 1), note(65, 29, 1), note(64, 30, 2)];
const wish = (over: Partial<Wish> = {}): Wish => ({ ...firstWish(music(), "essai.mp3"), amount: "toutes", ...over });
const FILE = { id: "abc", file: "essai.mp3" };

describe("un enregistrement devient un morceau", () => {
  const heard = music({ heard: AIR });
  const tune = recordedTune(heard, wish({ title: "Ma chanson" }), FILE, "sax");
  const song = tuneSong(tune);
  const score = compileScore(song);
  const timeline = makeTimeline(score, 1);

  it("les notes tombent dans le fichier là où on les a entendues", () => {
    expect(score.notes.map((n) => fileTime(song.recording!, 1, timeline.seconds(n.tick))).map((t) => Math.round(t * 1000) / 1000)).toEqual(AIR.map((n) => n.start));
    expect(score.notes.map((n) => n.midi + INSTRUMENTS.sax.transposition)).toEqual(AIR.map((n) => n.midi));
  });
  it("la mesure commence sur un vrai premier temps", () => {
    const bar = (song.recording!.beats[0]! - ZERO) / BEAT;
    expect(bar % 4).toBeCloseTo(0);
    expect(song.beats).toBe(4);
    expect(score.notes[0]!.tick % (4 * TICKS)).toBe(0);
  });
  it("n'invente pas d'orchestre, et garde de quoi retoucher", () => {
    expect(song.arrangement).toBeUndefined();
    expect(song.tune).toEqual(tune);
    expect(song.title).toBe("Ma chanson");
    expect(song.recording).toMatchObject({ id: "abc", file: "essai.mp3", seconds: 60, gain: 0.8, cents: 0 });
  });
  it("s'arrête deux mesures après la dernière note, sans attendre la fin du fichier", () => {
    const end = score.notes.at(-1)!;
    expect(score.ticks - (end.tick + end.ticks)).toBeLessThanOrEqual(3 * 4 * TICKS);
    expect(score.ticks - (end.tick + end.ticks)).toBeGreaterThanOrEqual(4 * TICKS);
  });
  it("coupe une introduction interminable, mais laisse le temps d'entrer dans la musique", () => {
    const late = recordedTune(music({ seconds: 200, beats: Array.from({ length: 390 }, (_, i) => ZERO - 2 * BEAT + i * BEAT), heard: AIR.map((n) => ({ ...n, start: n.start + 80, end: n.end + 80 })) }), wish(), FILE, "sax");
    const first = compileScore(tuneSong(late)).notes[0]!;
    expect(first.measure).toBe(8);
    expect(tuneSong(late).recording!.beats[0]).toBeCloseTo(ZERO + 80 + 16 * BEAT - 8 * 4 * BEAT);
  });
  it("garde tous les temps du fichier, pour pouvoir jouer dessus d'un bout à l'autre", () => {
    const { beats } = tune.recording!;
    expect(beats[0]).toBeCloseTo(ZERO);
    expect(beats.at(-1)!).toBeGreaterThan(58);
    const all = wholeSong(tune as RecordedTune);
    expect(all.recording!.beats).toEqual(beats);
    const whole = compileScore(all);
    expect(whole.notes).toEqual([]);
    expect(whole.measures.length).toBe(Math.ceil((beats.length - 1) / 4));
    expect(makeTimeline(whole, 1).seconds(8 * TICKS)).toBeCloseTo(8 * BEAT);
    const waltz = compileScore(wholeSong(recordedTune(heard, wish({ beats: 3 }), FILE, "sax") as RecordedTune));
    expect(waltz.measures.every((m) => m.ticks === 3 * TICKS)).toBe(true);
  });
  it("une levée avant la première mesure a la place de se jouer", () => {
    const early = recordedTune(music({ heard: [note(55, -1, 1), ...AIR.slice(0, 3).map((n) => ({ ...n, start: n.start - 8, end: n.end - 8 }))] }), wish(), FILE, "sax");
    const [first] = compileScore(tuneSong(early)).notes;
    expect(first!.tick).toBe(3 * TICKS);
    expect(tuneSong(early).recording!.beats[0]).toBeCloseTo(ZERO - 4 * BEAT);
  });
});

describe("ce que le joueur peut changer", () => {
  const dense = Array.from({ length: 64 }, (_, i) => note(60 + (i % 5), i / 4, 0.25));
  const count = (w: Partial<Wish>): number => recordedTune(music({ heard: dense }), wish(w), FILE, "sax").notes.length;
  it("moins de notes, sans perdre celles des temps forts", () => {
    const [few, some, all] = [count({ amount: "peu" }), count({ amount: "moyen" }), count({ amount: "toutes" })];
    expect(few).toBe(16);
    expect(some).toBe(32);
    expect(all).toBe(64);
    const { notes } = recordedTune(music({ heard: dense }), wish({ amount: "peu" }), FILE, "sax");
    expect(notes.every((n) => n.tick % TICKS === 0 && n.ticks === TICKS)).toBe(true);
  });
  it("deux fois plus vite : les mêmes notes, écrites deux fois plus longues", () => {
    const fast = recordedTune(music({ heard: AIR }), wish({ pace: 2 }), FILE, "sax");
    expect(fast.bpm).toBe(240);
    expect(fast.notes[1]!.ticks).toBe(2 * TICKS);
    const slow = recordedTune(music({ heard: AIR }), wish({ pace: 0.5 }), FILE, "sax");
    expect(slow.bpm).toBe(60);
    expect(slow.notes[1]!.ticks).toBe(TICKS / 2);
  });
  it("le premier temps, un temps ou un demi-temps plus loin", () => {
    const base = recordedTune(music({ heard: AIR }), wish(), FILE, "sax").notes[0]!.tick;
    const later = recordedTune(music({ heard: AIR }), wish({ shift: 2 }), FILE, "sax").notes[0]!.tick;
    expect((base - later + 4 * TICKS) % (4 * TICKS)).toBe(TICKS);
    const half = recordedTune(music({ heard: AIR }), wish({ shift: 1 }), FILE, "sax").notes[0]!.tick;
    expect((base - half + 4 * TICKS) % (4 * TICKS)).toBe(TICKS / 2);
  });
  it("trois temps au lieu de quatre", () => expect(tuneSong(recordedTune(music({ heard: AIR }), wish({ beats: 3 }), FILE, "sax")).beats).toBe(3));
});

describe("les hauteurs", () => {
  it("un air trop grave monte d'une octave entière", () => {
    const low = recordedTune(music({ heard: AIR.map((n) => ({ ...n, midi: n.midi - 20 })) }), wish(), FILE, "sax");
    for (const [i, n] of low.notes.entries()) expect((n.midi + INSTRUMENTS.sax.transposition - AIR[i]!.midi + 20) % 12).toBe(0);
    expect(low.notes.every((n) => n.midi >= INSTRUMENTS.sax.lowest && n.midi <= INSTRUMENTS.sax.highest)).toBe(true);
  });
  it("à la trompette, d'autres notes écrites, mais les mêmes sons que le disque", () => {
    const sax = recordedTune(music({ heard: AIR }), wish(), FILE, "sax");
    const trumpet = tuneFor(sax, "trompette");
    expect(trumpet.notes.map((n) => (n.midi + INSTRUMENTS.trompette.transposition) % 12)).toEqual(sax.notes.map((n) => (n.midi + INSTRUMENTS.sax.transposition) % 12));
    expect(trumpet.notes.every((n) => n.midi >= INSTRUMENTS.trompette.lowest && n.midi <= INSTRUMENTS.trompette.highest)).toBe(true);
    expect(tuneFor(trumpet, "sax").notes.map((n) => n.midi % 12)).toEqual(sax.notes.map((n) => n.midi % 12));
    expect(tuneSong(trumpet).instrument).toBe("trompette");
  });
});

describe("avec un vrai saxophone, quel qu'il soit", () => {
  const song = tuneSong(recordedTune(music({ heard: AIR }), wish(), FILE, "sax"));
  it.each(realsOf("sax"))("au $name, la partition change et les sons restent ceux du disque", ({ player }) => {
    const there = songFor(song, "sax", player.transposition);
    const score = compileScore(there);
    expect(instrumentOf(there).transposition).toBe(player.transposition);
    // À l'octave de l'instrument, mais dans le ton du disque.
    const apart = score.notes.map((n, i) => n.midi + player.transposition - AIR[i]!.midi);
    expect(new Set(apart).size).toBe(1);
    expect(apart[0]! % 12).toBeCloseTo(0);
    for (const n of score.notes) expect(n.midi >= player.lowest && n.midi <= player.highest).toBe(true);
    expect([there.id, there.tune]).toEqual([song.id, song.tune]);
  });
});

describe("garder et partager", () => {
  const tune = recordedTune(music({ heard: AIR }), wish(), FILE, "sax");
  it("se relit tel quel, sans la musique elle-même", () => {
    expect(readTune(JSON.parse(JSON.stringify(tune)))).toEqual(tune);
    expect(openTuneFile(tuneFile(tune))).toEqual(tune);
    // Un jeu plus ancien le refuse, au lieu d'en faire un morceau sans sa musique.
    expect(JSON.parse(tuneFile(tune))).toMatchObject({ saxhero: 2 });
  });
  it.each([
    ["des temps à l'envers", { beats: [1, 0.5, 2] }], ["des temps absents", { beats: [] }], ["un volume absurde", { gain: 400 }],
    ["un nom qui n'en est pas un", { file: 12 }], ["une durée infinie", { seconds: Infinity }],
  ])("refuse %s", (_, over) => expect(readTune({ ...tune, recording: { ...tune.recording!, ...over } })).toBeUndefined());
});

describe("ses accords, trouvés à l'oreille", () => {
  /** Un accord par mesure, puis deux ; l'air commence à la cinquième mesure. */
  const GRID = ["C", "Am", "F", "G7", "C", "C7", "F", "Fm", "C G7", "C"];
  const tones = tonesOf(GRID.flatMap((cell, bar) => cell.split(" ").map((symbol, i) => ({ at: ZERO + (bar * 4 + i * 2) * BEAT, symbol }))), 60);
  const heard = music({ heard: AIR, tones });
  const tune = recordedTune(heard, wish(), FILE, "sax");
  const song = tuneSong(tune);
  const cells = (chords: string): string[] => chords.split(" | ");

  it("remplissent la grille, mesure par mesure, en sons réels", () => {
    expect(cells(song.chords).slice(0, GRID.length)).toEqual(GRID);
    expect(knowsChords(song)).toBe(true);
    expect(song.recording!.chords).toHaveLength(song.recording!.beats.length - 1);
    expect(tune.recording!.chords).toHaveLength(tune.recording!.beats.length - 1);
  });
  it("suivent la mesure que choisit le joueur", () => {
    // Deux temps plus loin : chaque accord commence au milieu d'une mesure.
    const later = tuneSong(recordedTune(heard, wish({ shift: 4 }), FILE, "sax"));
    expect(cells(later.chords).slice(0, 5)).toEqual(["C", "C Am", "Am F", "F G7", "G7 C"]);
    // À trois temps, une case tient un accord, ou un par temps.
    const waltz = tuneSong(recordedTune(heard, wish({ beats: 3 }), FILE, "sax"));
    expect(cells(waltz.chords).every((cell) => [1, 3].includes(cell.split(" ").length))).toBe(true);
  });
  it("ne changent ni à la trompette, ni sur un ténor : le disque reste dans son ton", () => {
    expect(songFor(song, "trompette").chords).toBe(song.chords);
    for (const { player } of realsOf("sax")) expect(songFor(song, "sax", player.transposition).chords).toBe(song.chords);
  });
  it("choisissent l'armure avec l'air : sol mi do seuls disent do, avec ces accords c'est du fa", () => {
    const few = [note(67, 16, 4), note(64, 20, 4), note(60, 24, 4), note(64, 28, 4), note(60, 32, 8)];
    const inF = tonesOf(["F", "Dm", "Bb", "C7", "F", "Dm", "Bb", "C7", "F", "F"].map((symbol, bar) => ({ at: ZERO + bar * 4 * BEAT, symbol })), 60);
    const concert = (tones: Float32Array): number => tuneSong(recordedTune(music({ heard: few, tones }), wish(), FILE, "sax")).fifths - 3;
    expect(concert(new Float32Array(0))).toBe(0);
    expect(concert(inF)).toBe(-1);
  });
  it("durent jusque dans la mesure ajoutée devant une levée, et sur toute la musique", () => {
    const early = tuneSong({ ...tune, notes: [{ midi: 69, tick: -48, ticks: 48 }, ...tune.notes] });
    expect(cells(early.chords).slice(0, 4)).toEqual(["C", "C", "Am", "F"]);
    const all = wholeSong(tune as RecordedTune);
    expect(cells(all.chords).slice(0, GRID.length)).toEqual(GRID);
    expect(compileScore(all).measures).toHaveLength(cells(all.chords).length);
  });
  it("se gardent avec l'air ; un accord inconnu, ou qui manque, est refusé", () => {
    expect(readTune(JSON.parse(JSON.stringify(tune)))).toEqual(tune);
    const { chords, ...rest } = tune.recording!;
    const read = (over: unknown) => readTune({ ...tune, recording: { ...rest, chords: over } });
    expect(read(chords)).toEqual(tune);
    for (const bad of [chords!.slice(1), chords!.map(() => "H7"), chords!.map(() => "<b>"), chords!.map(() => 7), "C", {}, null]) expect(read(bad)).toBeUndefined();
  });
  it("restent inconnus si le relevé est muet, ou si le morceau date d'avant", () => {
    const mute = tuneSong(recordedTune(music({ heard: AIR }), wish(), FILE, "sax"));
    expect(mute.recording!.chords).toBeUndefined();
    expect(knowsChords(mute)).toBe(false);
    expect(new Set(cells(mute.chords))).toEqual(new Set(["C"]));
  });
});

describe("la place de celui qui joue l'air", () => {
  const hush = { places: [{ from: 0, side: 0.7854 }, { from: 12.5, side: 0.05 }, { from: 31.25, side: 1.5 }], gain: 1.1 };
  const tune = recordedTune(music({ heard: AIR, hush }), wish(), FILE, "sax");
  it("se garde avec l'air, et se relit ; une place ou un volume impossible est refusé", () => {
    expect(tune.recording!.hush).toEqual(hush);
    expect(readTune(JSON.parse(JSON.stringify(tune)))).toEqual(tune);
    const read = (over: unknown) => readTune({ ...tune, recording: { ...tune.recording!, hush: over } });
    const [first] = hush.places;
    const at = (from: unknown, side: unknown = 0.5) => ({ from, side });
    const bad: unknown[] = [
      null, "x", {}, { gain: 1 }, { ...hush, gain: 400 }, { ...hush, gain: -1 }, { places: hush.places },
      ...[null, "x", [], {}, [null], [at(0, 9)], [at(0, -0.1)], [at(0, NaN)], [at(0, "0")], [at(3)], [at(-1)], [first, at(0)], [first, at(9), at(5)], [first, at(1e9)], [first, at("4")]].map((places) => ({ ...hush, places })),
      // Une place de plus, c'est un filtre de plus : pas question d'en charger l'ordinateur.
      { ...hush, places: Array.from({ length: 40 }, (_, i) => at(i, i / 40)) }, { ...hush, places: Array.from({ length: 5000 }, (_, i) => at(i / 100, i % 2)) },
    ];
    for (const over of bad) expect(read(over), JSON.stringify(over)?.slice(0, 200)).toBeUndefined();
    expect(read({ ...hush, places: hush.places.map((p) => ({ ...p, lien: "http://exemple.fr" })), lien: "http://exemple.fr" })).toEqual(tune);
  });
  it("ne change pas avec l'instrument, et le choix du joueur le suit", () => {
    const song = { ...tuneSong(tune), hush: true as const };
    for (const there of [songFor(song, "trompette"), ...realsOf("sax").map(({ player }) => songFor(song, "sax", player.transposition))]) {
      expect(there.hush).toBe(true);
      expect(there.recording!.hush).toEqual(hush);
    }
    expect(songFor(tuneSong(tune), "trompette")).not.toHaveProperty("hush");
  });
  it("reste inconnue si le disque est en mono", () => expect(recordedTune(music({ heard: AIR }), wish(), FILE, "sax").recording).not.toHaveProperty("hush"));
});

describe("le titre", () => {
  it.each([
    ["01 - Ma chanson.mp3", "Ma chanson"], ["Mon_groupe_-_Ma_chanson (Official Video).m4a", "Mon groupe - Ma chanson"],
    ["99 ballons.ogg", "99 ballons"], [".mp3", "Ma musique"], ["Ma chanson [HQ] [Official Audio].mp3", "Ma chanson"],
  ])("vient du nom du fichier : %s", (file, title) => expect(titleOf(file)).toBe(title));
});
