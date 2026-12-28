import { describe, expect, it } from "vitest";
import { secondVoice } from "../core/duo";
import { filterFor } from "../core/hush";
import { INSTRUMENTS, type InstrumentId } from "../core/instruments";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { songFor } from "../core/transpose";
import { SONGS } from "../songs";
import { planBand } from "./engine";
import type { Studio } from "./studio";
import { drawing, nuance, VOICES, type SaxVoice } from "./timbre";

describe("voix du joueur", () => {
  it("ont chacune un nom, et des sons à un ton et demi au plus de toute note du jeu", () => {
    const all = Object.values(VOICES).flat();
    expect(new Set(all.map((v) => v.id)).size).toBe(all.length);
    for (const v of all) expect(v.name && v.what).toBeTruthy();
    for (const v of VOICES.sax) for (let midi = 56; midi <= 81; midi++) expect(v.sounds.some((s) => Math.abs(s.midi - midi) <= 3), `${v.id} ${midi}`).toBe(true);
    // Les notes des morceaux à la trompette ; ses six notes les plus graves s'éloignent un peu plus.
    for (const v of VOICES.trompette) for (let midi = 58; midi <= 82; midi++) expect(v.sounds.some((s) => Math.abs(s.midi - midi) <= 3), `${v.id} ${midi}`).toBe(true);
  });
  it("vont avec leur instrument : à la trompette, pas un son de sax", () => {
    for (const id of Object.keys(INSTRUMENTS) as InstrumentId[]) expect(VOICES[id].length).toBeGreaterThan(3);
    const files = (id: InstrumentId): string[] => VOICES[id].filter((v) => !v.id.startsWith("canard")).map((v) => v.file);
    expect(files("trompette").filter((f) => files("sax").includes(f))).toEqual([]);
  });
  it("jouent l'aigu moins fort", () => expect(nuance(80, 1)).toBeLessThan(nuance(65, 1)));
  it("dessinent la note sur sa durée : vibrato sur les longues seulement, et jamais après la fin", () => {
    const voice = VOICES.sax[0]!;
    expect(drawing(voice, 0.3)).toMatchObject({ vibrato: Infinity, fall: undefined });
    const long = drawing(voice, 2);
    expect(long.vibrato + long.enter).toBeLessThan(2);
    expect(long.fall!).toBeGreaterThan(long.rise);
  });
});

describe("la musique du joueur", () => {
  const recording = { id: "a", file: "a.mp3", seconds: 30, gain: 0.5, cents: 0, beats: Array.from({ length: 41 }, (_, i) => 2 + i / 2), hush: { side: Math.PI / 4, gain: 0.8 } };
  const song = {
    id: "partition-swing-x", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 4 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0,
    melody: "C5:1 | C5:1 | C5:1 | C5:1", chords: "C | C | C | C", sections: [{ name: "A", from: 1, to: 4 }], style: "swing", recording,
  } as SongSource;
  interface Node { readonly kind: string; to?: Node; readonly volumes: number[]; buffer?: { readonly paths: number }; normalize?: boolean }
  /** Où part la musique, à quelle heure, de quel instant du fichier, et par quoi elle passe. */
  function music(played: SongSource, speed = 1): { readonly at: number; readonly from: number | undefined; readonly through: readonly Node[] }[] {
    const node = (kind: string): Node => {
      const it: Node = { kind, volumes: [] };
      const note = (v: number): void => void it.volumes.push(v);
      return Object.assign(it, { connect: (to: Node) => (it.to = to), gain: { value: 0, setValueAtTime: note, linearRampToValueAtTime: note } });
    };
    const heard: { at: number; from: number | undefined; through: Node[] }[] = [];
    const ctx = {
      sampleRate: 48000, createGain: () => node("volume"), createConvolver: () => node("filtre"),
      createBuffer: (paths: number) => ({ paths, copyToChannel: () => {} }),
    };
    const studio = {
      ctx, music: { id: "a", sound: { sampleRate: 48000, numberOfChannels: 2, duration: 30, getChannelData: () => new Float32Array(48000) } },
      playSound: (_: unknown, at: number, out: Node, o?: { from: number }) => {
        const through: Node[] = [];
        for (let n: Node | undefined = out; n; n = n.to) through.push(n);
        heard.push({ at, from: o?.from, through });
      },
    } as unknown as Studio;
    const end = node("sortie");
    const score = compileScore(played);
    const request = { timeline: makeTimeline(score, speed), fromTick: 0, toTick: score.ticks, startAt: 10, countInBeats: 0, melody: false, metronome: false };
    for (const p of planBand(studio, request, { music: end } as unknown as ReturnType<Studio["openBand"]>)) p.play(p.at);
    return heard;
  }
  it("d'habitude, elle joue telle quelle", () => {
    const [only, ...more] = music(song);
    expect(more).toEqual([]);
    expect(only!.through.map((n) => n.kind)).toEqual(["volume", "sortie"]);
    expect(Math.max(...only!.through[0]!.volumes)).toBe(0.5);
  });
  it.each([1, 0.7])("le soliste baissé, elle passe par le filtre et part plus tôt de son retard ; à la vitesse %s", (speed) => {
    const [plain, low] = [music(song, speed)[0]!, music({ ...song, hush: true }, speed)[0]!];
    expect(low.through.map((n) => n.kind)).toEqual(["filtre", "volume", "sortie"]);
    const [filter, volume] = low.through as [Node, Node];
    expect(filter).toMatchObject({ normalize: false, buffer: { paths: 4 } });
    expect(Math.max(...volume.volumes)).toBe(0.8);
    expect(low.from).toBe(plain.from);
    expect(plain.at - low.at).toBeCloseTo(filterFor(Math.PI / 4, 48000).lag, 4);
  });
  it("sur un disque où on ne sait pas le faire, le demander ne change rien", () => {
    const { hush: _, ...mono } = recording;
    expect(music({ ...song, recording: mono, hush: true })[0]!.through.map((n) => n.kind)).toEqual(["volume", "sortie"]);
  });
});

