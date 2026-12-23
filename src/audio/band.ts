/**
 * L'orchestre : transforme les accords d'un morceau en notes de basse, piano, banjo, cuivres et batterie.
 *
 * Tout est calculé d'avance et sans hasard : le même morceau donne toujours le même accompagnement.
 * Hauteurs RÉELLES, positions en tics (le balancement est appliqué ensuite par `Timeline.seconds`).
 *
 * Consignes d'arrangement, une par mesure (`SongSource.arrangement`) :
 *   light   accompagnement léger          groove  accompagnement normal
 *   shout   tout le monde                 drums   batterie seule
 *   break   un coup au premier temps, puis le sax est seul
 *   stop    un coup court sur chaque temps fort
 *   end     fin composée                  tacet   silence
 * Un « + » à la fin ajoute une relance de batterie (« groove+ »).
 */
import { parseChords, TICKS, type Chord, type Score } from "../core/notation";
import { parsePitch, pitchToMidi } from "../core/pitch";
import type { Drum } from "./orchestra";

export type Part = "bass" | "ebass" | "piano" | "keys" | "guitar" | "banjo" | "strings" | "horn";

interface EventBase {
  readonly tick: number;
  /** De 0 à 1. */
  readonly gain: number;
  /** Petit retard en secondes : main qui égrène, jeu un peu en arrière. */
  readonly delay: number;
}
export interface NoteEvent extends EventBase {
  readonly part: Part;
  readonly midi: number;
  readonly ticks: number;
}
export interface DrumEvent extends EventBase {
  readonly part: "drums";
  readonly drum: Drum;
}
export type BandEvent = NoteEvent | DrumEvent;

const MODES = ["light", "groove", "shout", "drums", "break", "stop", "end", "tacet"] as const;
type Mode = (typeof MODES)[number];

export interface PartNote {
  readonly tick: number;
  readonly ticks: number;
  readonly midis: readonly number[];
}

const cells = (text: string): string[] => text.split("|").map((c) => c.trim()).filter((c) => c !== "");

