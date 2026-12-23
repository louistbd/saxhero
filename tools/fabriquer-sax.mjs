/**
 * Fabrique les saxophones du jeu (public/sons/<voix>-*.mp3 et src/audio/sax.ts), voir CREDITS.md :
 * - sax : un ténor joué doucement, sans vibrato (Versilian Community Sample Library, CC0) ;
 * - alto : un alto joué fort (Music Technology Group, université Pompeu Fabra, CC BY) ;
 * - soprano : un saxello joué doucement, avec le vrai vibrato du musicien (Versilian, CC0) ;
 * - canard : une voix de canard, calculée ici.
 *
 *   node tools/fabriquer-sax.mjs [dossier de travail]
 *
 * Il faut git et ffmpeg. Les sources vont dans le dossier de travail, jamais dans le projet.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bakeLoop, cents, crossing, decode, encode, hertz, LEAD, loudness, measurePitch, normalise, onset, peak, resample, rms, seconds, SR, trimAttack } from "./ondes.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/sons");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "saxhero-sax-"));
const BITRATE = "128k";
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const run = (cwd, command, ...args) => execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

/** Va chercher une source une seule fois. */
function source(name, get) {
  const dir = join(WORK, name);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    get(dir);
  }
  return dir;
}
function clone(dir, url, commit, folder) {
  run(dir, "git", "clone", "-q", "--filter=blob:none", "--no-checkout", url, ".");
  run(dir, "git", "sparse-checkout", "set", "--no-cone", `/${folder}/`);
  run(dir, "git", "checkout", "-q", commit);
}

/** Part du chemin vers le timbre des voisines, et couleur : bas-médium gardé, 2,5–6 kHz adoucis (dB). */
const EVEN = 0.75;
const evening = (f) => 2 * Math.max(0, Math.min(1, Math.log2(700 / f))) - 7 * Math.max(0, Math.min(1, Math.log2(f / 1500)));

/** Versilian : les noms de fichiers sont une octave sous le son réel (mesuré). `name` rend le nom du fichier. */
function versilian(instrument, playing, name) {
  const folder = `Aerophones/Reed Aerophones/${instrument}`;
  const root = source(`vcsl-${instrument}`, (d) => clone(d, "https://github.com/sgossner/VCSL.git", "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e", folder));
  return range(48, 84).flatMap((midi) => {
    const file = join(root, folder, playing, name(`${NAMES[midi % 12]}${Math.floor(midi / 12) - 2}`));
    return existsSync(file) ? [{ midi, a: decode(file) }] : [];
  });
}
/** L'alto de Barcelone : 33 notes, une par demi-ton depuis 49 ; une sur deux suffit. */
function barcelona() {
  const folder = "MTG Solo Saxophones/Samples";
  const root = source("mtg", (d) => clone(d, "https://github.com/sfzinstruments/mtg.solosax.git", "b494d256549b3d088fdec176ce82867f8a1f58b2", folder));
  return range(0, 16).map((i) => ({ midi: 49 + 2 * i, a: decode(join(root, folder, `alt_f_${String(2 * i + 1).padStart(2, "0")}.flac`)) }));
}
/** Un canard qui tient la note : « ou-a » nasal et éraillé, la bouche s'ouvre puis reste ouverte. */
function duck() {
  const bump = (f, centre, width) => Math.exp(-(((f - centre) / width) ** 2));
  return range(0, 11).map((i) => {
    const midi = 49 + 3 * i, a = new Float32Array(seconds(3.6));
    let phase = 0;
    for (let n = 0; n < a.length; n++) {
      const t = n / SR, f = hertz(midi) * (1 + 0.03 * Math.exp(-t / 0.03)) * (1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t));
      phase += f / SR;
      const mouth = 1150 - 550 * Math.exp(-t / 0.045);
      let v = 0;
      for (let k = 1; k * f < 4200; k++) v += Math.sin(2 * Math.PI * k * phase) * (0.06 + bump(k * f, mouth, 300) + 0.45 * bump(k * f, 2400, 420));
      // Éraillé : une vibration sur deux est plus faible, comme une anche de canard.
      a[n] = 0.2 * v * (1 - 0.22 * (0.5 + 0.5 * Math.sin(Math.PI * phase))) * Math.min(1, t / 0.012);
    }
    return { midi, a };
  });
}

