/**
 * Transformée de Fourier : de quelles fréquences un son est fait.
 * Méthode de Stockham, quatre par quatre : les tableaux se lisent dans l'ordre, sans rien trier. Une chanson entière en demande des dizaines de milliers.
 */
export class Fourier {
  readonly size: number;
  /** Partie réelle et partie imaginaire : le signal avant `run`, son spectre après. À relire après chaque `run`, ce ne sont pas toujours les mêmes tableaux. */
  re: Float64Array;
  im: Float64Array;
  #spareRe: Float64Array;
  #spareIm: Float64Array;
  readonly #cos: Float64Array;
  readonly #sin: Float64Array;

  /** `size` : une puissance de deux. */
  constructor(size: number) {
    this.size = size;
    this.re = new Float64Array(size);
    this.im = new Float64Array(size);
    this.#spareRe = new Float64Array(size);
    this.#spareIm = new Float64Array(size);
    this.#cos = Float64Array.from({ length: size }, (_, i) => Math.cos((2 * Math.PI * i) / size));
    this.#sin = Float64Array.from({ length: size }, (_, i) => -Math.sin((2 * Math.PI * i) / size));
  }

  run(): void {
    const cos = this.#cos, sin = this.#sin;
    let xr = this.re, xi = this.im, yr = this.#spareRe, yi = this.#spareIm;
    const swap = (): void => { [xr, yr] = [yr, xr]; [xi, yi] = [yi, xi]; };
    let left = this.size, stride = 1;
    for (; left >= 4; left /= 4, stride *= 4) {
      const quarter = this.size / 4, half = 2 * quarter, last = 3 * quarter;
      for (let p = 0, to = 0; p < quarter; p += stride, to += 4 * stride) {
        const c1 = cos[p]!, s1 = sin[p]!, c2 = cos[2 * p]!, s2 = sin[2 * p]!, c3 = cos[3 * p]!, s3 = sin[3 * p]!;
        for (let q = 0; q < stride; q++) {
          const i = p + q, o = to + q;
          const ar = xr[i]!, ai = xi[i]!, br = xr[i + quarter]!, bi = xi[i + quarter]!, cr = xr[i + half]!, ci = xi[i + half]!, dr = xr[i + last]!, di = xi[i + last]!;
          const sr = ar + cr, si = ai + ci, tr = br + dr, ti = bi + di;
          const ur = ar - cr, ui = ai - ci, vr = bi - di, vi = dr - br;
          yr[o] = sr + tr;
          yi[o] = si + ti;
          const er = ur + vr, ei = ui + vi, fr = sr - tr, fi = si - ti, gr = ur - vr, gi = ui - vi;
          yr[o + stride] = er * c1 - ei * s1;
          yi[o + stride] = er * s1 + ei * c1;
          yr[o + 2 * stride] = fr * c2 - fi * s2;
          yi[o + 2 * stride] = fr * s2 + fi * c2;
          yr[o + 3 * stride] = gr * c3 - gi * s3;
          yi[o + 3 * stride] = gr * s3 + gi * c3;
        }
      }
      swap();
    }
    if (left === 2) {
      for (let q = 0; q < stride; q++) {
        const ar = xr[q]!, ai = xi[q]!, br = xr[q + stride]!, bi = xi[q + stride]!;
        yr[q] = ar + br;
        yi[q] = ai + bi;
        yr[q + stride] = ar - br;
        yi[q + stride] = ai - bi;
      }
      swap();
    }
    this.re = xr;
    this.im = xi;
    this.#spareRe = yr;
    this.#spareIm = yi;
  }
}

/** Fenêtre en cloche : sans elle, les bords de chaque extrait feraient du bruit partout dans le spectre. */
export const hann = (size: number): Float64Array => Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size));
