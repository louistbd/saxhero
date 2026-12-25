import { describe, expect, it } from "vitest";
import { Fourier } from "./fourier";
import { dice } from "./sound.fixture";

describe("la transformée de Fourier", () => {
  it.each([8, 32, 64, 1024, 2048])("donne le même spectre que la définition, sur %i points", (size) => {
    const random = dice();
    const a = Float64Array.from({ length: size }, () => random() - 0.5), b = Float64Array.from({ length: size }, () => random() - 0.5);
    const f = new Fourier(size);
    f.re.set(a);
    f.im.set(b);
    f.run();
    for (const k of [0, 1, 2, size / 4, size / 2, size - 1]) {
      let re = 0, im = 0;
      for (let n = 0; n < size; n++) {
        const angle = (-2 * Math.PI * ((k * n) % size)) / size;
        re += a[n]! * Math.cos(angle) - b[n]! * Math.sin(angle);
        im += a[n]! * Math.sin(angle) + b[n]! * Math.cos(angle);
      }
      expect(f.re[k]).toBeCloseTo(re, 8);
      expect(f.im[k]).toBeCloseTo(im, 8);
    }
  });

  it("sert plusieurs fois de suite", () => {
    const f = new Fourier(64);
    for (let turn = 0; turn < 3; turn++) {
      for (let i = 0; i < 64; i++) { f.re[i] = Math.cos((2 * Math.PI * 5 * i) / 64); f.im[i] = 0; }
      f.run();
      expect(f.re[5]).toBeCloseTo(32, 8);
      expect(f.re[6]).toBeCloseTo(0, 8);
    }
  });
});