/** `color` : couleur en dB selon la fréquence ; `alive` : garder le vibrato de volume du musicien. */
const VOICES = {
  sax: { takes: () => versilian("Tenor Saxophone", "Non-Vibrato", (n) => `BrettTenor_NV_Main_${n}_vl2_rr1.wav`).filter((t) => t.midi <= 82), color: evening },
  alto: { takes: barcelona, color: (f) => -4 * Math.max(0, Math.min(1, Math.log2(f / 2500))) },
  soprano: { takes: () => versilian("Saxello", "Vibrato", (n) => `BrettSaxello_SusVB_MainSpirit_${n}_vl2_rr1.wav`), color: (f) => -4 * Math.max(0, Math.min(1, Math.log2(f / 2000))), alive: true },
  canard: { takes: duck, color: () => 0, raw: true },
};

const median = (all) => all.sort((x, y) => x - y)[all.length >> 1];
/** Hauteur moyenne de la tenue, sur assez de points pour couvrir plusieurs tours de vibrato. */
function centre(a, from, to, points) {
  const all = Array.from({ length: points }, (_, i) => measurePitch(a, Math.floor(from + ((to - from) * i) / (points - 1))));
  const m = median([...all]), near = all.filter((f) => Math.abs(Math.log2(f / m)) < 0.05);
  return near.reduce((s, f) => s + f, 0) / near.length;
}
/** Dernier instant encore plein : la chute du souffle ne doit pas entrer dans la boucle. */
function lastFull(a, from, share) {
  const n = seconds(0.05), ref = rms(a, from, seconds(1));
  let i = a.length - n;
  while (i > from && rms(a, i, n) < ref * share) i -= n >> 1;
  return i + n;
}

/** Bandes d'un demi-tiers d'octave, de 100 Hz à 16 kHz. */
const BANDS = range(0, 44).map((i) => 100 * 2 ** (i / 6));
/** Enveloppe du timbre : niveau en dB des harmoniques, lissé sur les bandes. */
function envelope(a, midi, from, to) {
  const f0 = hertz(midi), W = 8192, partials = [];
  const spots = range(0, 5).map((k) => Math.floor(from + ((to - from - W) * k) / 5));
  for (let h = 1; h * f0 < 16500; h++) {
    let power = 0;
    for (const p of spots) {
      let re = 0, im = 0;
      const w = (2 * Math.PI * h * f0) / SR;
      for (let i = 0; i < W; i++) {
        const v = a[p + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W));
        re += v * Math.cos(w * i); im += v * Math.sin(w * i);
      }
      power += re * re + im * im;
    }
    partials.push([Math.log2(h * f0), power]);
  }
  return BANDS.map((f) => {
    const x = Math.log2(Math.max(f, f0));
    let s = 0, n = 1e-9;
    for (const [l, p] of partials) { const w = Math.exp(-(((l - x) / 0.35) ** 2)); s += w * p; n += w; }
    return 10 * Math.log10(s / n + 1e-9);
  });
}
const spread = (u, v) => Math.sqrt(u.reduce((s, x, i) => s + (i < 34 ? (x - v[i]) ** 2 : 0), 0) / 34);

/** Applique une correction de timbre donnée en dB par bande (filtre à phase nulle, 2048 points). */
function shape(a, gains) {
  const N = 2048, taps = new Float32Array(N + 1);
  const g = new Float64Array(N / 2 + 1);
  for (let k = 0; k <= N / 2; k++) {
    const x = Math.max(0, Math.min(BANDS.length - 1.001, 6 * Math.log2(Math.max(1, (k * SR) / N) / 100))), i = Math.floor(x);
    g[k] = 10 ** ((gains[i] + (gains[i + 1] - gains[i]) * (x - i)) / 20);
  }
  for (let t = -N / 2; t <= N / 2; t++) {
    let s = g[0] + g[N / 2] * Math.cos(Math.PI * t);
    for (let k = 1; k < N / 2; k++) s += 2 * g[k] * Math.cos((2 * Math.PI * k * t) / N);
    taps[t + N / 2] = (s / N) * (0.5 + 0.5 * Math.cos((2 * Math.PI * t) / N));
  }
  const H = 400; // au-delà, le filtre est nul à moins de −80 dB
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    let s = 0;
    for (let t = -H; t <= H; t++) s += (a[i - t] ?? 0) * taps[t + N / 2];
    out[i] = s;
  }
  return out;
}

/** Rattrape la pente lente du niveau et la moitié de ses écarts, en laissant le reste vivre. */
function steady(a, from, to, ref, part, width = 0.4) {
  const n = seconds(width), step = seconds(width / 8), gains = [];
  for (let i = from; i < a.length + step; i += step) gains.push((ref / Math.max(rms(a, Math.min(i, to - (n >> 1)) - (n >> 1), n), ref / 4)) ** part);
  for (let i = from; i < a.length; i++) {
    const p = (i - from) / step, k = Math.floor(p);
    a[i] *= 1 + (gains[k] + (gains[k + 1] - gains[k]) * (p - k) - 1) * Math.min(1, (i - from) / seconds(width * 0.45));
  }
}

