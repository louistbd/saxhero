/** Instruments fabriqués par le calcul. Fonctions pures : mêmes paramètres, mêmes échantillons. */

export const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Hasard reproductible entre 0 et 1 (mulberry32). */
export function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Filter = (x: number) => number;

/** Filtre à deux pôles (Simper). Rend la sortie choisie. */
function filter(kind: "low" | "band" | "high", frequency: number, q: number, rate: number): Filter {
  const g = Math.tan(Math.PI * Math.min(frequency / rate, 0.49));
  const k = 1 / q;
  const a1 = 1 / (1 + g * (g + k));
  let s1 = 0;
  let s2 = 0;
  return (x) => {
    const v3 = x - s2;
    const v1 = a1 * s1 + g * a1 * v3;
    const v2 = s2 + g * v1;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    return kind === "low" ? v2 : kind === "band" ? k * v1 : x - k * v1 - v2;
  };
}

/** Met la crête à `level` et adoucit les deux bouts. */
function finish(a: Float32Array<ArrayBuffer>, rate: number, level: number): Float32Array<ArrayBuffer> {
  let max = 1e-9;
  for (const v of a) max = Math.max(max, Math.abs(v));
  const fade = Math.min(a.length, Math.round(rate * 0.02));
  for (let i = 0; i < a.length; i++) a[i]! *= (level / max) * Math.min(1, (a.length - 1 - i) / fade);
  return a;
}

export interface Pluck {
  readonly seconds: number;
  /** Temps pour perdre 60 dB, en secondes. */
  readonly decay: number;
  /** De 0 (doigt mou) à 1 (médiator). */
  readonly brightness: number;
  /** Point d'attaque sur la corde, de 0 à 0,5. */
  readonly position: number;
}

/** Corde pincée (Karplus-Strong), accordée à la fraction d'échantillon près. */
export function pluck(midi: number, rate: number, p: Pluck): Float32Array<ArrayBuffer> {
  const f = hertz(midi);
  const period = rate / f;
  // Le filtre de boucle retarde d'un demi-échantillon ; le passe-tout fait le reste.
  const whole = Math.floor(period - 0.5 - 0.1);
  const rest = period - 0.5 - whole;
  const allpass = (1 - rest) / (1 + rest);
  const loss = 10 ** (-3 / (f * p.decay));
  const line = new Float32Array(whole);
  const random = randomFrom(midi * 7919);
  const soften = filter("low", 350 + p.brightness * 7000 + f, 0.6, rate);
  const raw = Array.from(line, () => random() * 2 - 1);
  // Un premier passage à vide : l'excitation filtrée se referme sans saut.
  for (const x of raw) soften(x);
  const burst = raw.map(soften);
  const comb = Math.max(1, Math.round(whole * p.position));
  for (let i = 0; i < whole; i++) line[i] = burst[i]! - burst[(i - comb + whole) % whole]!;
  const out = new Float32Array(Math.round(p.seconds * rate));
  let at = 0;
  let previous = 0;
  let apX = 0;
  let apY = 0;
  for (let i = 0; i < out.length; i++) {
    const x = line[at]!;
    out[i] = x;
    const damped = loss * 0.5 * (x + previous);
    previous = x;
    const y = allpass * (damped - apY) + apX;
    apX = damped;
    apY = y;
    line[at] = y;
    at = (at + 1) % whole;
  }
  return out;
}

/** Contrebasse : corde épaisse, caisse qui résonne, petit bruit de doigt. */
export function bassNote(midi: number, rate: number): Float32Array<ArrayBuffer> {
  const a = pluck(midi, rate, { seconds: 1.8, decay: 3.2 - (midi - 28) * 0.05, brightness: 0.12, position: 0.22 });
  const body = filter("band", 105, 1.1, rate);
  const wood = filter("band", 230, 1.6, rate);
  const top = filter("low", 1500, 0.6, rate);
  const thumb = filter("band", 900, 1, rate);
  const random = randomFrom(midi);
  for (let i = 0; i < a.length; i++) {
    const t = i / rate;
    const x = top(a[i]!);
    const noise = thumb(random() * 2 - 1) * Math.exp(-t / 0.008) * 0.12;
    a[i] = (x + 0.9 * body(x) + 0.5 * wood(x) + noise) * Math.min(1, t / 0.003);
  }
  return finish(a, rate, 0.8);
}

