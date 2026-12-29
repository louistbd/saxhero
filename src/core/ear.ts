/**
 * L'oreille : quelles notes sonnent dans un enregistrement, et lesquelles font l'air.
 * L'air, c'est la voix la plus en avant : on suit sa hauteur d'une image à l'autre, comme un copiste.
 * Toutes les hauteurs sont ici RÉELLES.
 */
import { Fourier, hann } from "./fourier";
import { CENTRE, MIDDLE, sideAt, type Place } from "./places";
import { BANDS, bandOf, FRAMES as FINE, LATE, RATE, type Attacks } from "./pulse";
import type { Played } from "./transcribe";
import { within, type Work } from "./work";

/** Une note entendue : sa hauteur réelle, et ses secondes dans le fichier. */
export type Heard = Played;

/** Une image tous les 512 échantillons : quarante-trois par seconde. */
const HOP = 512;
const FRAMES = RATE / HOP;
/** Du mi grave d'une guitare au do suraigu d'un soprano. */
const [LOW, HIGH] = [40, 96];
const COUNT = HIGH - LOW + 1;
/** Les accords se suivent sur deux images à la fois : vingt et une par seconde. */
const CHORD_HOP = 1024;
export const SLOW = RATE / CHORD_HOP;
/** La note la plus haute de chaque registre : la basse, le grave, le milieu, l'aigu. */
const REGISTERS = [45, 57, 69, 100];
const [LOWEST, HIGHEST] = [28, 100];
/** Quatre registres de douze notes. */
export const TONES = REGISTERS.length * 12;

export interface Pitches {
  readonly frames: number;
  /** À quel point chaque note semble jouée, image par image. */
  readonly strength: Float32Array;
  /** Force des douze notes de la gamme, toutes octaves confondues. */
  readonly chords: Float32Array;
  /** La même chose, dans le grave seulement. */
  readonly bass: Float32Array;
  /** Ce qui sonne dans chacun des quatre registres, `TONES` cases par image lente : c'est là que se lisent les accords. */
  readonly tones: Float32Array;
}

/** Les sommets d'un spectre : les fréquences qui sonnent, au plus juste, et leur force. */
interface Peaks { count: number; readonly hz: Float64Array; readonly force: Float64Array }
const peaks = (size: number): Peaks => ({ count: 0, hz: new Float64Array(size / 4), force: new Float64Array(size / 4) });

/** Sommets de `line` ; la hauteur exacte est entre deux raies, là où passe la parabole. */
function climb(line: Float64Array, size: number, out: Peaks): void {
  out.count = 0;
  for (let k = 2; k < line.length - 1; k++) {
    const here = line[k]!;
    if (here <= line[k - 1]! || here < line[k + 1]!) continue;
    const a = Math.log(line[k - 1]! + 1e-9), b = Math.log(here + 1e-9), c = Math.log(line[k + 1]! + 1e-9);
    const bend = a - 2 * b + c;
    const shift = bend < 0 ? Math.max(-0.5, Math.min(0.5, (a - c) / 2 / bend)) : 0;
    out.hz[out.count] = ((k + shift) * RATE) / size;
    out.force[out.count] = Math.exp(b - (a - c) * shift / 4) / (size / 4);
    out.count++;
  }
}

