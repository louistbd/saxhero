import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_BINDINGS, rebind } from "../input/bindings";
import type { Summary } from "../core/score";
import { DEFAULT_SETTINGS, KEYS_VERSION, parseSettings, rankOf, saveBest, saveRank } from "./store";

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
});

describe("rangs", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
    return () => vi.unstubAllGlobals();
  });
  const game = (points: number, pearls: number): Summary => ({ points, pearls }) as Summary;

  it("garde le meilleur, jamais un moins bon", () => {
    expect(rankOf("jingle")).toBeUndefined();
    saveRank("jingle", 4);
    saveRank("jingle", 2);
    expect(rankOf("jingle")).toBe(4);
    expect(rankOf("lac")).toBeUndefined();
  });
  it("compte les records d'avant les chapeaux, avec ou sans souffle automatique", () => {
    saveBest("jingle", true, game(900, 2));
    saveBest("jingle", false, game(500, 3));
    expect(rankOf("jingle")).toBe(3);
  });
  it("un meilleur score au rang plus bas ne fait rien perdre", () => {
    saveRank("jingle", 5);
    saveBest("jingle", true, game(500, 5));
    saveBest("jingle", true, game(900, 3));
    expect(rankOf("jingle")).toBe(5);
  });
});
