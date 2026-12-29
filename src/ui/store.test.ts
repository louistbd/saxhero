import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_BINDINGS, rebind } from "../input/bindings";
import type { JudgeEvent } from "../core/judge";
import type { Summary } from "../core/score";
import { DUO_HAT, SOLO_HAT, TOUR_HAT } from "../core/hats";
import { STOPS } from "../core/tour";
import { bestOf, DEFAULT_SETTINGS, hatRank, keepNotes, KEYS_VERSION, learntSteps, masteryOf, parseSettings, rankOf, saveBest, saveRank, saveStep, wayOf } from "./store";

describe("réglages", () => {
  it("part des réglages d'origine", () => expect(parseSettings({})).toEqual(DEFAULT_SETTINGS));
  it("borne et répare les valeurs abîmées", () => {
    const s = parseSettings({ latency: 9, volumes: { sax: -3, band: "fort" }, autoBreath: "oui" });
    expect(s.latency).toBe(0.35);
    expect(s.volumes).toEqual({ ...DEFAULT_SETTINGS.volumes, sax: 0 });
    expect(s.autoBreath).toBe(true);
  });
  it("garde les touches choisies, sauf celles d'avant la nouvelle disposition", () => {
    const bindings = rebind(DEFAULT_BINDINGS, "octave", "KeyV");
    expect(parseSettings({ bindings, keysVersion: KEYS_VERSION }).bindings).toEqual(bindings);
    expect(parseSettings({ bindings }).bindings).toBe(DEFAULT_BINDINGS);
  });
  it("garde le clavier choisi", () => {
    expect(parseSettings({ layout: "azerty" }).layout).toBe("azerty");
    expect(parseSettings({ layout: "dvorak" }).layout).toBe("auto");
  });
  it("garde l'orchestre choisi pour chaque morceau, et oublie ceux qui n'existent pas", () => {
    expect(parseSettings({}).bands).toEqual({});
    expect(parseSettings({ bands: { georgia: "bossa", lac: "tango", saints: 4, jingle: "house" } }).bands).toEqual({ georgia: "bossa", jingle: "house" });
    for (const broken of [null, "bossa", 3]) expect(parseSettings({ bands: broken }).bands).toEqual({});
    expect(parseSettings({}).hushed).toEqual([]);
    expect(parseSettings({ hushed: ["partition-swing-x", 4, null, "partition-soul-y"] }).hushed).toEqual(["partition-swing-x", "partition-soul-y"]);
    for (const broken of [null, "x", { a: 1 }]) expect(parseSettings({ hushed: broken }).hushed).toEqual([]);
  });
  it("se souvient d'un clavier qui s'arrête à six touches", () => {
    expect([parseSettings({}).room, parseSettings({}).narrow]).toEqual([undefined, false]);
    expect(parseSettings({ room: 6, narrow: true })).toMatchObject({ room: 6, narrow: true });
    for (const broken of [0, 3, 7, 5.5, "6", null, [6]]) expect(parseSettings({ room: broken }).room, JSON.stringify(broken)).toBeUndefined();
    expect(parseSettings({ narrow: "oui" }).narrow).toBe(false);
  });
  it("à l'entraînement, l'orchestre n'attend que si le joueur l'a demandé", () => {
    expect([parseSettings({}).waits, parseSettings({ waits: true }).waits, parseSettings({ waits: 1 }).waits]).toEqual([false, true, false]);
  });
  it("au jeu libre, personne ne répond tant que le joueur ne l'a pas demandé", () => {
    expect([parseSettings({}).answers, parseSettings({ answers: true }).answers, parseSettings({ answers: "oui" }).answers]).toEqual([false, true, false]);
  });
  it("joue seul, sauf si le joueur a choisi le duo", () => {
    expect([parseSettings({}).duo, parseSettings({ duo: true }).duo, parseSettings({ duo: "oui" }).duo]).toEqual([false, true, false]);
  });
  it("reste au sax, sauf si le joueur a pris la trompette", () => {
    expect(parseSettings({ autoBreath: false }).instrument).toBe("sax");
    expect([parseSettings({ byEar: true }).byEar, parseSettings({ byEar: "oui" }).byEar]).toEqual([true, false]);
    expect(parseSettings({ instrument: "trompette" }).instrument).toBe("trompette");
    expect(parseSettings({ instrument: "tuba" }).instrument).toBe("sax");
  });
  it("garde le réglage de chaque vrai instrument, et jette celui qui est abîmé", () => {
    const sax = { id: "tenor", lag: 0.08, cents: -12 };
    const trompette = { id: "trompette", lag: 0.2, cents: 0 };
    expect(parseSettings({ real: { sax, trompette } }).real).toEqual({ sax, trompette });
    expect(parseSettings({ real: { sax: trompette, trompette } }).real).toEqual({ trompette });
    for (const broken of [undefined, null, 4, "alto", [], { sax: null }, { sax: { ...sax, lag: "vite" } }]) expect(parseSettings({ real: broken }).real, JSON.stringify(broken)).toEqual({});
    expect([parseSettings({ microphone: "casque" }).microphone, parseSettings({ microphone: 4 }).microphone]).toEqual(["casque", ""]);
  });
});