/** D'où l'on écoute l'air : des places d'un soliste, ou de partout, sans préférer personne. */
type From = readonly Place[] | "partout";
/** Passe tout le son au spectre. `lead` : ce qui vient de l'endroit où se tient l'air. `whole` : tout. */
function* scan(left: Float32Array, right: Float32Array, size: number, hop: number, places: From, each: (frame: number, lead: Peaks, whole: () => Peaks) => void): Work<void> {
  const fourier = new Fourier(size), window = hann(size), half = size / 2;
  const front = new Float64Array(half), total = new Float64Array(half);
  const [lead, everything] = [peaks(size), peaks(size)];
  /** Force de chaque raie à la place `side`, moins ce qui vient d'en face, compté `against` fois. */
  const facing = (side: number, against: number, out: Float64Array): void => {
    const { re, im } = fourier, cos = Math.cos(side) / Math.sqrt(8), sin = Math.sin(side) / Math.sqrt(8);
    for (let k = 1; k < half; k++) {
      const m = size - k;
      const lr = re[k]! + re[m]!, li = im[k]! - im[m]!, rr = im[k]! + im[m]!, ri = re[m]! - re[k]!;
      const here = Math.sqrt((cos * lr + sin * rr) ** 2 + (cos * li + sin * ri) ** 2), away = Math.sqrt((sin * lr - cos * rr) ** 2 + (sin * li - cos * ri) ** 2);
      out[k] = Math.max(0, here - against * away);
    }
  };
  const all = (out: Float64Array): void => facing(CENTRE, -1, out);
  const whole = (): Peaks => { all(total); climb(total, size, everything); return everything; };
  const frames = Math.floor(left.length / hop);
  for (let t = 0; t < frames; t++) {
    // Les deux oreilles d'un coup : la gauche dans la partie réelle, la droite dans l'imaginaire.
    for (let i = 0; i < size; i++) {
      const at = t * hop - half + i;
      fourier.re[i] = (left[at] ?? 0) * window[i]!;
      fourier.im[i] = (right[at] ?? 0) * window[i]!;
    }
    fourier.run();
    if (places === "partout") all(front); else facing(sideAt(places, (t * hop) / RATE), 0.8, front);
    climb(front, size, lead);
    each(t, lead, whole);
    if (t % 64 === 0) yield t / frames;
  }
}

/** Écart d'accord avec le la 440, en centièmes de demi-ton : les vieux disques et les cassettes ne tournent pas toujours à la bonne vitesse. */
export function* tuningOf(left: Float32Array, right: Float32Array): Work<number> {
  let x = 0, y = 0;
  yield* scan(left, right, 4096, Math.max(2048, Math.floor(left.length / 400)), MIDDLE, (_, { count, hz, force }) => {
    let top = 0;
    for (let i = 0; i < count; i++) if (hz[i]! > 200 && hz[i]! < 2500) top = Math.max(top, force[i]!);
    for (let i = 0; i < count; i++) {
      if (hz[i]! <= 200 || hz[i]! >= 2500 || force[i]! <= top * 0.1) continue;
      const angle = 2 * Math.PI * 12 * Math.log2(hz[i]! / 440);
      x += Math.sqrt(force[i]!) * Math.cos(angle);
      y += Math.sqrt(force[i]!) * Math.sin(angle);
    }
  });
  return (Math.atan2(y, x) / (2 * Math.PI)) * 100;
}

/** L'oreille entend moins bien le grave (pondération A). */
export const loudness = (hz: number): number => {
  const f = hz * hz;
  return (1.2588 * 148693636 * f * f) / ((f + 424.36) * Math.sqrt((f + 11599.29) * (f + 544496.41)) * (f + 148693636));
};

/**
 * Une note fait sonner toute une échelle de fréquences, ses harmoniques : chacune plaide pour les notes dont elle peut venir.
 * Ce qui sonne ENTRE les barreaux de l'échelle plaide contre : sans cela, une note se confond avec son octave.
 */
const HARMONICS = Array.from({ length: 16 }, (_, i) => i + 1)
  .flatMap((n) => [
    { ratio: n, weight: 0.85 ** (n - 1) },
    { ratio: n + 1 / 2, weight: -0.4 * 0.85 ** n },
    { ratio: n + 1 / 3, weight: -0.3 * 0.85 ** n },
    { ratio: n + 2 / 3, weight: -0.3 * 0.85 ** n },
  ])
  .filter(({ ratio }) => ratio <= 16)
  .map(({ ratio, weight }) => ({ down: 12 * Math.log2(ratio), weight }))
  .sort((a, b) => a.down - b.down);

