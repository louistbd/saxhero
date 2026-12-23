/** Outils communs aux scripts qui fabriquent les sons : lecture, mesure de hauteur, attaque, boucle, encodage. */
import { execFileSync } from "node:child_process";

export const SR = 44100;
/** Silence gardé avant l'attaque : l'encodeur mp3 y met son pré-écho. */
export const LEAD = 0.02;
/** Copie de la suite de la boucle après son point de fin : tolère le décalage de décodage. */
const TAIL = 0.12;
const LOUDNESS = -20;

export const seconds = (s) => Math.round(s * SR);
export const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const cents = (f, midi) => 1200 * Math.log2(f / hertz(midi));

export function decode(file) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1e9 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

export function encode(a, file, bitrate = "64k") {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-",
    "-c:a", "libmp3lame", "-b:a", bitrate, "-map_metadata", "-1", "-fflags", "+bitexact", file],
    { input: Buffer.from(a.buffer, a.byteOffset, a.byteLength) });
}

/** Fréquence mesurée sans connaître la note (YIN, de 27 à 2200 Hz). */
export function measurePitch(a, at) {
  const W = 3000, max = Math.floor(SR / 27);
  const d = new Float64Array(max + 2);
  let sum = 0, found = 0;
  for (let lag = 1; lag <= max; lag++) {
    let s = 0;
    for (let i = 0; i < W; i++) s += (a[at + i] - a[at + i + lag]) ** 2;
    sum += s;
    d[lag] = (s * lag) / (sum || 1);
  }
  let best = 0;
  for (let lag = 20; lag < max && !found; lag++) {
    if (d[lag] < 0.12 && d[lag] <= d[lag + 1]) found = lag;
    if (!best || d[lag] < d[best]) best = lag;
  }
  const l = found || best;
  const [x, y, z] = [d[l - 1], d[l], d[l + 1]];
  return SR / (l + (x - z) / (2 * (x - 2 * y + z) || 1));
}

export function medianPitch(a, from, to) {
  const all = [];
  for (let i = 0; i < 7; i++) all.push(measurePitch(a, Math.floor(from + ((to - from) * i) / 6)));
  return all.sort((x, y) => x - y)[3];
}

/** Change la vitesse de lecture (sinus cardinal fenêtré). */
export function resample(a, ratio) {
  const out = new Float32Array(Math.floor(a.length / ratio) - 1);
  const H = 24, cut = Math.min(1, 1 / ratio);
  for (let i = 0; i < out.length; i++) {
    const p = i * ratio, c = Math.floor(p);
    let s = 0;
    for (let k = c - H + 1; k <= c + H; k++) {
      if (k < 0 || k >= a.length) continue;
      const x = p - k, w = 0.5 + 0.5 * Math.cos((Math.PI * x) / (H + 1));
      s += a[k] * w * (x === 0 ? cut : Math.sin(Math.PI * x * cut) / (Math.PI * x));
    }
    out[i] = s;
  }
  return out;
}

/** Niveau perçu (pondération K de la norme BS.1770), en dB. */
export function loudness(a, from, to) {
  const biquad = (x, [b0, b1, b2, a1, a2]) => {
    const y = new Float64Array(x.length);
    for (let i = 0; i < x.length; i++)
      y[i] = b0 * x[i] + b1 * (x[i - 1] ?? 0) + b2 * (x[i - 2] ?? 0) - a1 * (y[i - 1] ?? 0) - a2 * (y[i - 2] ?? 0);
    return y;
  };
  let y = biquad(a.subarray(from, to), [1.53512486, -2.69169619, 1.19839281, -1.69065929, 0.73248077]);
  y = biquad(y, [1, -2, 1, -1.99004745, 0.99007225]);
  let s = 0;
  for (const v of y) s += v * v;
  return 10 * Math.log10(s / y.length + 1e-12) - 0.691;
}