describe("records et rangs", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    return () => vi.unstubAllGlobals();
  });
  const game = (points: number, pearls: number): Summary => ({ points, pearls }) as Summary;

  it("garde le meilleur, jamais un moins bon", () => {
    expect(rankOf("jingle")).toBeUndefined();
    saveRank("jingle", "sax", 4);
    saveRank("jingle", "sax", 2);
    expect(rankOf("jingle")).toBe(4);
    expect(rankOf("lac")).toBeUndefined();
  });
  it("compte les records d'avant les chapeaux, avec ou sans souffle automatique", () => {
    saveBest("jingle", "auto", game(900, 2));
    saveBest("jingle", "souffle", game(500, 3));
    expect(rankOf("jingle")).toBe(3);
  });
  it("ignore un rang ou un record impossible, et garde les autres", () => {
    localStorage.setItem("saxhero.rangs", JSON.stringify({ a: 99, b: -1, c: 2.5, d: "S", e: null, bon: 4 }));
    expect(["a", "b", "c", "d", "e", "bon"].map((id) => rankOf(id))).toEqual([undefined, undefined, undefined, undefined, undefined, 4]);
    localStorage.setItem("saxhero.records", '{"a/auto":{"points":1e999,"pearls":3},"b/auto":{"points":-5,"pearls":3},"c/auto":{"points":10,"pearls":9},"d/auto":7,"bon/auto":{"points":900,"pearls":3}}');
    expect(["a", "b", "c", "d", "bon"].map((id) => bestOf(id, "auto"))).toEqual([undefined, undefined, undefined, undefined, { points: 900, pearls: 3 }]);
    // Une nouvelle partie remplace ce qui était abîmé.
    expect(saveBest("a", "auto", game(300, 1))).toBe(true);
    saveRank("a", "sax", 1);
    expect([bestOf("a", "auto")?.points, rankOf("a")]).toEqual([300, 1]);
  });
  it("le chapeau du duo compte les morceaux joués à deux, avec l'un ou l'autre instrument, celui des solos les morceaux où l'on a inventé", () => {
    expect([hatRank(DUO_HAT), hatRank(SOLO_HAT)]).toEqual([undefined, undefined]);
    saveRank("georgia", "sax", 5);
    saveRank("georgia/duo", "sax", 4);
    saveRank("georgia/duo", "trompette", 2);
    saveRank("lac/duo", "trompette", 3);
    expect(hatRank(DUO_HAT)).toBeUndefined();
    // Un record gardé avant que ce chapeau existe compte aussi.
    saveBest("partition-soul-12/duo", "souffle", { points: 300, pearls: 5 });
    expect(hatRank(DUO_HAT)).toBe(3);
    expect(hatRank(SOLO_HAT)).toBeUndefined();
    for (const id of ["a", "b", "c", "d"]) saveRank(`${id}/solo`, "sax", 3);
    saveRank("a/solo", "trompette", 3);
    expect(hatRank(SOLO_HAT)).toBe(3);
    saveRank("e/solo", "trompette", 3);
    expect(hatRank(SOLO_HAT)).toBe(5);
    expect(rankOf("georgia")).toBe(5);
  });
  it("une médaille gagnée avec son vrai saxophone compte comme les autres", () => {
    saveBest("jingle", "micro", game(700, 4));
    expect([rankOf("jingle"), rankOf("jingle", "sax"), rankOf("jingle", "trompette")]).toEqual([4, 4, undefined]);
    // Le vrai souffle ne dépend plus du réglage du clavier.
    expect(wayOf({ ...DEFAULT_SETTINGS, autoBreath: false }, true)).toBe("micro");
  });
  it("un meilleur score au rang plus bas ne fait rien perdre", () => {
    saveRank("jingle", "sax", 5);
    saveBest("jingle", "auto", game(500, 5));
    saveBest("jingle", "auto", game(900, 3));
    expect(rankOf("jingle")).toBe(5);
  });
  it("le chapeau d'un morceau suit son rang, celui de la tournée attend toutes les villes", () => {
    const songs = STOPS.flatMap(({ songs: four, encore }) => [...four, encore]);
    const last = songs.pop()!;
    for (const id of songs) saveRank(id, "sax", 2);
    expect([hatRank(songs[0]!), hatRank(TOUR_HAT)]).toEqual([2, undefined]);
    saveRank(last, "trompette", 4);
    expect(hatRank(TOUR_HAT)).toBe(3);
  });
  it("chaque façon de jouer a ses records", () => {
    const trumpet = { ...DEFAULT_SETTINGS, instrument: "trompette" as const };
    const ways = [wayOf(DEFAULT_SETTINGS), wayOf({ ...DEFAULT_SETTINGS, autoBreath: false }), wayOf(trumpet), wayOf({ ...trumpet, autoLips: false }), wayOf(DEFAULT_SETTINGS, true), wayOf(trumpet, true)];
    expect(new Set(ways).size).toBe(6);
    // Le souffle automatique n'existe qu'au sax : le régler ne change rien à la trompette.
    expect(wayOf({ ...trumpet, autoBreath: false })).toBe(wayOf(trumpet));
    saveBest("jingle", wayOf(trumpet), game(900, 4));
    expect(bestOf("jingle", wayOf(trumpet))).toEqual({ points: 900, pearls: 4 });
    expect(bestOf("jingle", wayOf(DEFAULT_SETTINGS))).toBeUndefined();
  });
  it("retient ce que le joueur sait de chaque note, façon par façon", () => {
    const played: JudgeEvent[] = [{ type: "hit", note: 0, grade: "juste", delta: 0, time: 0 }, { type: "miss", note: 1, reason: "fausse", time: 1 }];
    expect(masteryOf("auto").size).toBe(0);
    keepNotes("auto", played, (note) => [69, 68][note]!);
    keepNotes("auto", played, (note) => [69, 68][note]!);
    keepNotes("trompette", played.slice(0, 1), () => 69);
    expect([...masteryOf("auto")]).toEqual([[69, { rate: 1, times: 2 }], [68, { rate: 0, times: 2 }]].sort((a, b) => (a[0] as number) - (b[0] as number)));
    expect([...masteryOf("trompette")]).toEqual([[69, { rate: 1, times: 1 }]]);
    expect(masteryOf("micro").size).toBe(0);
    localStorage.setItem("saxhero.notes", '{"auto":[1,2],"micro":{"68":[0.5,4],"69":"x"}}');
    expect([masteryOf("auto").size, [...masteryOf("micro")]]).toEqual([0, [[68, { rate: 0.5, times: 4 }]]]);
  });
  it("chaque instrument a ses rangs et ses leçons, et le chapeau compte le meilleur des deux", () => {
    saveRank("jingle", "sax", 2);
    saveRank("jingle", "trompette", 4);
    expect(rankOf("jingle", "sax")).toBe(2);
    expect(rankOf("jingle", "trompette")).toBe(4);
    expect(rankOf("jingle")).toBe(4);
    saveBest("lac", "trompette-levres", game(100, 1));
    expect(rankOf("lac", "sax")).toBeUndefined();
    expect(rankOf("lac", "trompette")).toBe(1);
    saveStep("jingle", "sax", "a");
    saveStep("jingle", "trompette", "b");
    expect([...learntSteps("jingle", "sax")]).toEqual(["a"]);
    expect([...learntSteps("jingle", "trompette")]).toEqual(["b"]);
  });
});
