/** Pour les essais : la fréquence la plus forte d'un son, en hertz. */
import { Fourier, hann } from "../core/fourier";

export function loudest(a: Float32Array, rate: number): number {
  const size = 32768;
  const f = new Fourier(size);
  const window = hann(size);
  for (let i = 0; i < size; i++) f.re[i] = (a[i + 2000] ?? 0) * window[i]!;
  f.run();
  const power = (i: number): number => Math.log(f.re[i]! ** 2 + f.im[i]! ** 2 + 1e-12);
  let best = 1;
  for (let i = 2; i < size / 2 - 1; i++) if (power(i) > power(best)) best = i;
  // Le sommet d'une parabole : bien plus fin qu'une case.
  const [a0, b0, c0] = [power(best - 1), power(best), power(best + 1)];
  return ((best + (a0 - c0) / (2 * (a0 - 2 * b0 + c0))) * rate) / size;
}