describe("en duo", () => {
  type Note = { readonly who: string; readonly midi: number; readonly at: number };
  /** Ce que jouent les deux musiciens à vent, sans rien faire entendre. */
  function winds(song: SongSource, o: { melody: boolean; from?: number; to?: number; speed?: number }): Note[] {
    const notes: Note[] = [];
    const studio = {
      playBand: () => undefined, click: () => undefined,
      playModel: (midi: number, at: number, _seconds: number, _attack: boolean, _out: unknown, voice?: SaxVoice) => { notes.push({ who: voice?.id ?? "joueur", midi, at }); },
    } as unknown as Studio;
    const out = { band: {}, music: {}, clicks: {}, wind: () => ({}) } as unknown as ReturnType<Studio["openBand"]>;
    const score = compileScore(song);
    const [first, last] = [score.measures[(o.from ?? 1) - 1]!, score.measures[(o.to ?? score.measures.length) - 1]!];
    const request = { timeline: makeTimeline(score, o.speed ?? 1), fromTick: first.tick, toTick: last.tick + last.ticks, startAt: 0, countInBeats: 0, melody: o.melody, metronome: false };
    for (const p of planBand(studio, request, out)) p.play(p.at);
    return notes;
  }
  const georgia = SONGS.find((s) => s.id === "georgia")!;
  const duet = secondVoice(georgia, "trompette");

  it("l'autre musicien joue l'air, avec sa voix, et le joueur garde la sienne pour lui", () => {
    const alone = winds(georgia, { melody: true });
    expect(alone.every((n) => n.who === "joueur")).toBe(true);
    expect(winds(duet, { melody: false })).toEqual(alone.map((n) => ({ ...n, who: "trompette" })));
    expect(winds(georgia, { melody: false })).toEqual([]);
  });
  it("on entend les deux voix ensemble pour écouter le modèle", () => {
    const both = winds(duet, { melody: true });
    expect(both.filter((n) => n.who === "trompette")).toEqual(winds(duet, { melody: false }));
    expect(both.filter((n) => n.who === "joueur").map((n) => n.midi)).toEqual(compileScore(duet).notes.map((n) => n.midi + INSTRUMENTS.sax.transposition));
  });
  it("l'air suit le passage et la vitesse", () => {
    const slow = winds(duet, { melody: false, from: 5, to: 8, speed: 0.5 });
    const all = winds(duet, { melody: false, from: 5, to: 8 });
    expect(slow.length).toBeGreaterThan(5);
    expect(slow.map((n) => n.midi)).toEqual(all.map((n) => n.midi));
    slow.forEach((n, i) => expect(n.at).toBeCloseTo(all[i]!.at * 2, 6));
  });
  it("reste à la portée de l'autre instrument : une octave plus haut s'il le faut", () => {
    // Un vrai ténor sonne une neuvième sous ce qu'il lit : trop grave pour une trompette.
    const tenor = secondVoice(songFor(georgia, "sax", -14), "trompette");
    const low = compileScore({ ...tenor, melody: tenor.lead!.melody }).notes.map((n) => n.midi - 14);
    expect(winds(tenor, { melody: false }).map((n) => n.midi)).toEqual(low.map((midi) => midi + 12));
  });
});