/** Écoute toutes les hauteurs. `cents` : l'écart d'accord du disque. `places` : d'où vient l'air. */
export function* pitchesOf(left: Float32Array, right: Float32Array, cents: number, places: From = MIDDLE): Work<Pitches> {
  const frames = Math.floor(left.length / HOP), slow = Math.floor(left.length / CHORD_HOP);
  const strength = new Float32Array(frames * COUNT), chords = new Float32Array(slow * 12), bass = new Float32Array(slow * 12);
  const tones = new Float32Array(slow * TONES), keys = new Float64Array(HIGHEST + 1);
  const midi = (hz: number): number => 69 + 12 * Math.log2(hz / 440) - cents / 100;
  /** Les sommets de `from` à `to` hertz plaident pour leurs notes ; `each` reçoit la case et le poids. */
  const plead = ({ count, hz, force }: Peaks, from: number, to: number, each: (note: number, weight: number) => void): void => {
    let top = 0;
    const heard = Array.from({ length: count }, (_, i) => { const v = force[i]! * loudness(hz[i]!) ** 0.4; top = Math.max(top, v); return v; });
    for (let i = 0; i < count; i++) {
      if (hz[i]! < from || hz[i]! >= to || heard[i]! < top * 0.02 || heard[i] === 0) continue;
      const pitch = midi(hz[i]!), power = heard[i]! ** 0.6;
      for (const { down, weight } of HARMONICS) {
        const near = Math.round(pitch - down);
        if (near < LOW) break;
        if (near <= HIGH) each(near - LOW, weight * power * Math.sqrt(Math.max(0, Math.cos((pitch - down - near) * Math.PI))));
      }
    }
  };
  // Dans le grave, il faut une longue fenêtre pour séparer deux notes voisines ; plus haut, une courte suit mieux les doigts.
  yield* within(scan(left, right, 4096, CHORD_HOP, places, (t, lead, whole) => {
    plead(lead, 60, 700, (note, weight) => {
      // Une image sur deux seulement : celle d'entre-deux prend la moitié de chaque voisine.
      strength[2 * t * COUNT + note]! += weight;
      if (t > 0) strength[(2 * t - 1) * COUNT + note]! += weight / 2;
      if (2 * t + 1 < frames) strength[(2 * t + 1) * COUNT + note]! += weight / 2;
    });
    const { count, hz, force } = whole();
    let top = 0;
    for (let i = 0; i < count && hz[i]! < 2500; i++) top = Math.max(top, force[i]!);
    for (let i = 0; i < count && hz[i]! < 2500; i++) {
      if (hz[i]! < 40 || force[i]! < top * 0.01 || force[i] === 0) continue;
      const pitch = midi(hz[i]!), near = Math.round(pitch);
      const weight = Math.sqrt(force[i]!) * Math.max(0, 1 - 2 * Math.abs(pitch - near));
      const name = ((near % 12) + 12) % 12;
      if (hz[i]! > 150) chords[t * 12 + name]! += weight;
      if (hz[i]! < 260) bass[t * 12 + name]! += weight;
      if (near >= LOWEST && near <= HIGHEST) keys[near]! += force[i]! * Math.max(0, 1 - 2 * Math.abs(pitch - near));
    }
    for (let key = LOWEST, register = 0; key <= HIGHEST; key++) {
      if (key > REGISTERS[register]!) register++;
      tones[t * TONES + register * 12 + (key % 12)]! += Math.sqrt(keys[key]!);
    }
    keys.fill(0);
  }), 0, 0.6);
  yield* within(scan(left, right, 2048, HOP, places, (t, lead) => plead(lead, 700, 6000, (note, weight) => { strength[t * COUNT + note]! += weight; })), 0.6, 1);
  for (let i = 0; i < strength.length; i++) if (strength[i]! < 0) strength[i] = 0;
  return { frames, strength, chords, bass, tones };
}

/** L'air ne descend pas sous le do dièse grave d'un ténor, ni au-dessus du do aigu d'un soprano. */
const [FROM, TO] = [49 - LOW, 84 - LOW];
/** Ce que coûte de changer de note, et ce que rapporte de se taire : à régler ensemble. */
const JUMP = 0.6, QUIET = 0.25;
/** Un air va surtout par petits pas : au-delà d'une quarte, chaque demi-ton de plus se paie. */
const leap = (steps: number): number => 0.1 * Math.max(0, steps - 5);
/** Une voix reste dans son registre : au-delà d'une quinte autour de sa hauteur habituelle, chaque demi-ton se paie aussi. */
const stray = (steps: number): number => 0.04 * Math.max(0, steps - 7);

