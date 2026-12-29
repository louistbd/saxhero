import { describe, expect, it } from "vitest";
import { secondVoice } from "../core/duo";
import { filterFor } from "../core/hush";
import { INSTRUMENTS, type InstrumentId } from "../core/instruments";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import { songFor } from "../core/transpose";
import { SONGS } from "../songs";
import { planBand, touchesOf, windOf } from "./engine";
import type { Studio } from "./studio";
import type { TakeRequest } from "./types";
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
  const recording = { id: "a", file: "a.mp3", seconds: 30, gain: 0.5, cents: 0, beats: Array.from({ length: 41 }, (_, i) => 2 + i / 2), hush: { places: [{ from: 0, side: Math.PI / 4 }], gain: 0.8 } };
  const song = {
    id: "partition-swing-x", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 4 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0,
    melody: "C5:1 | C5:1 | C5:1 | C5:1", chords: "C | C | C | C", sections: [{ name: "A", from: 1, to: 4 }], style: "swing", recording,
  } as SongSource;
  interface Node { readonly kind: string; readonly to: Node[]; readonly gain: { value: number }; readonly turns: { readonly to: number; readonly at: number; readonly slow: boolean }[]; buffer?: { readonly paths: number }; normalize?: boolean }
  /** Volume d'un bouton à l'heure `t`, avec tous les changements programmés. */
  const volume = ({ gain, turns }: Node, t: number): number => {
    let [now, since] = [gain.value, -Infinity];
    for (const turn of turns) {
      if (turn.at > t) return turn.slow ? now + ((turn.to - now) * (t - since)) / (turn.at - since) : now;
      [now, since] = [turn.to, turn.at];
    }
    return now;
  };
  /** Tous les chemins de la musique, du départ à la sortie. */
  const ways = (from: Node): Node[][] => (from.to.length === 0 ? [[from]] : from.to.flatMap((next) => ways(next).map((way) => [from, ...way])));
  const filters = (from: Node): Node[] => ways(from).flatMap((way) => way.filter((n) => n.kind === "filtre"));
  /** Où part la musique, à quelle heure, de quel instant du fichier, et par quoi elle passe. */
  function music(played: SongSource, speed = 1, bar = 1): { readonly at: number; readonly from: number | undefined; readonly into: Node }[] {
    const node = (kind: string): Node => {
      const turns: { to: number; at: number; slow: boolean }[] = [], to: Node[] = [];
      const note = (slow: boolean) => (v: number, at: number): void => {
        expect(at).toBeGreaterThanOrEqual(turns.at(-1)?.at ?? 0);
        turns.push({ to: v, at, slow });
      };
      return Object.assign({ kind, turns, to, gain: { value: 1, setValueAtTime: note(false), linearRampToValueAtTime: note(true) } }, { connect: (next: Node) => void to.push(next) });
    };
    const heard: { at: number; from: number | undefined; into: Node }[] = [];
    const ctx = {
      sampleRate: 48000, createGain: () => node("volume"), createConvolver: () => node("filtre"),
      createBuffer: (paths: number) => ({ paths, copyToChannel: () => {} }),
    };
    const studio = {
      ctx, music: { id: "a", sound: { sampleRate: 48000, numberOfChannels: 2, duration: 30, getChannelData: () => new Float32Array(48000) } },
      playSound: (_: unknown, at: number, into: Node, o?: { from: number }) => void heard.push({ at, from: o?.from, into }),
    } as unknown as Studio;
    const end = node("sortie");
    const score = compileScore(played);
    const request = { timeline: makeTimeline(score, speed), fromTick: score.measures[bar - 1]!.tick, toTick: score.ticks, startAt: 10, countInBeats: 0, melody: false, metronome: false };
    for (const p of planBand(studio, request, { music: end } as unknown as ReturnType<Studio["openBand"]>)) p.play(p.at);
    return heard;
  }
  it("d'habitude, elle joue telle quelle", () => {
    const [only, ...more] = music(song);
    expect(more).toEqual([]);
    const [way, ...others] = ways(only!.into);
    expect(others).toEqual([]);
    expect(way!.map((n) => n.kind)).toEqual(["volume", "sortie"]);
    expect(volume(way![0]!, 12)).toBe(0.5);
  });
  it.each([1, 0.7])("le soliste baissé, elle passe par un filtre et part plus tôt de son retard ; à la vitesse %s", (speed) => {
    const [plain, low] = [music(song, speed)[0]!, music({ ...song, hush: true }, speed)[0]!];
    expect(filters(low.into)).toHaveLength(1);
    expect(filters(low.into)[0]).toMatchObject({ normalize: false, buffer: { paths: 4 } });
    const loud = ways(low.into)[0]!.filter((n) => n.kind === "volume").reduce((all, n) => all * volume(n, 12), 1);
    expect(loud).toBeCloseTo(0.8, 6);
    expect(low.from).toBe(plain.from);
    expect(plain.at - low.at).toBeCloseTo(filterFor(Math.PI / 4, 48000).lag, 4);
  });
  describe("quand deux solistes se relaient, l'un à gauche et l'autre à droite", () => {
    const places = [{ from: 0, side: 0.1 }, { from: 5, side: 1.4 }, { from: 7, side: 0.1 }];
    const duet = { ...song, hush: true as const, recording: { ...recording, hush: { places, gain: 0.8 } } };
    /** Ce que laissent passer les deux filtres, à l'heure `t` où le son y entre. */
    const open = (into: Node, t: number): number[] => ways(into).map((way) => volume(way[way.findIndex((n) => n.kind === "filtre") - 1]!, t));
    // Le morceau commence à dix heures, sur l'instant 2 du fichier.
    const when = (t: number, speed: number): number => 10 + (t - 2) / speed - filterFor(0.1, 48000).lag;
    it.each([1, 0.7])("chacun a son filtre, et le relais tombe à l'heure ; à la vitesse %s", (speed) => {
      const { into } = music(duet, speed)[0]!;
      expect(filters(into)).toHaveLength(2);
      for (const [t, first, second] of [[2.5, 1, 0], [4.9, 1, 0], [5, 0.5, 0.5], [5.1, 0, 1], [6.9, 0, 1], [7.1, 1, 0], [9, 1, 0]] as const)
        for (const [i, v] of [first, second].entries()) expect(open(into, when(t, speed))[i], `filtre ${i + 1}, instant ${t}`).toBeCloseTo(v, 2);
    });
    it("la musique passe toujours entière : ce que perd l'un, l'autre le gagne", () => {
      const { into } = music(duet)[0]!;
      for (let t = 2; t < 9; t += 0.01) expect(open(into, when(t, 1)).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 6);
    });
    it("en partant du milieu du morceau, c'est tout de suite le bon", () => {
      // La troisième mesure commence à l'instant 6 du fichier, chez le second.
      const { into, at } = music(duet, 1, 3)[0]!;
      expect(open(into, at)).toEqual([0, 1]);
      expect(open(into, at + 0.9)).toEqual([0, 1]);
      expect(open(into, at + 1.2)).toEqual([1, 0]);
    });
  });
  it("sur un disque où on ne sait pas le faire, le demander ne change rien", () => {
    const { hush: _, ...mono } = recording;
    expect(filters(music({ ...song, recording: mono, hush: true })[0]!.into)).toEqual([]);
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

describe("la place des musiciens", () => {
  /** De gauche (−1) à droite (1), et sa force. */
  const place = (take: Partial<TakeRequest>): readonly [string | undefined, number | undefined, number] => {
    let found: [string | undefined, number | undefined, number] | undefined;
    const outs = { wind: (voice?: SaxVoice, pan?: number, level = 1) => { found = [voice?.id, pan, level]; } } as unknown as ReturnType<Studio["openBand"]>;
    windOf(outs, { sounds: [], zero: 0, ...take });
    return found!;
  };
  it("le joueur est devant, au milieu ; celui qui lui répond, un peu à droite et moins fort ; ses riffs, derrière", () => {
    expect(place({})).toEqual([undefined, undefined, 1]);
    const [voice, pan, level] = place({ voice: "trompette", beside: true });
    expect([voice, pan]).toEqual(["trompette", 0.35]);
    const [, left, low] = place({ voice: "tenor", behind: -0.65 });
    expect(left).toBe(-0.65);
    expect(low).toBeLessThan(level);
    expect(level).toBeLessThan(1);
  });
});

describe("l'orchestre qui attend", () => {
  /** Ce que joue un musicien, et par quelle sortie : l'orchestre, ou un instrument à vent à sa place. */
  function played(song: SongSource) {
    const heard: { who: string; midi: number; out: string }[] = [];
    const studio = {
      playBand: (e: { part: string; midi: number }, _at: number, seconds: number, out: string) => { heard.push({ who: e.part, midi: e.midi, out }); return { seconds }; },
      playModel: (midi: number, _at: number, _seconds: number, _attack: boolean, out: string, partner?: SaxVoice) => { heard.push({ who: partner!.id, midi, out }); return {}; },
    } as unknown as Studio;
    const timeline = makeTimeline(compileScore(song), 1);
    const outs = { band: "orchestre", wind: (voice?: SaxVoice, pan = 0) => `${voice!.id}, ${pan > 0 ? "à droite" : "au centre"}` } as unknown as ReturnType<Studio["openBand"]>;
    const touches = touchesOf(studio, timeline, outs);
    // Chacun joue par sa propre porte : ici, celle de l'orchestre qui attend.
    for (const t of touches) t.play(0, t.into);
    return { timeline, touches, heard };
  }
  it("joue l'accompagnement léger du morceau, sans batterie, aux instants écrits", () => {
    for (const id of ["saints", "georgia", "mapleleaf"]) {
      const { timeline, touches, heard } = played(SONGS.find((s) => s.id === id)!);
      const who = new Set(heard.map((h) => h.who));
      expect([who.has("bass"), who.has("piano"), who.has("drums"), who.has("horn")], id).toEqual([true, true, false, false]);
      expect(new Set(heard.map((h) => h.out))).toEqual(new Set(["orchestre"]));
      for (const t of touches) {
        expect(t.end).toBeGreaterThan(t.start);
        expect(t.start).toBeLessThan(timeline.duration);
      }
    }
  });
  it("en duo, l'autre musicien joue l'air à sa place, et attend aussi", () => {
    const song = SONGS.find((s) => s.id === "saints")!;
    const { heard, touches } = played(secondVoice(songFor(song, "sax"), "trompette"));
    const partner = heard.filter((h) => h.who === "trompette");
    expect(partner).toHaveLength(compileScore(song).notes.length);
    expect(new Set(partner.map((h) => h.out))).toEqual(new Set(["trompette, à droite"]));
    expect(touches).toHaveLength(heard.length);
  });
});
