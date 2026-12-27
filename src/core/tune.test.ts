import { describe, expect, it } from "vitest";
import { SONGS } from "../songs";
import { INSTRUMENTS } from "./instruments";
import { compileScore, makeTimeline, type Score } from "./notation";
import { fileTime, type Recording } from "./recording";
import { isMine } from "./sheetSong";
import { REALS } from "./real";
import { earliest, erase, lengthName, nudge, openTuneFile, punchIn, readTune, repitch, resize, translator, tuneFile, tuneFileName, tuneFor, tuneSong, type Tune } from "./tune";
import type { TuneNote } from "./transcribe";
import { songFor } from "./transpose";

/** « 67@0+48 » : la note 67 au tic 0, pendant 48 tics. */
const read = (text: string): TuneNote[] => text.split(" ").filter(Boolean).map((t) => {
  const [, midi, tick, ticks] = /^(\d+)@(-?\d+)\+(\d+)$/.exec(t)!;
  return { midi: Number(midi), tick: Number(tick), ticks: Number(ticks) };
});
const show = (notes: readonly TuneNote[]): string => notes.map((n) => `${n.midi}@${n.tick}+${n.ticks}`).join(" ");
const NOTES = read("67@0+48 69@48+48 71@96+96 72@240+48");
/** Trente secondes de la musique du joueur, à 120 à la noire. */
const MUSIC: Recording = { id: "a", file: "a.mp3", seconds: 30, gain: 1, cents: 0, beats: Array.from({ length: 41 }, (_, i) => i / 2) };

describe("retoucher un air", () => {
  it("change la hauteur d'une note, sans sortir de l'étendue du sax", () => {
    expect(show(repitch(NOTES, 1, 70))).toBe("67@0+48 70@48+48 71@96+96 72@240+48");
    expect([repitch(NOTES, 0, 40)[0]!.midi, repitch(NOTES, 0, 120)[0]!.midi]).toEqual([58, 90]);
    expect([repitch(NOTES, 0, 40, INSTRUMENTS.trompette)[0]!.midi, repitch(NOTES, 0, 120, INSTRUMENTS.trompette)[0]!.midi]).toEqual([54, 84]);
  });
  it("efface une note : celle d'avant la remplace si elles se touchaient", () => {
    expect(show(erase(NOTES, 1))).toBe("67@0+96 71@96+96 72@240+48");
    expect(show(erase(NOTES, 0))).toBe("69@48+48 71@96+96 72@240+48");
    expect(show(erase(NOTES, 3))).toBe("67@0+48 69@48+48 71@96+96");
  });
  it("allonge d'une croche : dans le silence, ou en poussant la note suivante", () => {
    expect(show(resize(NOTES, 2, 1))).toBe("67@0+48 69@48+48 71@96+120 72@240+48");
    expect(show(resize(NOTES, 0, 1))).toBe("67@0+72 69@72+24 71@96+96 72@240+48");
    // La suivante n'a plus de place : rien ne change.
    const tight = read("67@0+48 69@48+24 71@72+24");
    expect(resize(tight, 0, 1)).toBe(tight);
  });
  it("raccourcit d'une croche, et ne fait jamais disparaître une note", () => {
    expect(show(resize(NOTES, 2, -1))).toBe("67@0+48 69@48+48 71@96+72 72@240+48");
    const short = read("67@0+24");
    expect(resize(short, 0, -1)).toBe(short);
    // Après un triolet, on retombe sur une croche.
    expect(show(resize(read("67@0+32"), 0, -1))).toBe("67@0+24");
  });
  it("joue une note plus tôt ou plus tard, sans trou avec ses voisines", () => {
    expect(show(nudge(NOTES, 1, 1))).toBe("67@0+72 69@72+24 71@96+96 72@240+48");
    expect(show(nudge(NOTES, 1, -1))).toBe("67@0+24 69@24+72 71@96+96 72@240+48");
    // Seule dans le silence, elle garde sa durée.
    expect(show(nudge(NOTES, 3, 1))).toBe("67@0+48 69@48+48 71@96+96 72@264+48");
    expect(show(nudge(NOTES, 3, -1))).toBe("67@0+48 69@48+48 71@96+96 72@216+48");
    const tight = read("67@0+24 69@24+24");
    expect(nudge(tight, 1, -1)).toBe(tight);
    // La première peut commencer avant la mesure.
    expect(show(nudge(NOTES, 0, -1))).toBe("67@-24+72 69@48+48 71@96+96 72@240+48");
  });
  it("remplace les mesures rejouées et garde les autres", () => {
    const old = read("67@0+192 69@192+192 71@384+192 72@576+192");
    expect(show(punchIn(old, read("60@192+96 62@288+96"), 192, 384))).toBe("67@0+192 60@192+96 62@288+96 71@384+192 72@576+192");
    // Une levée prend la fin de la mesure d'avant ; une note trop tenue s'arrête où l'ancien air reprend.
    expect(show(punchIn(old, read("60@168+24 62@192+240"), 192, 384))).toBe("67@0+168 60@168+24 62@192+192 71@384+192 72@576+192");
    expect(show(punchIn(old, [], 192, 384))).toBe("67@0+192 71@384+192 72@576+192");
    expect(show(punchIn([], read("60@0+48"), 0, 192))).toBe("60@0+48");
  });
});