/** Banjo : corde claire et courte, peau qui sonne vers 700 Hz. */
export function banjoNote(midi: number, rate: number): Float32Array<ArrayBuffer> {
  const a = pluck(midi, rate, { seconds: 0.55, decay: 0.7, brightness: 0.75, position: 0.13 });
  const skin = filter("band", 720, 1.2, rate);
  const thin = filter("high", 260, 0.7, rate);
  for (let i = 0; i < a.length; i++) a[i] = thin(a[i]!) + 0.8 * skin(a[i]!);
  return finish(a, rate, 0.7);
}

export const DRUMS = [
  "kick", "snare", "press", "brush", "sweep", "ride", "bell", "hat", "foot", "crash", "choke", "wood",
] as const;
export type Drum = (typeof DRUMS)[number];

/** Partiels de cymbale : rapports non harmoniques, tirés une fois pour toutes. */
function metal(rate: number, length: number, low: number, high: number, count: number, seed: number): Float32Array {
  const random = randomFrom(seed);
  const out = new Float32Array(length);
  for (let n = 0; n < count; n++) {
    const f = low * (high / low) ** random();
    if (f > rate * 0.45) continue;
    const w = 2 * Math.PI * (f / rate);
    const c = 2 * Math.cos(w);
    let y1 = Math.sin(random() * 6.28);
    let y2 = Math.sin(Math.asin(y1) - w);
    const g = 1 / Math.sqrt(count);
    for (let i = 0; i < length; i++) {
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      out[i]! += y * g;
    }
  }
  return out;
}

const cymbal = (rate: number, s: {
  seconds: number; low: number; high: number; partials: number; ring: number; ping: number; noise: number; cut: number; seed: number; attack?: number;
}): Float32Array<ArrayBuffer> => {
  const n = Math.round(s.seconds * rate);
  const tones = metal(rate, n, s.low, s.high, s.partials, s.seed);
  const out = new Float32Array(n);
  const random = randomFrom(s.seed + 1);
  const hiss = filter("high", s.cut, 0.7, rate);
  const thin = filter("high", s.low * 0.8, 0.7, rate);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const enter = Math.min(1, t / (s.attack ?? 0.0008));
    const ping = Math.exp(-t / 0.035) * s.ping;
    out[i] = enter * (thin(tones[i]!) * (Math.exp(-t / s.ring) * 0.5 + ping)
      + hiss(random() * 2 - 1) * s.noise * (Math.exp(-t / (s.ring * 0.45)) * 0.35 + Math.exp(-t / 0.012)));
  }
  return finish(out, rate, 0.7);
};

function drumHead(rate: number, s: {
  seconds: number; from: number; to: number; bend: number; ring: number; noise: number; noiseRing: number; low: number; high: number; seed: number;
}): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(s.seconds * rate));
  const random = randomFrom(s.seed);
  const lo = filter("low", s.high, 0.7, rate);
  const hi = filter("high", s.low, 0.7, rate);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * (s.to + (s.from - s.to) * Math.exp(-t / s.bend))) / rate;
    const skin = (Math.sin(phase) + 0.35 * Math.sin(phase * 1.59)) * Math.exp(-t / s.ring);
    out[i] = Math.min(1, t / 0.001) * (skin + hi(lo(random() * 2 - 1)) * s.noise * Math.exp(-t / s.noiseRing));
  }
  return finish(out, rate, 0.8);
}

/** Souffle de balai : bruit filtré dont le niveau suit `shape`. */
function brushNoise(rate: number, seconds: number, centre: number, seed: number, shape: (t: number) => number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(seconds * rate));
  const random = randomFrom(seed);
  const band = filter("band", centre, 0.55, rate);
  const hi = filter("high", 900, 0.7, rate);
  for (let i = 0; i < out.length; i++) out[i] = hi(band(random() * 2 - 1)) * shape(i / rate);
  return finish(out, rate, 0.6);
}

