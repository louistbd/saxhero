import { describe, expect, it } from "vitest";
import { INSTRUMENTS, type InstrumentId } from "../core/instruments";
import { drawing, nuance, VOICES } from "./timbre";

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