describe("un air créé dans le jeu", () => {
  const tune = (patch: Partial<Tune> = {}): Tune => ({ title: "Mon air", beats: 4, bpm: 120, style: "bossa", times: 1, notes: NOTES, ...patch });

  it("devient un morceau avec son orchestre, et garde de quoi le retoucher", () => {
    const song = tuneSong(tune());
    expect([song.title, song.credit, song.bpm, song.style, isMine(song)]).toEqual(["Mon air", "Joué par toi", 120, "bossa", true]);
    expect(song.tune).toEqual(tune());
    expect(tuneSong(tune({ times: 2 })).melody.length).toBeGreaterThan(song.melody.length);
  });
  it("écrit une note par note jouée, dans l'ordre : on retrouve celle qu'on veut corriger", () => {
    for (const song of SONGS) {
      if (![3, 4, 5].includes(song.beats) || song.beatUnit !== 4) continue;
      const notes = compileScore(song).notes.map(({ midi, tick, ticks }) => ({ midi, tick, ticks }));
      const again = compileScore(tuneSong(tune({ beats: song.beats as 3 | 4 | 5, notes }))).notes;
      expect([song.id, again.map((n) => n.midi)]).toEqual([song.id, notes.map((n) => n.midi)]);
    }
  });
  it("joué à la trompette, il reste pour la trompette : mêmes notes écrites, orchestre à sa hauteur", () => {
    const low = tune({ instrument: "trompette", notes: read("55@0+48 57@48+48 59@96+96 60@240+144") });
    const song = tuneSong(low);
    expect(song.instrument).toBe("trompette");
    expect(compileScore(song).notes.map((n) => n.midi)).toEqual([55, 57, 59, 60]);
    // Un air qui finit sur un do écrit finit sur un si♭ à la trompette, sur un mi♭ à l'alto.
    const last = (t: Tune): string => tuneSong(t).chords.split(" | ").at(-1)!;
    expect(last(low)).toMatch(/^Bb/);
    expect(last(tune({ notes: read("67@0+48 69@48+48 71@96+96 72@240+144") }))).toMatch(/^Eb/);
    expect(readTune(JSON.parse(JSON.stringify(low)))).toEqual(low);
  });
  it("passe d'un instrument à l'autre pour être retouché, sans changer de rythme", () => {
    const mine = tune();
    const there = tuneFor(mine, "trompette");
    expect(there).toEqual({ ...mine, instrument: "trompette" });
    expect(tuneFor(there, "sax")).toEqual(mine);
    expect(tuneFor(mine, "sax")).toBe(mine);
    // Trop aigu pour la trompette : l'air entier descend, les notes gardent leurs écarts.
    const high = tuneFor(tune({ notes: read("83@0+48 86@48+48 88@96+96 90@240+48") }), "trompette").notes;
    expect(Math.max(...high.map((n) => n.midi))).toBeLessThanOrEqual(84);
    expect(high.map((n) => [n.midi - high[0]!.midi, n.tick, n.ticks])).toEqual([[0, 0, 48], [3, 48, 48], [5, 96, 96], [7, 240, 48]]);
  });
  it("joué avec un vrai ténor, il garde les notes lues ; sur un enregistrement, il garde les sons", () => {
    const tenor = REALS.tenor.player;
    const free = translator(tune(), tenor);
    expect([free.keep(74), free.read(74)]).toEqual([74, 74]);
    // Un ré du ténor sonne comme un la de l'alto.
    const music = { id: "a", file: "a.mp3", seconds: 30, gain: 1, cents: 0, beats: Array.from({ length: 41 }, (_, i) => i / 2) };
    const over = tune({ recording: music, swing: 0.5 });
    const { keep, read: name } = translator(over, tenor);
    expect([keep(74), name(69)]).toEqual([69, 74]);
    expect(NOTES.map((n) => keep(name(n.midi)))).toEqual(NOTES.map((n) => n.midi));
    // Ce qu'il lit en jouant est ce qu'il lit dans l'éditeur.
    const written = compileScore(songFor(tuneSong(over), "sax", tenor.transposition)).notes.map((n) => n.midi);
    expect(written.map((m) => m % 12)).toEqual(NOTES.map((n) => name(n.midi) % 12));
    // Le clavier ne change rien.
    for (const id of ["sax", "trompette"] as const) expect(translator({ ...over, instrument: id }, INSTRUMENTS[id]).keep(70)).toBe(70);
  });
  it("ramène d'une octave ce que nos doigtés n'atteignent pas : un vrai sax va plus haut, et le ténor plus bas", () => {
    const { lowest, highest } = INSTRUMENTS.sax;
    expect([translator(tune(), REALS.alto.player).keep(highest + 3), translator(tune(), REALS.alto.player).keep(highest)]).toEqual([highest - 9, highest]);
    const over = tune({ recording: { id: "a", file: "a.mp3", seconds: 30, gain: 1, cents: 0, beats: [0, 1] } });
    for (const id of ["soprano", "tenor", "baryton"] as const) for (let midi = lowest; midi <= highest; midi++) {
      const kept = translator(over, REALS[id].player).keep(midi);
      expect(kept >= lowest && kept <= highest, `${id} ${midi} : ${kept}`).toBe(true);
    }
  });
  it("se relit dans un fichier, sans rien garder d'autre", () => {
    expect(readTune(JSON.parse(JSON.stringify(tune())))).toEqual(tune());
    const extra = { ...tune(), title: "  <b>Ah</b>\u0000 ", lien: "http://exemple.fr", notes: NOTES.map((n) => ({ ...n, onclick: "non" })) };
    expect(readTune(extra)).toEqual(tune({ title: "<b>Ah</b>" }));
    expect(readTune({ ...tune(), title: "x".repeat(300) })!.title).toHaveLength(60);
  });
  it("refuse un fichier abîmé ou trafiqué", () => {
    const [first, ...rest] = NOTES;
    const bad: unknown[] = [
      undefined, null, 3, "air", [], {}, { ...tune(), title: 4 }, { ...tune(), instrument: "flûte" }, { ...tune(), instrument: "constructor" }, { ...tune({ instrument: "trompette" }), notes: read("85@0+48") }, { ...tune(), beats: 7 }, { ...tune(), beats: "4" }, { ...tune(), bpm: 0 }, { ...tune(), bpm: 1e9 }, { ...tune(), bpm: NaN },
      { ...tune(), style: "métal" }, { ...tune(), style: "constructor" }, { ...tune(), times: 0 }, { ...tune(), times: 99 }, { ...tune(), notes: [] }, { ...tune(), notes: "do ré mi" }, { ...tune(), notes: [null] },
      ...[{ midi: 57 }, { midi: 91 }, { midi: 60.5 }, { tick: 1.5 }, { tick: 3 }, { tick: -1e6 }, { ticks: 0 }, { ticks: -48 }, { ticks: 1e9 }, { tick: Infinity }].map((patch) => ({ ...tune(), notes: [{ ...first, ...patch }, ...rest] })),
      // Deux notes à la fois, ou dans le désordre : un sax n'en joue qu'une.
      { ...tune(), notes: [...NOTES].reverse() }, { ...tune(), notes: read("67@0+96 69@48+48") }, { ...tune(), notes: read("67@0+48 69@400000+48") },
      { ...tune(), notes: Array.from({ length: 20_000 }, (_, i) => ({ midi: 67, tick: i * 12, ticks: 12 })) },
      // Des places qui ne s'écrivent pas en notes : le morceau perdrait les siennes, ou ne s'ouvrirait pas.
      { ...tune(), notes: read("67@0+28 69@28+4 71@32+4 72@36+12") }, { ...tune({ recording: MUSIC, swing: 0.5 }), notes: read("67@4+16 69@64+96 71@160+4") },
    ];
    for (const value of bad) expect([JSON.stringify(value)?.slice(0, 200), readTune(value)]).toEqual([JSON.stringify(value)?.slice(0, 200), undefined]);
  });
  it("ne recule jamais de plus d'une mesure avant la première : au-delà, l'air ne se relirait plus", () => {
    for (const beats of [3, 4, 5] as const) {
      let notes: readonly TuneNote[] = NOTES;
      for (let i = 0; i < 20; i++) notes = nudge(notes, 0, -1, earliest({ beats }));
      expect([beats, notes[0]!.tick]).toEqual([beats, -beats * 48]);
      expect(readTune({ ...tune({ beats }), notes })).toBeDefined();
      expect(nudge(notes, 0, -1, earliest({ beats }))).toBe(notes);
    }
  });
  it("sur sa musique, une levée jouée pendant le décompte ajoute une mesure devant, sans rien décaler", () => {
    const plain = compileScore(tuneSong(tune({ recording: MUSIC, swing: 0.5 })));
    const early = tune({ recording: MUSIC, swing: 0.5, notes: read("65@-48+48 67@0+48 69@48+48 71@96+96 72@240+48") });
    const song = tuneSong(early);
    const score = compileScore(song);
    expect(score.notes.map((n) => [n.midi, n.measure])).toEqual([[65, 0], [67, 1], [69, 1], [71, 1], [72, 2]]);
    expect(score.measures.length).toBe(plain.measures.length + 1);
    // Chaque note reste sur le même instant du fichier.
    const at = (s: Score, i: number): number => fileTime(s.song.recording!, 1, makeTimeline(s, 1).notes[i]!.start);
    for (const i of [0, 1, 2, 3]) expect(at(score, i + 1)).toBeCloseTo(at(plain, i), 6);
    expect(at(score, 0)).toBeCloseTo(at(plain, 0) - 0.5, 6);
    expect(readTune(JSON.parse(JSON.stringify(early)))).toEqual(early);
  });
  it("sur sa musique, des notes bien après la fin avancent encore, à la même vitesse", () => {
    const late = tuneSong(tune({ recording: { ...MUSIC, beats: MUSIC.beats.slice(0, 5) }, swing: 0.5, notes: read("67@0+48 69@1920+48 71@1968+48") }));
    const { notes } = makeTimeline(compileScore(late), 1);
    expect(notes.map((n) => n.start)).toEqual([0, 20, 20.5]);
  });
  it("s'envoie dans un fichier, et se rouvre chez un ami", () => {
    expect(openTuneFile(tuneFile(tune({ title: "Quai « nº 9 »" })))).toEqual(tune({ title: "Quai « nº 9 »" }));
    for (const text of ["", "pas du JSON", "null", "[]", JSON.stringify(tune()), JSON.stringify({ saxhero: 2, tune: tune() }), JSON.stringify({ saxhero: 1, tune: { ...tune(), bpm: "120" } })]) expect([text.slice(0, 40), openTuneFile(text)]).toEqual([text.slice(0, 40), undefined]);
    expect([tuneFileName(tune({ title: "L'été à Québec !" })), tuneFileName(tune({ title: "../..\\?*" }))]).toEqual(["l-ete-a-quebec.saxhero", "mon-morceau.saxhero"]);
  });
  it("nomme les durées comme sur une partition", () => {
    expect([12, 24, 48, 72, 96, 192, 120].map(lengthName)).toEqual(["une double croche", "une croche", "une noire", "une noire pointée", "une blanche", "une ronde", "2,5 temps"]);
  });
});
