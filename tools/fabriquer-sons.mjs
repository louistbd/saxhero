/**
 * Fabrique public/sons et src/audio/sounds.ts à partir de deux paquets npm (CC BY 3.0, voir CREDITS.md).
 *
 *   node tools/fabriquer-sons.mjs [dossier de travail]
 *
 * Il faut npm et ffmpeg. Les paquets vont dans un dossier temporaire, jamais dans le projet.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/sons");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "saxhero-sons-"));
const PACKAGES = { sax: "tonejs-instrument-saxophone-mp3@1.1.2", piano: "tonejs-instrument-piano-mp3@1.1.2" };
const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];
const BITRATE = "64k";
/** Silence gardé avant l'attaque : l'encodeur mp3 y met son pré-écho. */
const LEAD = 0.02;
/** Copie de la suite de la boucle après son point de fin : tolère le décalage de décodage. */
const TAIL = 0.12;
const LOUDNESS = -20;

const seconds = (s) => Math.round(s * SR);
const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const cents = (f, midi) => 1200 * Math.log2(f / hertz(midi));

function decode(file) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1e9 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

function encode(a, file) {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "1", "-i", "-",
    "-c:a", "libmp3lame", "-b:a", BITRATE, "-map_metadata", "-1", "-fflags", "+bitexact", file],
    { input: Buffer.from(a.buffer, a.byteOffset, a.byteLength) });
}

/** Fréquence mesurée sans connaître la note (YIN, de 27 à 2200 Hz). */
function measurePitch(a, at) {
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

function medianPitch(a, from, to) {
  const all = [];
  for (let i = 0; i < 7; i++) all.push(measurePitch(a, Math.floor(from + ((to - from) * i) / 6)));
  return all.sort((x, y) => x - y)[3];
}

/** Change la vitesse de lecture (sinus cardinal fenêtré). */
function resample(a, ratio) {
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
function loudness(a, from, to) {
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

const rms = (a, from, n) => {
  let s = 0;
  for (let i = from; i < from + n; i++) s += (a[i] ?? 0) ** 2;
  return Math.sqrt(s / n);
};
const peak = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** Premier instant où 5 ms de son dépassent `share` du niveau `ref`. */
function crossing(a, ref, share) {
  const n = seconds(0.005);
  for (let i = 0; i + n < a.length; i += 44) if (rms(a, i, n) > ref * share) return i;
  return 0;
}

/** Repère d'attaque, calculé de la même façon par le jeu après décodage (`findOnset`). */
function onset(a) {
  const limit = peak(a) * 0.1;
  return a.findIndex((v) => Math.abs(v) > limit) / SR;
}

/** Coupe le début trop lent : 75 % du niveau en moins de 40 ms. Renvoie le son précédé de LEAD. */
function trimAttack(a, ref) {
  const full = crossing(a, ref, 0.75);
  const start = Math.max(crossing(a, ref, 0.03), full - seconds(0.035));
  const lead = seconds(LEAD), fade = seconds(0.006);
  const out = new Float32Array(lead + a.length - start);
  out.set(a.subarray(start), lead);
  for (let i = 0; i < fade; i++) out[lead + i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
  return { sound: out, before: (full - crossing(a, ref, 0.03)) / SR };
}

/** Tient le niveau constant après l'attaque, pour que la boucle ne pompe pas. */
function flatten(a, from, ref) {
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
function bakeLoop(a, start, endMin, endMax) {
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

function fetchPackage(kind) {
  const dir = join(WORK, kind);
  if (!existsSync(join(dir, "package"))) {
    mkdirSync(dir, { recursive: true });
    const tgz = execFileSync("npm", ["pack", PACKAGES[kind], "--silent"], { cwd: dir, encoding: "utf8" }).trim().split("\n").at(-1);
    execFileSync("tar", ["xzf", tgz], { cwd: dir });
  }
  return (midi) => join(dir, "package", `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}.mp3`);
}

/** Lit une note et la met exactement à la hauteur voulue. */
function tuned(file, midi) {
  let a = decode(file);
  const f = medianPitch(a, seconds(0.4), seconds(1.6));
  const off = cents(f, midi);
  if (Math.abs(off) > 1) a = resample(a, hertz(midi) / f);
  return { a, off };
}

function normalise(a, from, to) {
  const g = 10 ** ((LOUDNESS - loudness(a, from, to)) / 20);
  for (let i = 0; i < a.length; i++) a[i] *= g;
}

const r4 = (x) => Number(x.toFixed(4));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const sax = [];
const saxFile = fetchPackage("sax");
console.log("note  source  écart(cents)  attaque avant→après(ms)  boucle(s)  ressemblance  crête");
for (let midi = 49; midi <= 81; midi++) {
  const from = existsSync(saxFile(midi)) ? midi : midi + 1;
  const { a, off } = tuned(saxFile(from), midi);
  const ref = rms(a, seconds(0.6), seconds(1.5));
  const { sound, before } = trimAttack(a, ref);
  flatten(sound, seconds(0.35), ref);
  const start = seconds(0.95);
  const loop = bakeLoop(sound, start, seconds(3), seconds(3.35));
  normalise(loop.sound, seconds(0.5), loop.end);
  encode(loop.sound, join(OUT, `sax-${midi}.mp3`));
  sax.push({ midi, onset: r4(onset(loop.sound)), loopStart: r4(start / SR), loopEnd: Number((loop.end / SR).toFixed(6)) });
  const after = crossing(loop.sound, rms(loop.sound, seconds(0.6), seconds(1.5)), 0.75) / SR - LEAD;
  console.log(`${midi}  ${from}  ${off.toFixed(1)}  ${(before * 1000).toFixed(0)}→${(after * 1000).toFixed(0)}  ${((loop.end - start) / SR).toFixed(2)}  ${loop.match.toFixed(3)}  ${peak(loop.sound).toFixed(2)}`);
}

const piano = [];
const pianoFile = fetchPackage("piano");
for (let midi = 29; midi <= 85; midi += 4) {
  const { a, off } = tuned(pianoFile(midi), midi);
  const { sound } = trimAttack(a, rms(a, crossing(a, peak(a), 0.2), seconds(0.15)));
  const length = seconds(midi < 60 ? 3 : 2.2), fade = seconds(0.6);
  const out = sound.slice(0, length);
  for (let i = 0; i < fade; i++) out[length - 1 - i] *= (i / fade) ** 1.5;
  normalise(out, seconds(LEAD), seconds(0.4));
  encode(out, join(OUT, `piano-${midi}.mp3`));
  piano.push({ midi, onset: r4(onset(out)) });
  console.log(`piano ${midi}  ${off.toFixed(1)}  crête ${peak(out).toFixed(2)}`);
}

const line = (o) => `  { ${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(", ")} },`;
writeFileSync(join(ROOT, "src/audio/sounds.ts"), `/** Fabriqué par tools/fabriquer-sons.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */

export interface Sound {
  readonly midi: number;
  /** Premier échantillon au-dessus de 10 % de la crête, avant encodage. */
  readonly onset: number;
}
export interface SaxSound extends Sound {
  readonly loopStart: number;
  readonly loopEnd: number;
}

export const SAX_SOUNDS: readonly SaxSound[] = [
${sax.map(line).join("\n")}
];

export const PIANO_SOUNDS: readonly Sound[] = [
${piano.map(line).join("\n")}
];
`);
const total = readdirSync(OUT).reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
console.log(`${readdirSync(OUT).length} fichiers, ${(total / 1e6).toFixed(2)} Mo`);
