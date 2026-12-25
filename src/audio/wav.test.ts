import { describe, expect, it } from "vitest";
import { wav } from "./wav";

const text = (v: DataView, at: number): string => String.fromCharCode(...Array.from({ length: 4 }, (_, i) => v.getUint8(at + i)));

describe("fichier son", () => {
  const left = Float32Array.from([0, 0.25, -0.5]);
  const right = Float32Array.from([0.1, 0, 0]);
  const bytes = wav([left, right], 44100, 1);
  const v = new DataView(bytes.buffer);
  it("a l'en-tête d'un WAV en 16 bits", () => {
    expect([text(v, 0), text(v, 8), text(v, 12), text(v, 36)]).toEqual(["RIFF", "WAVE", "fmt ", "data"]);
    expect(v.getUint32(4, true)).toBe(bytes.length - 8);
    expect([v.getUint16(20, true), v.getUint16(22, true), v.getUint32(24, true), v.getUint32(28, true), v.getUint16(32, true), v.getUint16(34, true)]).toEqual([1, 2, 44100, 176400, 4, 16]);
    expect(v.getUint32(40, true)).toBe(12);
  });
  it("mêle les deux côtés, au niveau demandé", () => {
    const samples = Array.from({ length: 6 }, (_, i) => v.getInt16(44 + i * 2, true) / 32767);
    // La plus forte valeur, -0,5, monte à 1.
    [0, 0.2, 0.5, 0, -1, 0].forEach((x, i) => expect(samples[i]).toBeCloseTo(x, 3));
  });
  it("ne fait pas de bruit avec du silence", () => {
    const silent = new DataView(wav([new Float32Array(4)], 8000, 1).buffer);
    expect(silent.getInt16(44, true)).toBe(0);
  });
});
