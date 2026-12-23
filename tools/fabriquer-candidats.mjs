/**
 * Fabrique les saxophones candidats de la page d'écoute (tools/ecoute/sons), à partir de quatre sources libres
 * (voir CREDITS.md). Le jeu ne les utilise pas tant qu'aucun n'est choisi.
 *
 *   node tools/fabriquer-candidats.mjs [dossier de travail] [lettres, par exemple BC]
 *
 * Il faut npm, git, apt-get, dpkg-deb et ffmpeg. Les sources vont dans le dossier de travail, jamais dans le projet.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bakeLoop, cents, crossing, decode, encode, hertz, LEAD, loudness, measurePitch, normalise, onset, peak, resample, rms, seconds, SR, trimAttack } from "./ondes.mjs";

const HERE = fileURLToPath(import.meta.url);
const OUT = fileURLToPath(new URL("ecoute/sons", import.meta.url));
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "saxhero-candidats-"));
const LETTERS = process.argv[3] ?? "BCDE";
const BITRATE = "128k";
const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];
const range = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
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

/** Lit un échantillon « Sax-Tenor » d'une banque SoundFont 2 (16 bits mono) : notes de l'instrument → son. */
function soundFont(file, prefix) {
  const b = readFileSync(file), chunks = {};
  const walk = (o, end) => {
    while (o < end - 8) {
      const id = b.toString("latin1", o, o + 4), n = b.readUInt32LE(o + 4);
      if (id === "LIST") walk(o + 12, o + 8 + n);
      else chunks[id] = [o + 8, n];
      o += 8 + n + (n & 1);
    }
  };
  walk(12, b.length);
  const found = new Map();
  for (let o = chunks.shdr[0]; o < chunks.shdr[0] + chunks.shdr[1]; o += 46) {
    if (!b.toString("latin1", o, o + 20).startsWith(prefix)) continue;
    const start = b.readUInt32LE(o + 20), end = b.readUInt32LE(o + 24), rate = b.readUInt32LE(o + 36);
    const a = new Float32Array(end - start);
    for (let i = 0; i < a.length; i++) a[i] = b.readInt16LE(chunks.smpl[0] + 2 * (start + i)) / 32768;
    found.set(b[o + 40], resample(a, rate / SR));
  }
  return found;
}

