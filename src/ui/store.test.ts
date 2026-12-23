import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings } from "./store";

describe("réglages", () => {
  it("part des réglages d'origine", () => expect(parseSettings({})).toEqual(DEFAULT_SETTINGS));
  it("borne et répare les valeurs abîmées", () => {
    const s = parseSettings({ latency: 9, volumes: { sax: -3, band: "fort" }, autoBreath: "oui" });
    expect(s.latency).toBe(0.35);
    expect(s.volumes).toEqual({ ...DEFAULT_SETTINGS.volumes, sax: 0 });
    expect(s.autoBreath).toBe(true);
  });
});
