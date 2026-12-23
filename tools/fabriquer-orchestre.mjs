/**
 * Fabrique les instruments de l'orchestre (public/sons et src/audio/orchestra.ts) à partir d'enregistrements libres :
 * contrebasse Meatbass et batterie Virtuosity (CC0), piano électrique jRhodes3d (CC BY), basse, guitare, banjo et
 * cordes de MuseScore_General (MIT). Voir CREDITS.md.
 *
 *   node tools/fabriquer-orchestre.mjs [dossier de travail]
 *
 * Il faut git, apt-get, dpkg-deb et ffmpeg. Les sources vont dans le dossier de travail, jamais dans le projet.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { decode, encode, hertz, LEAD, measurePitch, onset, peak, resample, rms, seconds, SR } from "./ondes.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public/sons");
const WORK = process.argv[2] ?? mkdtempSync(join(tmpdir(), "saxhero-orchestre-"));
const run = (cwd, command, ...args) => execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

function source(name, get) {
  const dir = join(WORK, name);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    get(dir);
  }
  return dir;
}
const clone = (name, commit, ...paths) => source(name, (d) => {
  run(d, "git", "clone", "-q", "--filter=blob:none", "--no-checkout", `https://github.com/sfzinstruments/${name}.git`, ".");
  run(d, "git", "sparse-checkout", "set", "--no-cone", ...paths);
  run(d, "git", "checkout", "-q", commit);
});

/** Sons d'un instrument d'une banque SoundFont 2 : hauteur d'origine → son. */
function soundFont(file) {
  const b = readFileSync(file), at = {};
  const walk = (o, end) => {
    while (o < end - 8) {
      const id = b.toString("latin1", o, o + 4), n = b.readUInt32LE(o + 4);
      if (id === "LIST") walk(o + 12, o + 8 + n);
      else at[id] = [o + 8, n];
      o += 8 + n + (n & 1);
    }
  };
  walk(12, b.length);
  const u16 = (id, size, i, k) => b.readUInt16LE(at[id][0] + i * size + k);
  const generators = (bags, gens, i) => {
    const out = {};
    for (let g = u16(bags, 4, i, 0); g < u16(bags, 4, i + 1, 0); g++) out[u16(gens, 4, g, 0)] = u16(gens, 4, g, 2);
    return out;
  };
  return (program) => {
    const found = new Map();
    for (let p = 0; p < at.phdr[1] / 38 - 1; p++) {
      if (u16("phdr", 38, p, 20) !== program || u16("phdr", 38, p, 22) !== 0) continue;
      for (let z = u16("phdr", 38, p, 24); z < u16("phdr", 38, p + 1, 24); z++) {
        const instrument = generators("pbag", "pgen", z)[41];
        if (instrument === undefined) continue;
        for (let k = u16("inst", 22, instrument, 20); k < u16("inst", 22, instrument + 1, 20); k++) {
          const g = generators("ibag", "igen", k);
          if (g[53] === undefined) continue;
          const o = at.shdr[0] + g[53] * 46;
          const root = g[58] ?? b[o + 40];
          if (found.has(root)) continue;
          const [start, end, rate] = [b.readUInt32LE(o + 20), b.readUInt32LE(o + 24), b.readUInt32LE(o + 36)];
          found.set(root, () => {
            const a = new Float32Array(end - start);
            for (let i = 0; i < a.length; i++) a[i] = b.readInt16LE(at.smpl[0] + 2 * (start + i)) / 32768;
            return rate === SR ? a : resample(a, rate / SR);
          });
        }
      }
    }
    return found;
  };
}

/** Filtre doux du premier ordre, passé `turns` fois : adoucit sans changer le caractère. */
function soften(a, hz, turns = 2) {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / SR);
  for (let t = 0; t < turns; t++) { let y = 0; for (let i = 0; i < a.length; i++) a[i] = y += k * (a[i] - y); }
  return a;
}
/** Commence au premier son, dure `long` secondes au plus et finit en fondu. */
function shape(a, long, fade) {
  const top = peak(a), first = Math.max(0, a.findIndex((v) => Math.abs(v) > top * 0.04) - seconds(0.002));
  const n = Math.min(a.length - first, seconds(long)), lead = seconds(LEAD), out = new Float32Array(lead + n);
  out.set(a.subarray(first, first + n), lead);
  for (let i = 0; i < seconds(0.0015); i++) out[lead + i] *= i / seconds(0.0015);
  const f = Math.min(seconds(fade), n >> 1);
  for (let i = 0; i < f; i++) out[out.length - 1 - i] *= (i / f) ** 1.5;
  return out;
}
const scale = (a, g) => { for (let i = 0; i < a.length; i++) a[i] *= g; return a; };
const r4 = (x) => Number(x.toFixed(4));