/** Chaque candidat : ses prises (hauteur réelle → son) et le traitement choisi. */
const CANDIDATES = {
  // La source actuelle, reprise du fichier d'origine non compressé.
  B: {
    even: 0.6, tilt: [1.5, -4],
    takes() {
      const dir = source("weresax", (d) => {
        run(d, "npm", "pack", "tonejs-instrument-saxophone-wav@1.1.0", "--silent");
        run(d, "tar", "xzf", readdirSync(d).find((f) => f.endsWith(".tgz")));
      });
      return range(49, 81).flatMap((midi) => {
        const file = join(dir, "package", `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}.wav`);
        return existsSync(file) ? [{ midi, a: decode(file) }] : [];
      });
    },
  },
  // Un vrai alto, note par note, deux nuances : on garde celle qui s'accorde le mieux à ses voisines.
  C: {
    even: 0.7, tilt: [0.5, -1],
    takes() {
      const dir = join(source("mtg", (d) =>
        clone(d, "https://github.com/sfzinstruments/MTG.SoloSax.git", "b494d256549b3d088fdec176ce82867f8a1f58b2", "MTG Solo Saxophones/Samples")), "MTG Solo Saxophones/Samples");
      return range(49, 81).flatMap((midi) => ["p", "f"].map((n) => ({ midi, a: decode(join(dir, `alt_${n}_${String(midi - 48).padStart(2, "0")}.flac`)) })));
    },
  },
  // Un ténor dont le vibrato est joué par le musicien. Les noms de fichiers sont une octave sous le son réel (mesuré).
  D: {
    even: 0.4, tilt: [0, 0],
    takes() {
      const dir = join(source("vcsl", (d) =>
        clone(d, "https://github.com/sgossner/VCSL.git", "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e", "Aerophones/Reed Aerophones/Tenor Saxophone")), "Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato");
      const files = readdirSync(dir);
      return range(48, 84).flatMap((midi) => {
        const file = files.find((f) => f.includes(`_${NAMES[midi % 12].replace("s", "#")}${Math.floor(midi / 12) - 2}_`));
        return file ? [{ midi, a: decode(join(dir, file)), alive: true }] : [];
      });
    },
  },
  // Un autre ténor, feutré, tiré d'une banque générale libre.
  E: {
    even: 0.5, tilt: [1, -2],
    takes() {
      const dir = source("fluid", (d) => {
        run(d, "apt-get", "download", "musescore-general-soundfont-lossless");
        run(d, "dpkg-deb", "-x", readdirSync(d).find((f) => f.endsWith(".deb")), ".");
      });
      const found = soundFont(join(dir, "usr/share/sounds/sf2/MuseScore_General_Full.sf2"), "Sax-Tenor");
      return [...found].map(([midi, a]) => ({ midi, a })).filter((t) => t.midi >= 47).sort((x, y) => x.midi - y.midi);
    },
  },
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
function steady(a, from, to, ref, part) {
  const n = seconds(0.4), step = seconds(0.05), gains = [];
  for (let i = from; i < a.length + step; i += step) gains.push((ref / Math.max(rms(a, Math.min(i, to - (n >> 1)) - (n >> 1), n), ref / 4)) ** part);
  for (let i = from; i < a.length; i++) {
    const p = (i - from) / step, k = Math.floor(p);
    a[i] *= 1 + (gains[k] + (gains[k + 1] - gains[k]) * (p - k) - 1) * Math.min(1, (i - from) / seconds(0.18));
  }
}

function make(letter) {
  const { even, tilt, takes } = CANDIDATES[letter];
  const all = takes().map(({ midi, a, alive }) => {
    const from = crossing(a, peak(a), 0.2) + seconds(0.25);
    let end = lastFull(a, from, alive ? 0.35 : 0.6);
    const f = centre(a, from, Math.min(end - 4500, from + seconds(2.5)), alive ? 25 : 9);
    const off = cents(f, midi);
    a = resample(a.subarray(0, end), hertz(midi) / f);
    end = a.length;
    normalise(a, from, Math.min(end, from + seconds(2)));
    return { midi, a, alive, off, from, env: envelope(a, midi, from, Math.min(end, from + seconds(2))) };
  });
  // Une seule prise par note : la suite dont le timbre saute le moins d'une note à l'autre.
  const midis = [...new Set(all.map((t) => t.midi))];
  let paths = [{ cost: 0, list: [] }];
  for (const m of midis)
    paths = all.filter((t) => t.midi === m).map((t) => paths
      .map((p) => ({ cost: p.cost + (p.list.length ? spread(p.list.at(-1).env, t.env) : 0), list: [...p.list, t] }))
      .reduce((x, y) => (y.cost < x.cost ? y : x)));
  const kept = paths.reduce((x, y) => (y.cost < x.cost ? y : x)).list;

  const dir = join(OUT, letter.toLowerCase());
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const lines = [], sounds = [];
  let before = 0, after = 0, last;
  for (const t of kept) {
    // Timbre visé : celui des notes voisines, à moins de cinq demi-tons ; correction partielle et bornée.
    const near = kept.map((o) => [o.env, Math.exp(-(((o.midi - t.midi) / 4) ** 2))]);
    const total = near.reduce((s, [, w]) => s + w, 0);
    const gains = BANDS.map((f, i) => {
      const goal = near.reduce((s, [e, w]) => s + e[i] * w, 0) / total;
      const warm = tilt[0] * Math.max(0, Math.min(1, Math.log2(700 / f))) + tilt[1] * Math.max(0, Math.min(1, Math.log2(f / 2000)));
      return Math.max(-9, Math.min(7, even * (goal - t.env[i]))) + warm;
    });
    let a = shape(t.a, gains);
    const corrected = t.env.map((v, i) => v + gains[i]);
    if (last) { before += spread(last.env, t.env); after += spread(last.corrected, corrected); }
    last = { env: t.env, corrected };

    const ref = rms(a, t.from, seconds(0.8));
    const cut = trimAttack(a, ref);
    a = cut.sound;
    steady(a, seconds(0.22), a.length, ref, t.alive ? 0.7 : 0.6);
    const usable = Math.min(a.length - seconds(0.04), seconds(4.6));
    const long = usable > seconds(2.2);
    // Plusieurs débuts essayés : on garde le raccord où les deux bouts se ressemblent le plus (même point du vibrato compris).
    const { loop, start } = (long ? [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4] : [0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65]).map((s) => ({
      start: seconds(s), loop: bakeLoop(a, seconds(s), usable - seconds(long ? 0.5 : 0.3), usable - seconds(0.13)),
    })).reduce((x, y) => (y.loop.match > x.loop.match ? y : x));
    normalise(loop.sound, seconds(0.25), Math.min(loop.end, seconds(2.5)));
    encode(loop.sound, join(dir, `${t.midi}.mp3`), BITRATE);
    sounds.push({ midi: t.midi, onset: Number(onset(loop.sound).toFixed(4)), loopStart: start / SR, loopEnd: Number((loop.end / SR).toFixed(6)), ...(t.alive ? { alive: true } : {}) });
    const rise = crossing(loop.sound, rms(loop.sound, seconds(0.3), seconds(0.6)), 0.75) / SR - LEAD;
    lines.push(`${letter} ${t.midi}  ${t.off.toFixed(0)} cents corrigés  attaque ${(cut.before * 1000).toFixed(0)}→${(rise * 1000).toFixed(0)} ms  boucle ${(start / SR).toFixed(2)}–${(loop.end / SR).toFixed(2)} s (${loop.match.toFixed(3)})  crête ${peak(loop.sound).toFixed(2)}  niveau ${loudness(loop.sound, seconds(0.25), loop.end).toFixed(1)}`);
  }
  writeFileSync(join(OUT, `${letter.toLowerCase()}.json`), `[\n${sounds.map((s) => `  ${JSON.stringify(s)}`).join(",\n")}\n]\n`);
  const size = readdirSync(dir).reduce((s, f) => s + statSync(join(dir, f)).size, 0);
  console.log([...lines, `${letter} : ${kept.length} notes, ${(size / 1e6).toFixed(2)} Mo, saut de timbre entre voisines ${(before / (kept.length - 1)).toFixed(1)} → ${(after / (kept.length - 1)).toFixed(1)} dB`].join("\n"));
}

if (LETTERS.length === 1) make(LETTERS);
else {
  // Un programme par candidat : ils travaillent en même temps.
  const codes = await Promise.all([...LETTERS].map((l) => new Promise((ok) => spawn(process.execPath, [HERE, WORK, l], { stdio: "inherit" }).on("exit", ok))));
  process.exitCode = codes.some(Boolean) ? 1 : 0;
}