/** Lit une partie écrite : « C2:8 [E3 G3 C4]:8 r:4 | … ». Même syntaxe que la mélodie, avec des accords. */
export function parsePart(text: string, measureTicks: number): PartNote[] {
  const out: { tick: number; ticks: number; midis: number[] }[] = [];
  let tied = false;
  cells(text).forEach((cell, measure) => {
    let tick = measure * measureTicks;
    for (const token of cell.match(/\[[^\]]*\]\S*|\S+/g)!) {
      const m = /^(r|[A-G][#b]?\d|\[[^\]]+\]):(1|2|4|8|16|32)(\.?)(t?)(~?)$/.exec(token);
      if (!m) throw new Error(`Partie écrite, mesure ${measure + 1} : « ${token} » est illisible`);
      const ticks = ((TICKS * 4) / Number(m[2])) * (m[3] ? 1.5 : 1) * (m[4] ? 2 / 3 : 1);
      if (m[1] !== "r") {
        if (tied) out.at(-1)!.ticks += ticks;
        else out.push({ tick, ticks, midis: m[1]!.replace(/[[\]]/g, "").split(/\s+/).map((p) => pitchToMidi(parsePitch(p))) });
      }
      tied = m[5] === "~";
      tick += ticks;
    }
    if (Math.abs(tick - (measure + 1) * measureTicks) > 1e-6)
      throw new Error(`Partie écrite, mesure ${measure + 1} : durée fausse (« ${cell} »)`);
  });
  return out;
}

/** Choix reproductible : un nombre entre 0 et 1 qui ne dépend que de ses deux entrées. */
function pick(a: number, b: number): number {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

interface Bar {
  readonly index: number;
  readonly tick: number;
  readonly mode: Mode;
  readonly fill: boolean;
  readonly chords: readonly { readonly chord: Chord; readonly tick: number; readonly ticks: number }[];
}

function readBars(score: Score): Bar[] {
  const { song, measures } = score;
  const plan = song.arrangement ? cells(song.arrangement) : measures.map((_, i) => (i === measures.length - 1 ? "end" : "groove"));
  if (plan.length !== measures.length)
    throw new Error(`${song.title} : ${plan.length} consignes d'arrangement pour ${measures.length} mesures`);
  return measures.map((m, index) => {
    const fill = plan[index]!.endsWith("+");
    const mode = plan[index]!.replace("+", "") as Mode;
    if (!MODES.includes(mode)) throw new Error(`${song.title} : consigne d'arrangement inconnue « ${mode} »`);
    return {
      index, tick: m.tick, mode, fill,
      chords: score.chords.filter((c) => c.tick >= m.tick && c.tick < m.tick + m.ticks)
        .map((c) => ({ chord: parseChords(c.symbol), tick: c.tick, ticks: c.ticks })),
    };
  });
}

/** Notes de piano d'un accord : tierce, septième et couleurs ; la fondamentale est laissée à la basse. */
export function colours(chord: Chord, next: Chord | undefined, jazz: boolean): number[] {
  const has = (i: number): boolean => chord.intervals.includes(i);
  const [third, fifth] = [chord.intervals[1]!, chord.intervals[2]!];
  if (has(9) && has(6) && has(3)) return [0, 3, 6, 9];
  if (!jazz) return has(10) ? [0, third, fifth, 10] : [0, third, fifth];
  if (has(10) || has(14)) {
    if (third === 3) return fifth === 6 ? [0, 3, 6, 10] : [3, 7, 10, 14];
    // Dominante vers un accord mineur : sans neuvième ni treizième majeures.
    return next?.intervals[1] === 3 ? [0, 4, 7, 10] : [4, 9, 10, 14];
  }
  return third === 3 ? [3, 7, 9, 14] : [4, 7, 9, 14];
}

/**
 * Place un accord dans [low, high] au plus près du précédent : les doigts bougent peu.
 * `rootless` : la note du bas est la tierce, la septième ou la sixte, comme le font les pianistes de jazz.
 */
export function voice(chord: Chord, notes: readonly number[], low: number, high: number, previous: readonly number[], rootless = false): number[] {
  const classes = [...new Set(notes.map((n) => (chord.root + n) % 12))];
  const guides = notes.includes(10) ? [3, 4, 10] : [3, 4, 9];
  const bottoms = rootless ? guides.map((g) => (chord.root + g) % 12) : classes;
  let best: number[] = [];
  let cost = Infinity;
  for (let start = low; start < low + 12; start++) {
    if (!classes.includes(start % 12) || !bottoms.includes(start % 12)) continue;
    const v = classes.map((c) => start + ((c - start) % 12 + 12) % 12).sort((a, b) => a - b);
    if (v.at(-1)! > high) continue;
    const centre = v.reduce((s, x) => s + x, 0) / v.length;
    const move = previous.length
      ? v.reduce((s, x) => s + Math.min(...previous.map((p) => Math.abs(p - x))), 0) + Math.abs(centre - (low + high) / 2) * 0.35
      : Math.abs(centre - (low + high) / 2);
    if (move < cost) [best, cost] = [v, move];
  }
  return best;
}

const BASS_LOW = 28;
const BASS_HIGH = 48;
const nearest = (pc: number, from: number, low = BASS_LOW, high = BASS_HIGH): number => {
  let best = low;
  for (let n = low; n <= high; n++) if (n % 12 === pc && (best % 12 !== pc || Math.abs(n - from) < Math.abs(best - from))) best = n;
  return best;
};

/**
 * Ligne de basse en noires pour un accord de `beats` temps : la fondamentale, un chemin par les notes
 * de l'accord ou de sa gamme, puis une note d'approche vers la suite.
 */
export function walk(chord: Chord, beats: number, next: Chord, from: number, seed: number, repeated: boolean): number[] {
  const third = chord.intervals[1]!;
  const fifth = chord.intervals[2]!;
  const colour = chord.intervals[3] ?? 9;
  const middles = [[third, fifth], [2, third], [fifth, third], [12, fifth], [fifth, colour], [12, colour], [third, 5], [colour, fifth]];
  const starts = repeated ? [third, fifth, 0] : [chord.bass - chord.root];
  let best: number[] = [];
  let cost = Infinity;
  let n = 0;
  for (const s of starts) {
    const first = nearest((chord.root + s + 24) % 12, from);
    for (const middle of middles) for (const target of [next.bass, next.bass + 12]) for (const approach of [-1, 1, 7, 2]) {
      const line = [first];
      for (let b = 1; b < beats - 1; b++) line.push(nearest((chord.root + middle[(b - 1) % 2]!) % 12, line.at(-1)! + (target > 11 ? 2 : -2)));
      const goal = nearest(next.bass % 12, line.at(-1)! + (target > 11 ? 4 : -4));
      if (beats > 1) line.push(goal + approach);
      const all = [from, ...line, goal];
      // Petits pas, pas de note répétée, l'approche par demi-ton d'abord ; le grain change d'une mesure à l'autre.
      let c = pick(seed, n++) * 5 + (Math.abs(approach) === 1 ? 0 : 2.5);
      for (let i = 1; i < all.length; i++) {
        const leap = Math.abs(all[i]! - all[i - 1]!);
        c += leap === 0 ? 9 : leap > 7 ? leap : leap * 0.45;
      }
      if (line.some((x) => x < BASS_LOW || x > BASS_HIGH + 1)) c += 50;
      if (c < cost) [best, cost] = [line, c];
    }
  }
  return best;
}

type Hit = readonly [tick: number, ticks: number];
/** Rythmes de piano sur quatre temps. Un coup après 160 annonce l'accord suivant. */
const COMPING: readonly (readonly Hit[])[] = [
  [[0, 40], [72, 18]],
  [[72, 60]],
  [[24, 14], [120, 44]],
  [[48, 14], [144, 14]],
  [[72, 16], [168, 40]],
  [[0, 16], [120, 16], [168, 30]],
  [[24, 60]],
];
/** Mesures à deux accords : chacun doit s'entendre. */
const SPLIT_COMPING: readonly (readonly Hit[])[] = [[[0, 40], [120, 40]], [[24, 14], [120, 44]], [[48, 14], [144, 14]], [[0, 16], [72, 14], [120, 40]]];
const LIGHT_COMPING: readonly (readonly Hit[])[] = [[[72, 90]], [[0, 80], [120, 40]], [[48, 90]], [[24, 14], [72, 70]]];

export function arrange(score: Score): BandEvent[] {
  const { song } = score;
  const events: BandEvent[] = [];
  const bars = readBars(score);
  const beat = (TICKS * 4) / song.beatUnit;
  const measureTicks = score.measures[0]!.ticks;
  const jazz = song.style === "swing";

  const note = (part: Part, tick: number, ticks: number, midi: number, gain: number, delay = 0): void => {
    // Micro-écarts de force : 6 % au plus, toujours les mêmes.
    events.push({ part, tick, ticks, midi, gain: gain * (0.94 + 0.12 * pick(tick, midi)), delay });
  };
  const hit = (drum: Drum, tick: number, gain: number, delay = 0): void => {
    events.push({ part: "drums", drum, tick, gain: gain * (0.92 + 0.16 * pick(tick, drum.length * 7)), delay });
  };
  const strum = (part: Part, tick: number, ticks: number, midis: readonly number[], gain: number, spread = 0): void =>
    midis.forEach((m, i) => note(part, tick, ticks, m, gain, i * spread));

  /** Accord joué à un tic donné, et celui d'après. */
  const flat = bars.flatMap((b) => b.chords);
  const chordAt = (tick: number): { chord: Chord; next: Chord } => {
    const i = Math.max(0, flat.findLastIndex((c) => c.tick <= tick));
    return { chord: flat[i]!.chord, next: (flat[i + 1] ?? flat[i]!).chord };
  };
  let pianoHand: number[] = [];
  const pianoAt = (tick: number, low = jazz ? 52 : 58, high = jazz ? 71 : 77): number[] => {
    const { chord, next } = chordAt(tick);
    return (pianoHand = voice(chord, colours(chord, next, jazz), low, high, pianoHand, jazz));
  };
  let banjoHand: number[] = [];
  const banjoAt = (tick: number): number[] => {
    const { chord } = chordAt(tick);
    return (banjoHand = voice(chord, colours(chord, undefined, false), 60, 79, banjoHand));
  };

  let bassFrom = 36;
  const bass = (tick: number, ticks: number, midi: number, gain: number): void => {
    note("bass", tick, ticks, midi, gain);
    bassFrom = midi;
  };
  const walking = (bar: Bar, gain: number): void => {
    for (const c of bar.chords) {
      const { next } = chordAt(c.tick);
      const before = flat[flat.findIndex((x) => x.tick === c.tick) - 1]?.chord;
      const beats = Math.round(c.ticks / beat);
      const same = before !== undefined && before.root === c.chord.root && before.bass === c.chord.bass && c.chord.bass === c.chord.root;
      const line = walk(c.chord, beats, next, bassFrom, c.tick, same && beats > 2 && previous === bar.mode);
      line.forEach((m, i) => bass(c.tick + i * beat, beat * 0.95, m, gain * (i % 2 ? 1 : 0.94)));
      // De temps en temps, un rebond avant le temps : la basse danse.
      if (beats > 2 && pick(c.tick, 99) > 0.7) note("bass", c.tick + beat * 1.5, beat * 0.3, line[1]!, gain * 0.4);
    }
  };
  const twoFeel = (bar: Bar, gain: number): void => {
    for (const c of bar.chords) {
      const root = nearest(c.chord.bass, bassFrom);
      const { next } = chordAt(c.tick);
      bass(c.tick, beat * 1.6, root, gain);
      if (c.ticks < beat * 4) continue;
      if (next.root === c.chord.root && bar.index % 4 === 2) {
        // Même accord longtemps : la basse remonte vers la fondamentale par la sixte et la sensible.
        const top = root - 12 >= BASS_LOW ? root : root + 12;
        bass(c.tick + beat * 2, beat * 0.95, top - 3, gain * 0.9);
        bass(c.tick + beat * 3, beat * 0.95, top - 1, gain * 0.85);
        continue;
      }
      const fifth = c.chord.root + c.chord.intervals[2]!;
      bass(c.tick + beat * 2, beat * (next.bass === c.chord.bass ? 1.6 : 0.95), nearest(fifth % 12, root - 3), gain * 0.92);
      if (next.bass !== c.chord.bass) {
        const goal = nearest(next.bass, bassFrom);
        bass(c.tick + beat * 3, beat * 0.95, goal > bassFrom ? goal - 1 : goal + 1, gain * 0.85);
      }
    }
  };

  const swingBar = (bar: Bar): void => {
    const t = bar.tick;
    const light = bar.mode === "light";
    if (light) twoFeel(bar, 0.85);
    else walking(bar, 0.9);
    const list = bar.chords.length > 1 ? SPLIT_COMPING : light ? LIGHT_COMPING : COMPING;
    // Jamais deux fois de suite le même rythme.
    let k = Math.floor(pick(bar.index, 1) * list.length);
    const before = Math.floor(pick(bar.index - 1, 1) * list.length);
    if (k === before) k = (k + 1) % list.length;
    for (const [at, long] of list[k]!) {
      const hand = pianoAt(at >= 160 ? t + measureTicks : t + at);
      strum("piano", t + at, long, hand, (light ? 0.42 : 0.5) * (at % 48 ? 1.08 : 0.9), 0.004);
    }
    for (const b of [0, 1, 2, 3]) hit("kick", t + b * beat, b === 0 ? 0.22 : 0.15);
    hit("foot", t + beat, 0.5);
    hit("foot", t + 3 * beat, 0.5);
    if (light) {
      for (const b of [0, 2]) hit("sweep", t + b * beat, 0.34);
      for (const b of [1, 3]) hit("brush", t + b * beat, 0.46);
      hit("brush", t + (bar.index % 2 ? 72 : 168), 0.24);
    } else {
      for (const [at, g] of [[0, 0.44], [48, 0.56], [72, 0.3], [96, 0.42], [144, 0.56], [168, 0.32]] as const)
        if (at !== 72 || pick(bar.index, 5) > 0.2) hit("ride", t + at, g);
      const ghosts = [[120], [72, 168], [168], [24, 120], [32, 176]][Math.floor(pick(bar.index, 9) * 5)]!;
      for (const g of ghosts) hit("brush", t + g, bar.mode === "shout" ? 0.42 : 0.3);
      if (bar.mode === "shout") for (const b of [1, 3]) hit("snare", t + b * beat, 0.16);
    }
  };

  const paradeBar = (bar: Bar): void => {
    const t = bar.tick;
    const shout = bar.mode === "shout";
    const light = bar.mode === "light";
    if (shout) walking(bar, 0.92);
    else twoFeel(bar, 0.95);
    for (const b of [1, 3]) {
      // Une mesure sur deux, le dernier accord répond un renversement plus haut.
      const { chord } = chordAt(t + b * beat);
      const hand = b === 3 && bar.index % 2 ? voice(chord, colours(chord, undefined, false), 64, 82, []) : pianoAt(t + b * beat);
      strum("piano", t + b * beat, 26, hand, light ? 0.36 : 0.44, 0.003);
    }
    if (!light) for (const b of [0, 1, 2, 3]) strum("banjo", t + b * beat, 30, banjoAt(t + b * beat), b % 2 ? 0.46 : 0.32, 0.007);
    if (shout && bar.index % 2) strum("banjo", t + 168, 14, banjoAt(t + 168), 0.24, 0.006);
    streetBeat(bar, shout ? 1 : light ? 0.5 : 0.75);
    if (shout) for (const [at, g] of [[0, 0.3], [48, 0.42], [72, 0.24], [96, 0.3], [144, 0.42], [168, 0.24]] as const) hit("ride", t + at, g);
    else for (const [at, g] of [[0, 0.24], [48, 0.32], [72, 0.17], [96, 0.24], [144, 0.32], [168, 0.17]] as const) hit("wood", t + at, light ? g * 0.6 : g);
  };
  /** Marche de La Nouvelle-Orléans sur deux mesures : grosse caisse qui anticipe, caisse claire serrée. */
  const streetBeat = (bar: Bar, level: number): void => {
    const t = bar.tick;
    const answer = bar.index % 2 === 1;
    hit("kick", t, 0.7 * level);
    hit("kick", t + 96, (answer ? 0.35 : 0.6) * level);
    if (answer) hit("kick", t + 168, 0.72 * level);
    for (const [at, g] of answer
      ? ([[24, 0.14], [48, 0.4], [72, 0.2], [96, 0.16], [120, 0.34], [144, 0.44]] as const)
      : ([[24, 0.14], [48, 0.42], [72, 0.18], [120, 0.16], [168, 0.24]] as const)) hit("snare", t + at, g * level);
    hit("press", t + (answer ? 0 : 144), 0.3 * level);
    hit("foot", t + 48, 0.35 * level);
    hit("foot", t + 144, 0.35 * level);
  };

  const ragBar = (bar: Bar): void => {
    const t = bar.tick;
    const eighth = TICKS / 2;
    if (!song.leftHand)
      for (let e = 0; e < measureTicks / eighth; e++) {
        const at = t + e * eighth;
        const { chord } = chordAt(at);
        if (e % 2) strum("piano", at, 20, voice(chord, colours(chord, undefined, false), 50, 66, []), 0.42);
        else {
          const low = nearest(e % 4 ? (chord.root + chord.intervals[2]!) % 12 : chord.bass, 36, 31, 46);
          strum("piano", at, 22, [low, low + 12], 0.5);
        }
      }
    const g = bar.mode === "light" ? 0.7 : 1;
    hit("kick", t, 0.3 * g);
    hit("kick", t + TICKS, 0.22 * g);
    hit("brush", t + eighth, 0.34 * g);
    hit("brush", t + TICKS + eighth, 0.38 * g);
    if (bar.mode === "shout") {
      for (const at of [0, 24, 36, 60, 72]) hit("wood", t + at, at === 36 ? 0.26 : 0.17);
      hit("foot", t + eighth, 0.25);
      hit("foot", t + TICKS + eighth, 0.25);
    }
  };

  const fills: Record<typeof song.style, (t: number, i: number) => void> = {
    "nouvelle-orleans": (t) => {
      hit("press", t + 96, 0.5);
      for (const [at, g] of [[144, 0.5], [160, 0.36], [176, 0.44]] as const) hit("snare", t + at, g);
    },
    swing: (t, i) => {
      const at = pick(i, 21) > 0.5 ? [120, 144, 160, 176] : [112, 128, 144, 168];
      at.forEach((x, k) => hit(k === 3 ? "snare" : "brush", t + x, 0.38 + k * 0.05));
    },
    ragtime: (t) => {
      for (const [at, g] of [[48, 0.3], [60, 0.2], [72, 0.34], [84, 0.26]] as const) hit("snare", t + at, g * 0.8);
    },
  };

  const tutti = (tick: number, ticks: number, gain: number): void => {
    const { chord } = chordAt(tick);
    bass(tick, ticks, nearest(chord.bass, bassFrom), gain);
    strum("piano", tick, ticks, pianoAt(tick), gain * 0.62, 0.003);
    if (song.style === "nouvelle-orleans") strum("banjo", tick, ticks, banjoAt(tick), gain * 0.5, 0.007);
    hit("kick", tick, 0.6 * gain);
  };

  /** Fin composée : le sax tient sa note, l'orchestre signe. */
  const ending = (bar: Bar): void => {
    const t = bar.tick;
    if (song.style === "ragtime") {
      if (!song.leftHand) tutti(t, 40, 0.9);
      hit("kick", t, 0.4);
      hit("kick", t + TICKS, 0.5);
      hit("choke", t + TICKS, 0.4);
      return;
    }
    const chord = chordAt(t).chord;
    const root = nearest(chord.root, bassFrom);
    if (jazz) {
      tutti(t, 170, 0.8);
      hit("crash", t, 0.34);
      // Trois petites notes dans l'aigu, puis la basse referme.
      const high = voice(chord, [0, 4, 9], 74, 86, []);
      for (const at of [72, 96, 120]) strum("piano", t + at, 14, high, 0.26);
      bass(t + 144, 44, root, 0.8);
      hit("kick", t + 144, 0.4);
      hit("ride", t + 144, 0.3);
    } else {
      tutti(t, 40, 1);
      hit("crash", t, 0.4);
      hit("press", t + 48, 0.45);
      hit("press", t + 80, 0.55);
      hit("snare", t + 120, 0.5);
      tutti(t + 144, 18, 1.05);
      hit("choke", t + 144, 0.5);
      hit("snare", t + 144, 0.5);
    }
  };

  let previous: Mode | undefined;
  for (const bar of bars) {
    const t = bar.tick;
    const playing = bar.mode === "groove" || bar.mode === "light" || bar.mode === "shout";
    if (playing) {
      if (song.style === "swing") swingBar(bar);
      else if (song.style === "ragtime") ragBar(bar);
      else paradeBar(bar);
      if (bar.mode === "shout" && previous !== "shout" && song.style !== "ragtime") hit("crash", t, 0.34);
    } else if (bar.mode === "drums") {
      if (song.style === "nouvelle-orleans") streetBeat(bar, 1);
      else for (let b = 0; b < song.beats; b++) hit(b % 2 ? "foot" : "ride", t + b * beat, 0.45);
    } else if (bar.mode === "break") {
      tutti(t, 24, 0.95);
      hit("choke", t, 0.35);
    } else if (bar.mode === "stop") {
      for (let b = 0; b < song.beats; b += 2) {
        tutti(t + b * beat, 20, 0.85);
        hit("snare", t + b * beat, 0.25);
      }
    } else if (bar.mode === "end") ending(bar);
    if (bar.fill) fills[song.style](t, bar.index);
    previous = bar.mode;
  }

  if (song.leftHand)
    for (const n of parsePart(song.leftHand, measureTicks)) {
      const [first, second] = n.midis;
      // Basse : note seule, octave, ou accord posé dans le grave.
      const low = second === undefined || second - first! === 12 || first! < 47;
      // Les basses résonnent un peu, les accords du contretemps restent courts.
      strum("piano", n.tick, n.ticks * (low ? 0.95 : 0.8), n.midis, low ? 0.66 : 0.5, 0.002);
      if (low && n.ticks >= 24) note("bass", n.tick, n.ticks * 0.9, nearest(first! % 12, 36), 0.62);
    }
  if (song.horns)
    for (const n of parsePart(song.horns, measureTicks)) strum("horn", n.tick, n.ticks * 0.94, n.midis, 0.5);

  return events.sort((a, b) => a.tick - b.tick);
}
