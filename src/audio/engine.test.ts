import { describe, expect, it } from "vitest";
import { drawing, nuance, SAX_VOICES } from "./timbre";

describe("voix de sax", () => {
  it("ont chacune un nom, et des sons à un ton et demi au plus de toute note du jeu", () => {
    expect(new Set(SAX_VOICES.map((v) => v.id)).size).toBe(SAX_VOICES.length);
    for (const v of SAX_VOICES) {
      expect(v.name && v.what).toBeTruthy();
      for (let midi = 56; midi <= 81; midi++) expect(v.sounds.some((s) => Math.abs(s.midi - midi) <= 3), `${v.id} ${midi}`).toBe(true);
    }
  });
  it("jouent l'aigu moins fort", () => expect(nuance(80, 1)).toBeLessThan(nuance(65, 1)));
  it("dessinent la note sur sa durée : vibrato sur les longues seulement, et jamais après la fin", () => {
    const voice = SAX_VOICES[0]!;
    expect(drawing(voice, 0.3)).toMatchObject({ vibrato: Infinity, fall: undefined });
    const long = drawing(voice, 2);
    expect(long.vibrato + long.enter).toBeLessThan(2);
    expect(long.fall!).toBeGreaterThan(long.rise);
  });
});