/** Suit la voix la plus en avant : la suite de hauteurs la plus forte, sans sauter à tout bout de champ. */
function follow({ frames, strength }: Pitches, { all }: Attacks): { readonly note: number; readonly from: number; readonly to: number }[] {
  const tops = new Float32Array(frames);
  for (let t = 0; t < frames; t++) for (let k = FROM; k <= TO; k++) tops[t] = Math.max(tops[t]!, strength[t * COUNT + k]!);
  const usual = [...tops].sort((a, b) => a - b)[Math.floor(frames * 0.8)] ?? 0;
  if (usual === 0) return [];
  const REST = TO - FROM + 1, WAYS = REST + 1;
  const ratio = FINE / FRAMES;
  /** Le meilleur chemin ; `home` : la hauteur habituelle de la voix à chaque instant, si on la connaît déjà. */
  const walk = (home?: Float32Array): Uint8Array => {
    let best = new Float64Array(WAYS), next = new Float64Array(WAYS);
    const from = new Uint8Array(frames * WAYS);
    for (let t = 0; t < frames; t++) {
      // Changer de note au milieu de rien coûte plus cher que sur une attaque.
      let hit = 0;
      for (let i = Math.round((t - 1) * ratio); i <= (t + 1.5) * ratio; i++) hit = Math.max(hit, all[i] ?? 0);
      const jump = JUMP * (1 + 2 * Math.max(0, 1 - hit / 1.5));
      for (let k = 0; k < WAYS; k++) {
        let who = k, score = best[k]!;
        for (let p = 0; p < WAYS; p++) {
          const moved = best[p]! - (p === REST || k === REST ? jump * 0.6 : jump + leap(Math.abs(p - k)));
          if (moved > score) { score = moved; who = p; }
        }
        next[k] = score + (k === REST ? QUIET : Math.min(1.5, strength[t * COUNT + FROM + k]! / usual) - (home ? stray(Math.abs(k - home[t]!)) : 0));
        from[t * WAYS + k] = who;
      }
      [best, next] = [next, best];
    }
    const path = new Uint8Array(frames);
    let k = best.indexOf(Math.max(...best));
    for (let t = frames - 1; t >= 0; t--) { path[t] = k; k = from[t * WAYS + k]!; }
    return path;
  };
  /** Hauteur habituelle : la moyenne des quatre secondes d'avant et d'après, tirée vers celle de tout le morceau. */
  const homeOf = (path: Uint8Array): Float32Array => {
    const near = Math.round(4 * FRAMES);
    const sum = new Float64Array(frames + 1), count = new Float64Array(frames + 1);
    path.forEach((k, t) => {
      sum[t + 1] = sum[t]! + (k === REST ? 0 : k);
      count[t + 1] = count[t]! + (k === REST ? 0 : 1);
    });
    const middle = sum[frames]! / (count[frames]! || 1);
    return Float32Array.from(path, (_, t) => {
      const a = Math.max(0, t - near), b = Math.min(frames, t + near);
      return (sum[b]! - sum[a]! + (middle * near) / 2) / (count[b]! - count[a]! + near / 2);
    });
  };
  // On suit une première fois pour connaître le registre de la voix, puis pour de bon.
  const path = walk(homeOf(walk()));
  const out: { note: number; from: number; to: number }[] = [];
  for (let t = 0; t < frames;) {
    let end = t + 1;
    while (end < frames && path[end] === path[t]) end++;
    if (path[t] !== REST) out.push({ note: path[t]! + FROM + LOW, from: t / FRAMES, to: end / FRAMES });
    t = end;
  }
  return out;
}

