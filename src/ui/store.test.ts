import { describe, expect, it } from "vitest";
import { DEFAULT_BINDINGS, rebind } from "../input/bindings";
import { DEFAULT_SETTINGS, KEYS_VERSION, parseSettings } from "./store";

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