const meat = clone("karoryfer.meatbass", "ac9e859564bda286ab5ec672d00ff1aa2fef2895", "/Samples/pizz/*_vl2_rr[12].wav");
const rhodes = clone("jlearman.jRhodes3d", "4508215a0ec6613a2af19d6f4dc7b329e0e7bba0", "/jRhodes3d-mono/*_[23].flac");
const kit = join(clone("virtuosity_drums", "9f04cf9a734527edfbb0a4eee1f674e45bbf71bc", "/Samples/mid/", "/Samples/perc/mid/"), "Samples");
const general = soundFont(join(source("fluid", (d) => {
  run(d, "apt-get", "download", "musescore-general-soundfont-lossless");
  run(d, "dpkg-deb", "-x", readdirSync(d).find((f) => f.endsWith(".deb")), ".");
}), "usr/share/sounds/sf2/MuseScore_General_Full.sf2"));

/** Notes choisies dans une banque, au plus près des hauteurs demandées. */
const from = (program, wanted) => {
  const all = general(program);
  return [...new Set(wanted.map((m) => [...all.keys()].reduce((x, y) => (Math.abs(y - m) < Math.abs(x - m) ? y : x))))].map((m) => [m, all.get(m)]);
};
const pizz = { 27: "eb1", 30: "gb1", 33: "a1", 36: "c2", 39: "eb2", 42: "gb2", 45: "a2", 48: "c3", 51: "eb3" };
const tines = readdirSync(join(rhodes, "jRhodes3d-mono")).filter((f) => f.endsWith("_2.flac")).map((f) => [Number(f.slice(2, 5)), f]).filter(([m]) => m >= 40 && m <= 86);

/** Durée gardée, fondu de fin, adoucissement (Hz) et instants où le niveau se mesure. */
const INSTRUMENTS = {
  bass: { long: 2.4, fade: 0.8, dark: 4500, at: [0.02, 0.5], notes: Object.entries(pizz).map(([m, n]) => [Number(m), () => decode(join(meat, `Samples/pizz/${n}_vl2_rr1.wav`))]) },
  ebass: { long: 2.2, fade: 0.7, dark: 3500, at: [0.02, 0.5], notes: from(33, [28, 32, 36, 39, 43, 48]) },
  keys: { long: 4, fade: 1.6, dark: 5200, at: [0.02, 0.8], notes: tines.map(([m, f]) => [m, () => decode(join(rhodes, "jRhodes3d-mono", f))]) },
  guitar: { long: 0.9, fade: 0.4, dark: 5000, at: [0.01, 0.25], notes: from(27, [50, 55, 59, 64, 69, 71, 76]) },
  banjo: { long: 0.9, fade: 0.5, dark: 5500, at: [0.01, 0.25], notes: from(105, [57, 60, 64, 67, 70, 74, 78]) },
  strings: { long: 4.6, fade: 1, dark: 4200, at: [0.5, 2], notes: from(48, [49, 56, 62, 67, 72, 77, 83]) },
};
const mid = (f) => join(kit, "mid", f);
const perc = (f) => join(kit, "perc/mid", f);
const several = (n, name) => Array.from({ length: n }, (_, i) => name(i + 1));
/** Batterie : [fichiers en alternance, durée, fondu, adoucissement, niveau de crête]. */
const KIT = {
  kick: [several(3, (i) => mid(`kick/mid_kick_snoff_vl3_rr${i}.flac`)), 0.55, 0.25, 3000, 0.7],
  snare: [[18, 20, 22].map((v) => mid(`snare/mid_snare_center_vl${v}.flac`)), 0.5, 0.25, 7000, 0.7],
  brush: [[5, 7, 9].map((v) => mid(`snare/mid_snare_center_vl${v}.flac`)), 0.35, 0.2, 5000, 0.55],
  rim: [[8, 9, 10].map((v) => mid(`snare/mid_snare_crossstick_vl${v}.flac`)), 0.35, 0.2, 5500, 0.6],
  press: [several(2, (i) => mid(`snare/${readdirSync(mid("snare")).filter((f) => f.includes("_buzz_")).sort()[3 + i]}`)), 0.6, 0.3, 6000, 0.6],
  sweep: [several(3, (i) => perc(`shaker/LShaker_Shake1U_rr${i}_Mid.wav`)), 0.3, 0.12, 6000, 0.45],
  shaker: [several(4, (i) => perc(`shaker/LShaker_Shake1D_rr${i}_Mid.wav`)), 0.25, 0.1, 7000, 0.5],
  ride: [several(4, (i) => mid(`ride/mid_ride_ride_vl2_rr${i}.flac`)), 2.2, 1.6, 6000, 0.55],
  bell: [several(1, () => mid(`ride/${readdirSync(mid("ride")).filter((f) => f.includes("_bell_")).sort()[2]}`)), 1.6, 1.2, 6000, 0.5],
  hat: [several(4, (i) => mid(`hh/mid_hh_closed_vl2_rr${i}.flac`)), 0.2, 0.1, 7000, 0.55],
  open: [several(2, (i) => mid(`hh/mid_hh_half_vl2_rr${i}.flac`)), 0.5, 0.3, 7000, 0.5],
  foot: [several(2, (i) => mid(`hh/mid_hh_pedal_vl2_rr${i}.flac`)), 0.25, 0.12, 6500, 0.5],
  crash: [several(1, () => mid("crash/mid_crash_crash_vl2_rr1.flac")), 3.2, 2.4, 6000, 0.6],
  choke: [several(1, () => mid("crash/mid_crash_crash_vl2_rr2.flac")), 0.32, 0.24, 6000, 0.6],
  wood: [several(2, (i) => perc(`claves/Claves1_Hit_v1_rr${i}_Mid.wav`)), 0.2, 0.12, 3000, 0.5],
  tom: [[8, 10].map((v) => mid(`ltom/mid_ltom_center_vl${v}.flac`)), 0.7, 0.4, 4000, 0.65],
};