function make(name, { takes, color, alive = false, raw = false }) {
  const kept = takes().map(({ midi, a }) => {
    const from = crossing(a, peak(a), 0.2) + seconds(0.25);
    let end = lastFull(a, from, 0.5);
    const f = centre(a, from, Math.min(end - 4500, from + seconds(2.5)), 9);
    const off = cents(f, midi);
    a = resample(a.subarray(0, end), hertz(midi) / f);
    end = a.length;
    normalise(a, from, Math.min(end, from + seconds(2)));
    return { midi, a, off, from, env: envelope(a, midi, from, Math.min(end, from + seconds(2))) };
  });
  for (const f of readdirSync(OUT)) if (f.startsWith(`${name}-`)) rmSync(join(OUT, f));
  const lines = [], sounds = [];
  let before = 0, after = 0, last;
  for (const t of kept) {
    // Timbre visé : celui des notes voisines, à moins de cinq demi-tons ; correction partielle et bornée.
    const near = kept.map((o) => [o.env, Math.exp(-(((o.midi - t.midi) / 4) ** 2))]);
    const total = near.reduce((s, [, w]) => s + w, 0);
    const gains = BANDS.map((f, i) => {
      if (raw) return 0;
      const goal = near.reduce((s, [e, w]) => s + e[i] * w, 0) / total;
      return Math.max(-12, Math.min(7, EVEN * (goal - t.env[i]))) + color(f);
    });
    let a = shape(t.a, gains);
    const corrected = t.env.map((v, i) => v + gains[i]);
    if (last) { before += spread(last.env, t.env); after += spread(last.corrected, corrected); }
    last = { env: t.env, corrected };

    const ref = rms(a, t.from, seconds(0.8));
    const cut = trimAttack(a, ref);
    a = cut.sound;
    // Certaines prises n'arrivent à leur niveau qu'après un quart de seconde : trop tard pour un jeu de rythme.
    if (!alive) steady(a, seconds(0.05), a.length, ref, 0.7, 0.06);
    steady(a, seconds(0.22), a.length, ref, 0.8, alive ? 0.8 : 0.4);
    const usable = Math.min(a.length - seconds(0.04), seconds(5));
    const long = usable > seconds(2.2);
    // Plusieurs débuts essayés : on garde le raccord où les deux bouts se ressemblent le plus (même point du vibrato compris).
    const { loop, start } = (long ? [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4] : [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65]).map((s) => ({
      start: seconds(s), loop: bakeLoop(a, seconds(s), usable - seconds(long ? 0.5 : 0.3), usable - seconds(0.13)),
    })).reduce((x, y) => (y.loop.match > x.loop.match ? y : x));
    normalise(loop.sound, seconds(0.25), Math.min(loop.end, seconds(2.5)));
    encode(loop.sound, join(OUT, `${name}-${t.midi}.mp3`), BITRATE);
    sounds.push({ midi: t.midi, onset: Number(onset(loop.sound).toFixed(4)), loopStart: start / SR, loopEnd: Number((loop.end / SR).toFixed(6)) });
    const rise = crossing(loop.sound, rms(loop.sound, seconds(0.3), seconds(0.6)), 0.75) / SR - LEAD;
    lines.push(`${t.midi}  ${t.off.toFixed(0)} cents corrigés  attaque ${(cut.before * 1000).toFixed(0)}→${(rise * 1000).toFixed(0)} ms  boucle ${(start / SR).toFixed(2)}–${(loop.end / SR).toFixed(2)} s (${loop.match.toFixed(3)})  crête ${peak(loop.sound).toFixed(2)}  niveau ${loudness(loop.sound, seconds(0.25), loop.end).toFixed(1)}`);
  }
  const size = readdirSync(OUT).filter((f) => f.startsWith(`${name}-`)).reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
  console.log([`== ${name}`, ...lines, `${kept.length} notes, ${(size / 1e6).toFixed(2)} Mo, saut de timbre entre voisines ${(before / (kept.length - 1)).toFixed(1)} → ${(after / (kept.length - 1)).toFixed(1)} dB`].join("\n"));
  return sounds;
}

writeFileSync(join(ROOT, "src/audio/sax.ts"), `/** Fabriqué par tools/fabriquer-sax.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */
import type { SaxSound } from "./sounds";

${Object.entries(VOICES).map(([name, voice]) => `export const ${name.toUpperCase()}_SOUNDS: readonly SaxSound[] = [
${make(name, voice).map((s) => `  { ${Object.entries(s).map(([k, v]) => `${k}: ${v}`).join(", ")} },`).join("\n")}
];
`).join("")}`);