export function drum(name: Drum, rate: number): Float32Array<ArrayBuffer> {
  switch (name) {
    case "kick":
      return drumHead(rate, { seconds: 0.4, from: 120, to: 56, bend: 0.022, ring: 0.11, noise: 0.25, noiseRing: 0.006, low: 200, high: 2500, seed: 3 });
    case "snare":
      return drumHead(rate, { seconds: 0.32, from: 240, to: 190, bend: 0.015, ring: 0.05, noise: 1.5, noiseRing: 0.07, low: 1200, high: 8500, seed: 5 });
    case "press": {
      // Roulement serré : rebonds de plus en plus doux.
      const hit = drum("snare", rate);
      const out = new Float32Array(Math.round(0.42 * rate));
      for (let k = 0; k < 9; k++) {
        const at = Math.round((0.024 * k + 0.0012 * k * (k % 2)) * rate);
        const g = 0.55 + 0.45 * Math.sin((Math.PI * (k + 1)) / 10);
        for (let i = 0; at + i < out.length && i < hit.length; i++) out[at + i]! += hit[i]! * g * Math.exp(-i / rate / 0.03);
      }
      return finish(out, rate, 0.7);
    }
    case "brush":
      return brushNoise(rate, 0.22, 3200, 7, (t) => Math.min(1, t / 0.002) * (Math.exp(-t / 0.018) + 0.25 * Math.exp(-t / 0.06)));
    case "sweep":
      return brushNoise(rate, 0.42, 2600, 11, (t) => Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 1.5);
    case "ride":
      return cymbal(rate, { seconds: 1.6, low: 480, high: 11000, partials: 42, ring: 0.42, ping: 0.9, noise: 0.25, cut: 6000, seed: 13 });
    case "bell":
      return cymbal(rate, { seconds: 1.2, low: 700, high: 5200, partials: 9, ring: 0.4, ping: 0.6, noise: 0.1, cut: 7000, seed: 17 });
    case "hat":
      return cymbal(rate, { seconds: 0.16, low: 3000, high: 13000, partials: 30, ring: 0.028, ping: 0.4, noise: 0.8, cut: 6500, seed: 19 });
    case "foot":
      return cymbal(rate, { seconds: 0.13, low: 2200, high: 9000, partials: 26, ring: 0.022, ping: 0.2, noise: 0.7, cut: 4500, seed: 23, attack: 0.004 });
    case "crash":
      return cymbal(rate, { seconds: 2.6, low: 380, high: 13000, partials: 60, ring: 0.75, ping: 0.6, noise: 1, cut: 3500, seed: 29 });
    case "choke": {
      const a = drum("crash", rate).slice(0, Math.round(0.3 * rate));
      for (let i = 0; i < a.length; i++) a[i]! *= Math.exp(-Math.max(0, i / rate - 0.09) / 0.03);
      return finish(a, rate, 0.7);
    }
    case "wood":
      return drumHead(rate, { seconds: 0.14, from: 950, to: 900, bend: 0.01, ring: 0.022, noise: 0.3, noiseRing: 0.004, low: 800, high: 5000, seed: 31 });
  }
}

/** Une salle : durée de la traîne en secondes, et clarté de ce qui reste à la fin (0 à 1). */
export interface RoomShape {
  readonly decay: number;
  readonly clear: number;
}

/** Réponse d'une petite salle de club : premières réflexions puis traîne qui s'assombrit. */
export function roomImpulse(rate: number, side: 0 | 1, shape: RoomShape = { decay: 0.2, clear: 0.12 }): Float32Array<ArrayBuffer> {
  const seconds = shape.decay * 5.5;
  const out = new Float32Array(Math.round(seconds * rate));
  const random = randomFrom(101 + side);
  let dark = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    if (t < 0.014) continue;
    const keep = Math.exp(-t * 9);
    dark += (random() * 2 - 1 - dark) * (shape.clear + 0.6 * keep);
    out[i] = dark * Math.exp(-t / shape.decay);
  }
  for (let k = 0; k < 7; k++) out[Math.round((0.008 + 0.045 * random()) * rate)]! += (random() < 0.5 ? -1 : 1) * 1.2 * (1 - k * 0.1);
  // Énergie 1 : le réglage d'envoi garde le même sens quelle que soit la fréquence du contexte.
  let energy = 0;
  for (const v of out) energy += v * v;
  const g = 1 / Math.sqrt(energy);
  for (let i = 0; i < out.length; i++) out[i]! *= g * Math.min(1, (out.length - i) / (0.05 * rate));
  return out;
}