export const rms = (a, from, n) => {
  let s = 0;
  for (let i = from; i < from + n; i++) s += (a[i] ?? 0) ** 2;
  return Math.sqrt(s / n);
};
export const peak = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** Premier instant où 5 ms de son dépassent `share` du niveau `ref`. */
export function crossing(a, ref, share) {
  const n = seconds(0.005);
  for (let i = 0; i + n < a.length; i += 44) if (rms(a, i, n) > ref * share) return i;
  return 0;
}

/** Repère d'attaque, calculé de la même façon par le jeu après décodage (`findOnset`). */
export function onset(a) {
  const limit = peak(a) * 0.1;
  return a.findIndex((v) => Math.abs(v) > limit) / SR;
}

/** Coupe le début trop lent : 75 % du niveau en moins de 40 ms. Renvoie le son précédé de LEAD. */
export function trimAttack(a, ref) {
  const full = crossing(a, ref, 0.75);
  const start = Math.max(crossing(a, ref, 0.03), full - seconds(0.035));
  const lead = seconds(LEAD), fade = seconds(0.006);
  const out = new Float32Array(lead + a.length - start);
  out.set(a.subarray(start), lead);
  for (let i = 0; i < fade; i++) out[lead + i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
  return { sound: out, before: (full - crossing(a, ref, 0.03)) / SR };
}

/** Tient le niveau constant après l'attaque, pour que la boucle ne pompe pas. */
export function flatten(a, from, ref) {
  const n = seconds(0.25), step = seconds(0.05);
  const gains = [];
  for (let i = from; i < a.length; i += step) gains.push(ref / Math.max(rms(a, Math.min(i, a.length - n - 1) - (n >> 1), n), ref / 4));
  for (let i = from; i < a.length; i++) {
    const p = (i - from) / step, k = Math.floor(p);
    const g = gains[k] + ((gains[k + 1] ?? gains[k]) - gains[k]) * (p - k);
    const enter = Math.min(1, (i - from) / seconds(0.3));
    a[i] *= 1 + (g - 1) * enter;
  }
}

/** Cherche le raccord où les deux bouts se ressemblent le plus, puis cuit le fondu dans le son. */
export function bakeLoop(a, start, endMin, endMax) {
  const X = seconds(0.2);
  const score = (e, step) => {
    let xy = 0, xx = 0, yy = 0;
    for (let i = -X; i < seconds(0.03); i += step) {
      const u = a[start + i], v = a[e + i];
      xy += u * v; xx += u * u; yy += v * v;
    }
    return xy / Math.sqrt(xx * yy);
  };
  let end = endMin, best = -1;
  for (let e = endMin; e < endMax; e += 2) {
    const s = score(e, 7);
    if (s > best) [best, end] = [s, e];
  }
  const centre = end;
  best = -1;
  for (let e = centre - 3; e <= centre + 3; e++) {
    const s = score(e, 1);
    if (s > best) [best, end] = [s, e];
  }
  const tail = seconds(TAIL);
  const out = a.slice(0, end + tail);
  for (let i = 0; i < X; i++) {
    // Gain corrigé selon la ressemblance : le niveau ne creuse pas au milieu du fondu.
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / X);
    const fix = 1 / Math.sqrt(g * g + (1 - g) ** 2 + 2 * best * g * (1 - g));
    out[end - X + i] = (a[end - X + i] * (1 - g) + a[start - X + i] * g) * fix;
  }
  for (let i = 0; i < tail; i++) out[end + i] = a[start + i];
  return { sound: out, end, match: best };
}

/** Lit une note et la met exactement à la hauteur voulue. */
export function tuned(file, midi) {
  let a = decode(file);
  const f = medianPitch(a, seconds(0.4), seconds(1.6));
  const off = cents(f, midi);
  if (Math.abs(off) > 1) a = resample(a, hertz(midi) / f);
  return { a, off };
}

export function normalise(a, from, to) {
  const g = 10 ** ((LOUDNESS - loudness(a, from, to)) / 20);
  for (let i = 0; i < a.length; i++) a[i] *= g;
}
