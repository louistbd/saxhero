import { describe, expect, it } from "vitest";
import { fileTime, fingerprint, rateOf, rulerOf } from "./recording";

describe("la règle des temps", () => {
  const { at, beat } = rulerOf([1, 2, 4]);
  it("place les temps, ce qu'il y a entre eux et ce qui dépasse", () => {
    expect([0, 0.5, 1, 1.5, 2, 3, -1].map(at)).toEqual([1, 1.5, 2, 3, 4, 6, 0]);
  });
  it("se lit dans l'autre sens", () => {
    expect([1, 1.5, 2, 3, 4, 6, 0].map(beat)).toEqual([0, 0.5, 1, 1.5, 2, 3, -1]);
  });
});

describe("le fichier du joueur", () => {
  const recording = { id: "x", file: "x.mp3", beats: [0.8, 1.3], seconds: 60, gain: 1, cents: 50 };
  it("se joue un peu moins vite s'il est trop haut", () => {
    expect(rateOf(recording)).toBeCloseTo(2 ** (-50 / 1200));
  });
  it("sait quel instant du fichier sonne", () => {
    expect(fileTime(recording, 1, 0)).toBeCloseTo(0.8);
    expect(fileTime(recording, 0.5, 10)).toBeCloseTo(0.8 + 5 * 2 ** (-50 / 1200));
  });
});

describe("l'empreinte d'un fichier", () => {
  const bytes = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) % 251);
  it("est toujours la même pour le même fichier", () => {
    expect(fingerprint(bytes)).toBe(fingerprint(bytes.slice()));
    expect(fingerprint(bytes)).toMatch(/^[a-z0-9]{8,}$/);
  });
  it("change dès qu'un octet change, même le dernier, ou s'il en manque un", () => {
    const seen = new Set([fingerprint(bytes), fingerprint(bytes.subarray(1)), fingerprint(bytes.subarray(0, -1)), fingerprint(new Uint8Array(0))]);
    for (const i of [0, 1, 2500, 4999]) { const other = bytes.slice(); other[i]! ^= 1; seen.add(fingerprint(other)); }
    expect(seen.size).toBe(8);
  });
});