/** Les notes de l'air, une par une. */
export function leadOf(pitches: Pitches, attacks: Attacks): Heard[] {
  /** Dans les bandes où sonne une note : son niveau, et ce qui y démarre. */
  const voice = (midi: number): { up(i: number): number; level(i: number): number } => {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const bands = [...new Set([1, 2, 3, 4, 5, 6].map((n) => bandOf(hz * n)))];
    const mean = (a: Float32Array) => (i: number): number => bands.reduce((s, b) => s + (a[i * BANDS + b] ?? 0), 0) / bands.length;
    return { up: mean(attacks.rise), level: mean(attacks.level) };
  };
  const runs = follow(pitches, attacks).map((r) => {
    // La note commence sur l'attaque la plus nette, tout près de l'endroit où sa hauteur apparaît.
    const { up } = voice(r.note);
    let start = r.from, force = 0;
    for (let i = Math.round((r.from - 0.07) * FINE); i <= (r.from + 0.07) * FINE; i++) {
      const v = up(i) * (1 - Math.abs(i / FINE - r.from) / 0.14);
      if (v > force) { force = v; start = i / FINE - LATE; }
    }
    return { ...r, start, force };
  });
  const usual = runs.map((r) => r.force).sort((a, b) => a - b)[runs.length >> 1] ?? 0;
  const out: Heard[] = [];
  for (const { note, from, to, start: attack, force } of runs) {
    const { up, level } = voice(note);
    let start = force > usual * 0.35 ? attack : from;
    const push = (end: number): void => {
      const before = out.at(-1);
      if (end - start >= 0.06) out.push({ midi: note, start, end, legato: before !== undefined && before.midi !== note && Math.abs(before.end - start) < 0.03 });
    };
    // La même note rejouée : le son se creuse un instant, puis remonte d'un coup.
    for (let i = Math.round((start + 0.09) * FINE); i < (to - 0.04) * FINE; i++) {
      const v = up(i);
      if (v <= 0.05 || [-2, -1, 1, 2].some((d) => up(i + d) > v)) continue;
      let before = 0, dip = Infinity, after = 0;
      for (let k = i - 14; k < i - 6; k++) before += level(k) / 8;
      for (let k = i - 6; k <= i; k++) dip = Math.min(dip, level(k));
      for (let k = i + 1; k <= i + 5; k++) after = Math.max(after, level(k));
      if (before - dip < 0.28 || after - dip < 0.25) continue;
      push(i / FINE - LATE);
      start = i / FINE - LATE;
    }
    push(to);
  }
  return out;
}

/** À trois ou à quatre temps, et sur quel temps commence la première mesure. L'accord et la basse changent surtout là. */
export function findBars(beats: readonly number[], { low }: Attacks, { chords, bass }: Pitches): { readonly beats: 3 | 4; readonly first: number } {
  const slow = RATE / CHORD_HOP, frames = chords.length / 12;
  const mean = (a: Float32Array, i: number): number[] => {
    const from = Math.max(0, Math.round(beats[i]! * slow)), to = Math.min(frames, Math.max(from + 1, Math.round((beats[i + 1] ?? beats[i]! + 0.4) * slow)));
    const sum = Array.from({ length: 12 }, () => 0);
    for (let t = from; t < to; t++) for (let k = 0; k < 12; k++) sum[k]! += a[t * 12 + k]!;
    const size = Math.sqrt(sum.reduce((s, v) => s + v * v, 0)) || 1;
    return sum.map((v) => v / size);
  };
  const change = (a: Float32Array): number[] => {
    const all = beats.map((_, i) => mean(a, i));
    return all.map((v, i) => (i === 0 ? 0 : 1 - v.reduce((s, x, k) => s + x * all[i - 1]![k]!, 0)));
  };
  const hit = beats.map((b) => { let top = 0; const i = Math.round((b + LATE) * FINE); for (let k = i - 3; k <= i + 3; k++) top = Math.max(top, low[k] ?? 0); return top; });
  /** Chaque signe compte par rapport à son ordinaire, sans qu'un seul coup d'éclat décide de tout. */
  const usual = (a: readonly number[]): number[] => {
    const middle = a.reduce((s, v) => s + v, 0) / a.length;
    const spread = Math.sqrt(a.reduce((s, v) => s + (v - middle) ** 2, 0) / a.length) || 1;
    return a.map((v) => Math.max(-2, Math.min(2.5, (v - middle) / spread)));
  };
  const [harmony, ground, drum] = [usual(change(chords)), usual(change(bass)), usual(hit)];
  const signs = beats.map((_, i) => harmony[i]! + 0.6 * ground[i]! + 0.4 * drum[i]!);
  let best: { beats: 3 | 4; first: number; score: number } = { beats: 4, first: 0, score: -Infinity };
  for (const count of [4, 3] as const) {
    for (let first = 0; first < count; first++) {
      const [on, off] = [signs.filter((_, i) => i % count === first), signs.filter((_, i) => i % count !== first)];
      const gap = on.reduce((s, v) => s + v, 0) / on.length - off.reduce((s, v) => s + v, 0) / off.length;
      const score = gap * Math.sqrt((on.length * off.length) / signs.length) * (count === 3 ? 0.9 : 1);
      if (score > best.score) best = { beats: count, first, score };
    }
  }
  return { beats: best.beats, first: best.first };
}
