/** Petits sons calculés : le couac et les effets de l'interface. Fonctions pures : mêmes paramètres, mêmes sons. */
import { randomFrom } from "./synth";
import type { EffectName } from "./types";

const hertz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Ramène la crête à `level` et efface les derniers instants pour finir sans claquement. */
function finish(a: Float32Array<ArrayBuffer>, rate: number, level: number): Float32Array<ArrayBuffer> {
  let peak = 1e-9;
  for (const v of a) peak = Math.max(peak, Math.abs(v));
  const fade = Math.min(a.length, Math.round(rate * 0.02));
  for (let i = 0; i < a.length; i++) a[i]! *= (level / peak) * Math.min(1, (a.length - 1 - i) / fade);
  return a;
}

/** Hauteur du couac : la note jouée, à l'octave d'un canard. */
export const duckPitch = (concert: number): number => 56 + (((concert - 56) % 12) + 12) % 12;

/** Un canard : voix nasale, éraillée, qui s'ouvre puis retombe. À la note jouée, ramenée dans le registre d'un canard. */
export function quack(concert: number, rate: number): Float32Array<ArrayBuffer> {
  const midi = duckPitch(concert);
  const seconds = 0.21;
  const a = new Float32Array(Math.round(rate * seconds));
  const f0 = hertz(midi);
  const bump = (f: number, centre: number, width: number): number => Math.exp(-(((f - centre) / width) ** 2));
  let phase = 0;
  for (let i = 0; i < a.length; i++) {
    const x = i / a.length;
    const f = f0 * (1.03 - 0.1 * x * x);
    phase += f / rate;
    // La bouche s'ouvre (« oua ») puis se referme (« c »).
    const mouth = 650 + 650 * Math.sin(Math.PI * Math.min(1, x * 1.25));
    let s = 0;
    for (let k = 1; k * f < 3400; k++) s += Math.sin(2 * Math.PI * k * phase) * (0.05 + bump(k * f, mouth, 260) + 0.4 * bump(k * f, 2300, 420));
    const rasp = 1 - 0.3 * (0.5 + 0.5 * Math.sin(Math.PI * phase));
    a[i] = s * rasp * Math.min(1, x / 0.07) * (1 - x) ** 0.6;
  }
  return finish(a, rate, 0.6);
}

/** Notes douces de lames : [hauteur, départ en secondes, force]. */
function chime(rate: number, seconds: number, notes: readonly (readonly [number, number, number])[], ring = 0.22): Float32Array<ArrayBuffer> {
  const a = new Float32Array(Math.round(rate * seconds));
  for (const [midi, at, force] of notes)
    for (let i = Math.round(at * rate); i < a.length; i++) {
      const t = i / rate - at;
      const w = 2 * Math.PI * hertz(midi) * t;
      a[i]! += force * Math.min(1, t / 0.004) * (Math.sin(w) * Math.exp(-t / ring) + 0.25 * Math.sin(2 * w) * Math.exp(-t / (ring * 0.6)) + 0.12 * Math.sin(4 * w) * Math.exp(-t / 0.04));
    }
  return a;
}

/** Applaudissements : des mains, chacune à son rythme, qui montent puis s'éteignent. */
function applause(rate: number, seconds: number, people: number, random: () => number): Float32Array<ArrayBuffer> {
  const a = new Float32Array(Math.round(rate * seconds));
  const fade = Math.exp(-1 / rate / 0.006);
  for (let person = 0; person < people; person++) {
    const colour = 700 + 1100 * random(), beat = 0.16 + 0.1 * random(), force = 0.3 + 0.7 * random();
    for (let at = 0.25 * random(); at < seconds - 0.1; at += beat * (0.88 + 0.24 * random())) {
      const loud = force * Math.min(1, at / 0.3) * Math.min(1, (seconds - at) / 1.3) ** 1.5;
      const start = Math.round(at * rate);
      let low = 0, band = 0;
      const g = (2 * Math.PI * colour) / rate;
      let now = loud;
      for (let i = 0; i < rate * 0.025 && start + i < a.length; i++) {
        low += g * band;
        band += g * ((random() * 2 - 1) - low - 0.7 * band);
        a[start + i]! += band * now;
        now *= fade;
      }
    }
  }
  return a;
}

/** Un cri ou un sifflet dans la salle : une hauteur qui glisse par des points [instant de 0 à 1, hertz], avec un peu de souffle. */
function shout(a: Float32Array, rate: number, at: number, seconds: number, glide: readonly (readonly [number, number])[], force: number, bright: number, random: () => number): void {
  let phase = 0;
  let k = 0;
  for (let i = 0; i < seconds * rate; i++) {
    const x = i / (seconds * rate);
    while (k < glide.length - 2 && x > glide[k + 1]![0]) k++;
    const [[x0, f0], [x1, f1]] = [glide[k]!, glide[k + 1]!];
    phase += (2 * Math.PI * (f0 + (f1 - f0) * ((x - x0) / (x1 - x0))) * (1 + 0.012 * Math.sin(i / rate * 37))) / rate;
    const j = Math.round(at * rate) + i;
    if (j >= a.length) return;
    a[j]! += force * Math.sin(Math.PI * x) ** 0.7 * (Math.sin(phase) + bright * Math.sin(2 * phase) + 0.5 * bright * Math.sin(3 * phase) + 0.12 * (random() * 2 - 1));
  }
}

/** La salle debout : tout le monde tape dans ses mains, quelques « ouh ! » et deux sifflets. */
function ovation(rate: number, random: () => number): Float32Array<ArrayBuffer> {
  const a = applause(rate, 3.2, 95, random);
  const force = 0.06 * a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (let voice = 0; voice < 9; voice++) {
    const f = 260 + 260 * random();
    shout(a, rate, 0.15 + 1.5 * random(), 0.7 + 0.5 * random(), [[0, f * 0.75], [0.35, f * 1.25], [1, f * 0.9]], force, 0.35, random);
  }
  shout(a, rate, 0.55, 0.42, [[0, 1500], [0.45, 2700], [1, 2050]], force * 1.3, 0.04, random);
  shout(a, rate, 1.5, 0.5, [[0, 1700], [0.55, 3000], [1, 2300]], force, 0.04, random);
  return a;
}

export function effect(name: EffectName, rate: number): Float32Array<ArrayBuffer> {
  switch (name) {
    case "choix": return finish(chime(rate, 0.16, [[76, 0, 1]], 0.05), rate, 0.22);
    case "valider": return finish(chime(rate, 0.5, [[72, 0, 0.8], [79, 0.08, 1]], 0.14), rate, 0.34);
    case "retour": return finish(chime(rate, 0.35, [[74, 0, 0.9], [67, 0.07, 0.8]], 0.09), rate, 0.26);
    case "serie": return finish(chime(rate, 0.7, [[74, 0, 0.7], [77, 0.06, 0.8], [81, 0.12, 0.9], [86, 0.18, 1]], 0.16), rate, 0.32);
    case "record": return finish(chime(rate, 1.6, [[70, 0, 0.8], [74, 0.1, 0.8], [77, 0.2, 0.9], [82, 0.34, 1], [74, 0.34, 0.6], [77, 0.34, 0.6], [86, 0.52, 0.5]], 0.36), rate, 0.42);
    case "couac": return quack(60, rate);
    case "politesse": return finish(applause(rate, 1.6, 4, randomFrom(5)), rate, 0.24);
    case "foule": return finish(applause(rate, 2.2, 46, randomFrom(77)), rate, 0.4);
    case "ovation": return finish(ovation(rate, randomFrom(12)), rate, 0.5);
  }
}