for (const f of readdirSync(OUT)) if (f.endsWith(".mp3") && !/^(sax|piano)-/.test(f)) rmSync(join(OUT, f));
const tables = {}, drums = {};
for (const [name, { long, fade, dark, at, notes }] of Object.entries(INSTRUMENTS)) {
  tables[name] = notes.map(([midi, read]) => {
    let a = soften(read().slice(0, seconds(long + 1.5)), dark);
    const top = peak(a);
    // Désaccord léger corrigé ; une mesure absurde (octave) est ignorée.
    const first = a.findIndex((v) => Math.abs(v) > top * 0.1);
    let off = 1200 * Math.log2(measurePitch(a, first + seconds(0.3)) / hertz(midi));
    off -= 1200 * Math.round(off / 1200);
    if (Math.abs(off) > 1.5 && Math.abs(off) < 45) a = resample(a, 2 ** (-off / 1200));
    a = shape(a, long, fade);
    const from = seconds(LEAD + at[0]);
    scale(a, Math.min(0.12 / rms(a, from, seconds(at[1])), 0.95 / peak(a)));
    encode(a, join(OUT, `${name}-${midi}.mp3`), "96k");
    console.log(name, midi, `${off.toFixed(0)} cents`, `crête ${peak(a).toFixed(2)}`, `${(a.length / SR).toFixed(1)} s`);
    return { midi, onset: r4(onset(a)) };
  });
}
for (const [name, [files, long, fade, dark, level]] of Object.entries(KIT)) {
  drums[name] = files.map((f, i) => {
    const a = shape(soften(decode(f), dark, 1), long, fade);
    scale(a, level / peak(a));
    encode(a, join(OUT, `kit-${name}-${i + 1}.mp3`), "96k");
    return r4(onset(a));
  });
}
writeFileSync(join(ROOT, "src/audio/orchestra.ts"), `/** Fabriqué par tools/fabriquer-orchestre.mjs : ne pas modifier à la main. Hauteurs réelles, temps en secondes. */
import type { Sound } from "./sounds";

/** Fichiers \`<instrument>-<hauteur>.mp3\`. */
export const INSTRUMENTS = {
${Object.entries(tables).map(([n, all]) => `  ${n}: [\n${all.map((s) => `    { midi: ${s.midi}, onset: ${s.onset} },`).join("\n")}\n  ],`).join("\n")}
} as const satisfies Record<string, readonly Sound[]>;

/** Batterie : repère d'attaque de chaque prise, fichiers \`kit-<nom>-<rang>.mp3\`. */
export const KIT = {
${Object.entries(drums).map(([n, all]) => `  ${n}: [${all.join(", ")}],`).join("\n")}
} as const satisfies Record<string, readonly number[]>;
export type Drum = keyof typeof KIT;
`);
const size = readdirSync(OUT).reduce((s, f) => s + statSync(join(OUT, f)).size, 0);
console.log(`${readdirSync(OUT).length} fichiers en tout, ${(size / 1e6).toFixed(2)} Mo`);
