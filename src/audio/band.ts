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
import { instrumentOf } from "../core/instruments";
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

/** Notes d'un accord dans les styles d'aujourd'hui : septième et neuvième toujours présentes, rien qui frotte. */
export function modern(chord: Chord): number[] {
  const [, third, fifth, seventh] = chord.intervals;
  if (seventh === undefined) return [0, third!, fifth!, 14];
  return [third!, seventh === 10 && third === 4 ? 9 : fifth!, seventh, 14];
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
  // Pas la place avec la tierce ou la septième en bas : n'importe quelle note de l'accord fait la basse de la main.
  return best.length || !rootless ? best : voice(chord, notes, low, high, previous);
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

/** Durée, en secondes, à partir de laquelle une note du sax est « tenue » : l'accord s'écarte alors devant elle. */
const HELD = 0.55;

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
const WALTZ_COMPING: readonly (readonly Hit[])[] = [[[0, 90]], [[48, 20], [96, 20]], [[24, 70]], [[72, 60]], [[0, 30], [72, 40]]];
/** Cinq temps : le piano appuie sur le quatre, ou l'annonce. */
const FIVE_COMPING: readonly (readonly Hit[])[] = [[[0, 40], [144, 70]], [[72, 20], [144, 40], [216, 20]], [[24, 20], [96, 20], [168, 60]], [[0, 20], [120, 90]]];
const LIGHT_COMPING: readonly (readonly Hit[])[] = [[[72, 90]], [[0, 80], [120, 40]], [[48, 90]], [[24, 14], [72, 70]]];

/** Joué lentement, un silence plus long que ça ne danse plus : c'est un trou. */
const HOLE = TICKS;

/**
 * L'accompagnement d'un joueur qu'on attend : la version légère du morceau d'un bout à l'autre, sans les arrêts de l'orchestre, qui
 * laisseraient un débutant seul, et sans batterie : elle ne sait pas attendre. Les cuivres se taisent aussi, l'air est au joueur.
 * Plutôt que de laisser un trou, chacun tient sa note jusqu'à la suivante, ou jusqu'au changement d'accord.
 */
export function accompany(score: Score): NoteEvent[] {
  const { horns: _, ...song } = score.song;
  const ends = !song.arrangement || cells(song.arrangement).at(-1)!.startsWith("end");
  const arrangement = score.measures.map((_, i) => (ends && i === score.measures.length - 1 ? "end" : "light")).join(" | ");
  const notes = arrange({ ...score, song: { ...song, arrangement } }).filter((e) => e.part !== "drums");
  const changes = score.chords.filter((c, i) => c.symbol !== score.chords[i - 1]?.symbol).map((c) => c.tick);
  return notes.map((e, i) => {
    const end = e.tick + e.ticks;
    let next = i + 1;
    while (next < notes.length && (notes[next]!.part !== e.part || notes[next]!.tick === e.tick)) next++;
    const again = notes[next]?.tick ?? score.ticks;
    const change = changes.find((tick) => tick >= end) ?? score.ticks;
    return again - end > HOLE ? { ...e, ticks: Math.min(again, change) - e.tick } : e;
  });
}

export function arrange(score: Score): BandEvent[] {
  const { song } = score;
  const events: BandEvent[] = [];
  const bars = readBars(score);
  const beat = (TICKS * 4) / song.beatUnit;
  const measureTicks = score.measures[0]!.ticks;
  const jazz = song.style === "swing" || song.style === "manouche" || song.style === "bossa";

  /** Soul et ballades lentes ont peu de notes : chacune se joue un peu plus fort. */
  const lift = song.style === "soul" || (song.style === "swing" && song.bpm < 80) ? 1.3 : 1;
  const note = (part: Part, tick: number, ticks: number, midi: number, gain: number, delay = 0): void => {
    // Micro-écarts de force : 6 % au plus, toujours les mêmes.
    events.push({ part, tick, ticks, midi, gain: gain * lift * (0.94 + 0.12 * pick(tick, midi)), delay });
  };
  const hit = (drum: Drum, tick: number, gain: number, delay = 0): void => {
    events.push({ part: "drums", drum, tick, gain: gain * lift * (0.92 + 0.16 * pick(tick, drum.length * 7)), delay });
  };
  /** Des notes écrites, jouées telles quelles. */
  const written = (part: Part, tick: number, ticks: number, midis: readonly number[], gain: number, spread = 0): void =>
    midis.forEach((m, i) => note(part, tick, ticks, m, gain, i * spread));

  /** Accord joué à un tic donné, et celui d'après. */
  const flat = bars.flatMap((b) => b.chords);
  // Sans fin écrite, la grille tourne en boucle : la dernière mesure mène à la première.
  const loops = bars.at(-1)!.mode !== "end";
  const chordAt = (tick: number): { chord: Chord; next: Chord } => {
    const i = loops && tick >= score.ticks ? 0 : Math.max(0, flat.findLastIndex((c) => c.tick <= tick));
    return { chord: flat[i]!.chord, next: (flat[i + 1] ?? flat[loops ? 0 : i]!).chord };
  };

  const { transposition } = instrumentOf(song);
  const held = score.notes.filter((n) => (n.ticks / TICKS) * (60 / song.bpm) >= HELD).map((n) => ({ from: n.tick, to: n.tick + n.ticks, midi: n.midi + transposition }));
  /** Un accord qui laisse la place au soliste : la voisine d'un demi-ton d'une note tenue devient cette note, ou se tait. */
  const strum = (part: Part, tick: number, ticks: number, midis: readonly number[], gain: number, spread = 0): void => {
    const end = tick + ticks;
    const { chord } = chordAt(end - 1);
    const sung = held.filter((n) => Math.min(end, n.to) - Math.max(tick, n.from) >= Math.min(ticks, TICKS / 2));
    const above = (n: number, m: number): number => (((n - m) % 12) + 12) % 12;
    const rubs = (n: number, m: number): boolean => {
      const [degree, neighbour] = [above(n, chord.root), above(m, chord.root)];
      // La tierce majeure reste sous une note bleue : c'est le son du blues.
      if (degree === 3 && neighbour === 4) return false;
      // Une note de l'accord supporte ses couleurs (neuvième, treizième), sauf collées à elle.
      if (chord.intervals.some((i) => i % 12 === degree)) return [1, 13].includes(Math.abs(n - m));
      return [1, 11].includes(above(n, m));
    };
    const moved = midis.flatMap((m) => {
      const rub = sung.find((n) => rubs(n.midi, m));
      if (!rub) return [m];
      const to = above(rub.midi, m) === 1 ? m + 1 : m - 1;
      return sung.some((n) => rubs(n.midi, to)) ? [] : [to];
    });
    written(part, tick, ticks, [...new Set(moved)], gain, spread);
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
  /** Une mesure sur deux, quand les mêmes accords reviennent d'une mesure à l'autre : la basse doit alors changer. */
  const again = (bar: Bar): boolean => {
    const before = bars[bar.index - 1];
    return bar.index % 2 === 1 && bar.chords.length > 1 && before?.chords.length === bar.chords.length
      && bar.chords.every((c, i) => c.chord.root === before.chords[i]!.chord.root && c.chord.bass === before.chords[i]!.chord.bass);
  };
  const walking = (bar: Bar, gain: number): void => {
    const other = again(bar);
    for (const c of bar.chords) {
      const { next } = chordAt(c.tick);
      const before = flat[flat.findIndex((x) => x.tick === c.tick) - 1]?.chord;
      const beats = Math.round(c.ticks / beat);
      const same = before !== undefined && before.root === c.chord.root && before.bass === c.chord.bass && c.chord.bass === c.chord.root;
      const line = walk(c.chord, beats, next, bassFrom, c.tick, (same && beats > 2 && previous === bar.mode) || (other && c.chord.bass === c.chord.root));
      line.forEach((m, i) => bass(c.tick + i * beat, beat * 0.95, m, gain * (i % 2 ? 1 : 0.94)));
      // De temps en temps, un rebond avant le temps : la basse danse.
      if (beats > 2 && pick(c.tick, 99) > 0.7) note("bass", c.tick + beat * 1.5, beat * 0.3, line[1]!, gain * 0.4);
    }
  };
  const twoFeel = (bar: Bar, gain: number): void => {
    for (const c of bar.chords) {
      const near = nearest(c.chord.bass, bassFrom);
      const root = !again(bar) ? near : near + 12 <= BASS_HIGH ? near + 12 : near - 12 >= BASS_LOW ? near - 12 : near;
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

  /** Valse jazz : basse en noires, ou une ronde quand c'est léger ; la cymbale fait « tching, tching-a-ding ». */
  const waltzBar = (bar: Bar): void => {
    const t = bar.tick;
    const light = bar.mode === "light";
    if (light) for (const c of bar.chords) bass(c.tick, c.ticks * 0.9, nearest(c.chord.bass, bassFrom), 0.85);
    else walking(bar, 0.88);
    let k = Math.floor(pick(bar.index, 1) * WALTZ_COMPING.length);
    if (k === Math.floor(pick(bar.index - 1, 1) * WALTZ_COMPING.length)) k = (k + 1) % WALTZ_COMPING.length;
    for (const [at, long] of bar.chords.length > 1 ? WALTZ_COMPING[4]! : WALTZ_COMPING[k]!) strum("piano", t + at, long, pianoAt(t + at), light ? 0.42 : 0.5, 0.004);
    hit("kick", t, 0.24);
    hit("foot", t + beat, 0.45);
    if (light) {
      hit("sweep", t, 0.34);
      for (const b of [1, 2]) hit("brush", t + b * beat, 0.36);
    } else {
      for (const [at, g] of [[0, 0.5], [48, 0.44], [72, 0.28], [96, 0.42]] as const) hit("ride", t + at, g);
      hit("brush", t + (bar.index % 2 ? 72 : 120), 0.3);
      if (bar.mode === "shout") hit("snare", t + 96, 0.16);
    }
  };

  /** Jazz à cinq temps, comptés trois puis deux : la basse et la grosse caisse posent le un et le quatre. */
  const fiveBar = (bar: Bar): void => {
    const t = bar.tick;
    const light = bar.mode === "light";
    const fourth = t + 3 * beat;
    if (light) {
      const [root, second] = [chordAt(t).chord, chordAt(fourth).chord];
      const low = nearest(root.bass, bassFrom);
      bass(t, beat * 2.7, low, 0.85);
      // Même accord : la quinte répond.
      bass(fourth, beat * 1.7, second === root ? nearest((root.root + root.intervals[2]!) % 12, low) : nearest(second.bass, low), 0.8);
    } else walking(bar, 0.88);
    let k = Math.floor(pick(bar.index, 1) * FIVE_COMPING.length);
    if (k === Math.floor(pick(bar.index - 1, 1) * FIVE_COMPING.length)) k = (k + 1) % FIVE_COMPING.length;
    for (const [at, long] of light ? FIVE_COMPING[0]! : FIVE_COMPING[k]!) strum("piano", t + at, long, pianoAt(t + at), light ? 0.42 : 0.5, 0.004);
    hit("kick", t, 0.26);
    hit("kick", fourth, 0.22);
    for (const b of [1, 4]) hit("foot", t + b * beat, 0.45);
    if (light) {
      for (const b of [0, 3]) hit("sweep", t + b * beat, 0.34);
      for (const b of [1, 2, 4]) hit("brush", t + b * beat, 0.38);
      return;
    }
    for (const [at, g] of [[0, 0.5], [48, 0.44], [72, 0.28], [96, 0.42], [144, 0.52], [192, 0.44], [216, 0.28]] as const) hit("ride", t + at, g);
    hit("brush", t + (bar.index % 2 ? 120 : 168), 0.3);
    if (bar.mode === "shout") for (const b of [2, 4]) hit("snare", t + b * beat, 0.16);
  };

  /** Jazz manouche : la « pompe » des guitares fait la batterie, la contrebasse va à deux temps ou marche. */
  const gypsyBar = (bar: Bar): void => {
    const t = bar.tick;
    const shout = bar.mode === "shout";
    const light = bar.mode === "light";
    if (shout) walking(bar, 0.92);
    else twoFeel(bar, 0.95);
    for (const b of [0, 1, 2, 3]) {
      const { chord, next } = chordAt(t + b * beat);
      const hand = voice(chord, colours(chord, next, false), 55, 74, hands.get("guitar") ?? []);
      hands.set("guitar", hand);
      strum("guitar", t + b * beat, b % 2 ? 11 : 26, hand, (b % 2 ? 0.46 : 0.32) * (light ? 0.8 : 1), 0.007);
      // Petit aller-retour du poignet avant les temps forts.
      if (!light && b % 2) strum("guitar", t + b * beat + 32, 8, hand.slice(1), 0.15, 0.004);
      hit("sweep", t + b * beat, b % 2 ? 0.16 : 0.26);
      if (b % 2) hit("brush", t + b * beat, light ? 0.24 : 0.36);
    }
    if (bar.index % 2 || shout)
      for (const [at, long] of LIGHT_COMPING[bar.index % LIGHT_COMPING.length]!) strum("piano", t + at, long * 0.5, pianoAt(t + at), shout ? 0.44 : 0.32, 0.004);
    if (shout) for (const [at, g] of [[0, 0.3], [48, 0.4], [72, 0.2], [96, 0.3], [144, 0.4], [168, 0.2]] as const) hit("ride", t + at, g);
  };

  /** Bossa nova sur deux mesures : basse posée, guitare et piano qui se décalent, baguette sur le cercle. */
  const bossaBar = (bar: Bar): void => {
    const t = bar.tick;
    const odd = bar.index % 2 === 1;
    const full = bar.mode !== "light";
    for (const at of [0, 96]) {
      const { chord } = chordAt(t + at);
      const root = nearest(chord.bass, 36, 29, 45);
      const other = at && bar.chords.length === 1 ? nearest((chord.root + chord.intervals[2]!) % 12, root) : root;
      bass(t + at, beat * 1.4, other, at ? 0.78 : 0.88);
      if (at) {
        // La dernière croche annonce l'accord suivant ; quand l'accord dure, la basse répond à l'octave ou à la quinte.
        const goal = nearest(chordAt(t + measureTicks).chord.bass, other, 29, 45);
        const octave = other + 12 <= 45 ? other + 12 : other - 12 >= 29 ? other - 12 : root;
        bass(t + 168, 20, goal !== root ? goal : pick(bar.index, 13) > 0.5 ? octave : other, 0.52);
      } else bass(t + 72, 20, bar.chords.length === 1 ? nearest((chord.root + chord.intervals[2]!) % 12, root) : other, 0.52);
    }
    for (const [at, long] of odd ? ([[24, 20], [72, 20], [120, 60]] as const) : ([[0, 20], [48, 20], [96, 20], [120, 20], [168, 40]] as const)) {
      const from = at >= 168 ? t + measureTicks : t + at;
      strum("guitar", t + at, long, handAt("guitar", from, 54, 74), full ? 0.3 : 0.26, 0.005);
    }
    for (const [at, long] of odd ? ([[72, 90]] as const) : ([[0, 60], [120, 60]] as const)) strum("piano", t + at, long, pianoAt(t + at), full ? 0.42 : 0.34, 0.006);
    for (const at of odd ? [48, 96] : [0, 72, 144]) hit("rim", t + at, full ? 0.4 : 0.28);
    // Un coup léger de plus, pas à chaque fois ni au même endroit.
    if (full && pick(bar.index, 17) > 0.45) hit("rim", t + (odd ? (pick(bar.index, 19) > 0.5 ? 168 : 144) : 120), 0.2);
    for (const [at, g] of [[0, 0.32], [72, 0.2], [96, 0.3], [168, 0.2]] as const) hit("kick", t + at, g);
    for (let e = 0; e < 8; e++) hit(full ? "hat" : "shaker", t + e * 24, e % 2 ? 0.14 : 0.24);
    if (bar.mode === "shout") {
      pad(bar, 0.4);
      for (let e = 0; e < 8; e++) hit("shaker", t + e * 24, e % 2 ? 0.2 : 0.12);
    }
  };

  const swingBar = (bar: Bar): void => {
    if (song.beats === 3) return waltzBar(bar);
    if (song.beats === 5) return fiveBar(bar);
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
          written("piano", at, 22, [low, low + 12], 0.5);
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

  /** Accord de Rhodes, de guitare ou de cordes ; chacun garde sa main près de l'accord d'avant. */
  const hands = new Map<Part, number[]>();
  const handAt = (part: Part, tick: number, low: number, high: number): number[] => {
    const { chord } = chordAt(tick);
    const hand = voice(chord, modern(chord), low, high, hands.get(part) ?? [], true);
    hands.set(part, hand);
    return hand;
  };
  const chop = (tick: number, ticks: number, gain: number): void => strum("guitar", tick, ticks, handAt("guitar", tick, 57, 76).slice(1), gain, 0.006);
  /** Nappe : les deux voix du haut, tenues sur chaque accord. */
  const pad = (bar: Bar, gain: number, low = 60): void => {
    for (const c of bar.chords) strum("strings", c.tick, c.ticks, handAt("strings", c.tick, low, low + 21).slice(1), gain);
  };
  const electric = (tick: number, ticks: number, midi: number, gain: number): void => {
    note("ebass", tick, ticks, midi, gain);
    bassFrom = midi;
  };

  /** Soul lente : Rhodes égrené, contrebasse ronde, batterie du bout des doigts. */
  const soulBar = (bar: Bar): void => {
    const t = bar.tick;
    const full = bar.mode !== "light";
    for (const c of bar.chords) {
      const long = c.ticks > 2 * beat;
      const root = nearest(c.chord.bass, bassFrom, 28, 43);
      bass(c.tick, beat * (long ? 1.4 : 1.8), root, 0.9);
      strum("keys", c.tick, c.ticks * 0.95, handAt("keys", c.tick, 50, 71), full ? 0.52 : 0.46, 0.022);
      if (!long) continue;
      const { next } = chordAt(c.tick);
      const fifth = nearest((c.chord.root + c.chord.intervals[2]!) % 12, root);
      if (full) bass(c.tick + 72, 20, root, 0.55);
      bass(c.tick + 96, beat * 1.4, fifth, 0.78);
      const goal = nearest(next.bass, bassFrom, 28, 43);
      if (full) bass(c.tick + 168, 22, goal > bassFrom ? goal - 2 : goal + 2, 0.6);
      // Le Rhodes répond tout en haut, pas à chaque fois.
      const hand = hands.get("keys")!;
      if (pick(bar.index, 41) > 0.45) [[108, 2], [132, 3]].forEach(([at, k]) => strum("keys", c.tick + at!, 40, [hand[k!]! + 12], 0.24));
      else strum("keys", c.tick + 120, 60, [hand[3]!], 0.3);
    }
    if (bar.index < 2 && !full) { hit("hat", t + 48, 0.2); hit("hat", t + 144, 0.2); return; }
    hit("kick", t, 0.62);
    hit("kick", t + (bar.index % 2 ? 108 : 96), 0.42);
    if (full) hit("kick", t + 168, 0.26);
    for (const at of [48, 144]) hit(bar.mode === "shout" ? "brush" : "rim", t + at, bar.mode === "shout" ? 0.62 : 0.42, 0.012);
    for (let e = 0; e < 8; e++) hit("hat", t + e * 24, e % 2 ? 0.2 : 0.3, 0.004);
    if (full) hit("brush", t + (bar.index % 2 ? 84 : 180), 0.16);
    if (bar.mode === "shout") {
      pad(bar, 0.42);
      for (const at of [36, 132]) chop(t + at, 10, 0.2);
    }
  };

  /** Funk doux sur deux mesures : la basse pose le un, puis danse autour. */
  const funkBar = (bar: Bar): void => {
    const t = bar.tick;
    const odd = bar.index % 2;
    const full = bar.mode !== "light";
    for (const c of bar.chords) {
      const root = nearest(c.chord.bass, 33, 28, 40);
      const seventh = c.chord.intervals[3] === 10 ? 10 : 7;
      const half = c.ticks <= 2 * beat;
      const line: readonly (readonly [number, number, number, number])[] = half
        ? [[0, 30, 0, 0.95], [36, 9, 12, 0.6], [72, 18, 7, 0.7]]
        : odd
          ? [[0, 30, 0, 0.95], [60, 10, 0, 0.55], [84, 9, 12, 0.6], [96, 22, 0, 0.8], [132, 10, seventh, 0.6], [156, 10, 12, 0.6], [168, 20, 7, 0.72]]
          : [[0, 30, 0, 0.95], [36, 9, 12, 0.62], [84, 9, 7, 0.55], [96, 22, 0, 0.8], [156, 10, seventh, 0.6], [180, 10, 12, 0.6]];
      for (const [at, long, up, g] of line) electric(c.tick + at, long, root + up, full ? g : g * 0.85);
      const stabs = half ? [[24, 14]] as const : odd ? [[24, 14], [108, 40]] as const : [[24, 14], [84, 50]] as const;
      for (const [at, long] of stabs) strum("keys", c.tick + at, long, handAt("keys", c.tick, 53, 74), full ? 0.5 : 0.42, 0.004);
    }
    hit("kick", t, 0.7);
    hit("kick", t + (odd ? 60 : 84), 0.4);
    hit("kick", t + 108, 0.55);
    for (const at of [48, 144]) hit(full ? "snare" : "rim", t + at, full ? 0.46 : 0.45);
    for (let e = 0; e < 16; e++) if (e % 2 === 0 || full) hit("hat", t + e * 12, [0.36, 0.13, 0.26, 0.15][e % 4]!);
    if (full) {
      hit("brush", t + (odd ? 84 : 108), 0.2);
      hit("brush", t + 180, 0.16);
      if (odd) hit("open", t + 168, 0.26);
      for (const at of odd ? [36, 60, 132, 156] : [36, 84, 132, 180]) chop(t + at, 8, 0.3);
    }
    if (bar.mode === "shout") {
      pad(bar, 0.4);
      for (let e = 0; e < 8; e++) hit("shaker", t + e * 24 + 12, 0.24);
    }
  };

  /** Disco-house : grosse caisse sur chaque temps, charleston ouvert entre les temps, basse en octaves. */
  const houseBar = (bar: Bar): void => {
    const t = bar.tick;
    const full = bar.mode !== "light";
    const shout = bar.mode === "shout";
    const root = (tick: number): number => nearest(chordAt(tick).chord.bass, 34, 28, 40);
    const goal = root(t + measureTicks);
    if (full)
      for (let b = 0; b < 4; b++) {
        electric(t + b * beat, 18, root(t + b * beat), 0.85);
        electric(t + b * beat + 24, 16, b === 3 ? (goal > root(t + 144) ? goal - 1 : goal + 2) : root(t + b * beat) + 12, 0.66);
      }
    else for (const [at, long] of [[0, 60], [72, 20], [108, 60]] as const) electric(t + at, long, root(t + at), 0.8);
    for (const [at, long] of full ? ([[0, 24], [36, 24], [72, 40], [132, 40]] as const) : ([[0, 60], [72, 90]] as const))
      strum("keys", t + at, long, handAt("keys", t + at, 53, 74), full ? 0.44 : 0.42, 0.003);
    for (let b = 0; b < 4; b++) {
      hit("kick", t + b * beat, full ? 0.72 : 0.6);
      hit("open", t + b * beat + 24, full ? 0.34 : 0.2);
    }
    for (const at of [48, 144]) { hit("snare", t + at, full ? 0.36 : 0.16); hit("rim", t + at, 0.3); }
    for (let e = 0; e < 16; e++) if (full) hit("shaker", t + e * 12, [0.2, 0.12, 0.28, 0.14][e % 4]!);
    if (full) for (const at of [24, 60, 120, 156]) chop(t + at, 8, shout ? 0.34 : 0.26);
    if (shout || bar.mode === "light") pad(bar, shout ? 0.5 : 0.3, shout ? 65 : 58);
  };
  const isModern = song.style === "soul" || song.style === "funk" || song.style === "house";

  const fills: Record<typeof song.style, (t: number, i: number) => void> = {
    "nouvelle-orleans": (t) => {
      hit("press", t + 96, 0.5);
      for (const [at, g] of [[144, 0.5], [160, 0.36], [176, 0.44]] as const) hit("snare", t + at, g);
    },
    manouche: (t) => {
      for (const [at, g] of [[144, 0.36], [160, 0.3], [176, 0.42]] as const) hit("brush", t + at, g);
    },
    bossa: (t) => {
      for (const [at, g] of [[120, 0.26], [144, 0.34], [168, 0.4]] as const) hit("tom", t + at, g);
    },
    swing: (tick, i) => {
      const t = tick - (4 - song.beats) * beat;
      const at = pick(i, 21) > 0.5 ? [120, 144, 160, 176] : [112, 128, 144, 168];
      at.forEach((x, k) => hit(k === 3 ? "snare" : "brush", t + x, 0.38 + k * 0.05));
    },
    ragtime: (t) => {
      for (const [at, g] of [[48, 0.3], [60, 0.2], [72, 0.34], [84, 0.26]] as const) hit("snare", t + at, g * 0.8);
    },
    soul: (t) => {
      for (const [at, g] of [[156, 0.3], [168, 0.4], [180, 0.34]] as const) hit("brush", t + at, g);
    },
    funk: (t) => {
      for (const [at, g] of [[156, 0.26], [168, 0.36], [180, 0.42]] as const) hit("snare", t + at, g);
      hit("tom", t + 132, 0.36);
    },
    house: (t) => {
      for (const [at, g] of [[96, 0.16], [120, 0.2], [144, 0.26], [156, 0.24], [168, 0.34], [180, 0.4]] as const) hit("snare", t + at, g);
    },
  };

  const tutti = (tick: number, ticks: number, gain: number): void => {
    const { chord } = chordAt(tick);
    if (isModern) {
      note(song.style === "soul" ? "bass" : "ebass", tick, ticks, nearest(chord.bass, 34, 28, 40), gain * 0.9);
      strum("keys", tick, ticks, handAt("keys", tick, 52, 73), gain * 0.55, song.style === "soul" ? 0.03 : 0.006);
      hit("kick", tick, 0.65 * gain);
      return;
    }
    bass(tick, ticks, nearest(chord.bass, bassFrom), gain);
    strum("piano", tick, ticks, pianoAt(tick), gain * 0.62, 0.003);
    if (song.style === "nouvelle-orleans") strum("banjo", tick, ticks, banjoAt(tick), gain * 0.5, 0.007);
    hit("kick", tick, 0.6 * gain);
  };

  /** Fin composée : le sax tient sa note, l'orchestre signe. */
  const ending = (bar: Bar): void => {
    const t = bar.tick;
    if (isModern) {
      // Un dernier accord qu'on laisse sonner.
      tutti(t, measureTicks, 0.95);
      pad(bar, 0.4);
      hit("crash", t, song.style === "soul" ? 0.14 : 0.3);
      strum("keys", t + 96, 90, [handAt("keys", t, 52, 73)[3]! + 12], 0.26);
      return;
    }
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
      // Des petites notes dans l'aigu, puis la basse referme au dernier temps.
      const last = t + measureTicks - beat;
      const high = voice(chord, [0, 4, 9], 74, 86, []);
      for (const at of [72, 48, 24]) if (last - at > t + beat) strum("piano", last - at, 14, high, 0.26);
      bass(last, 44, root, 0.8);
      hit("kick", last, 0.4);
      hit("ride", last, 0.3);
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
      else if (song.style === "manouche") gypsyBar(bar);
      else if (song.style === "bossa") bossaBar(bar);
      else if (song.style === "ragtime") ragBar(bar);
      else if (song.style === "soul") soulBar(bar);
      else if (song.style === "funk") funkBar(bar);
      else if (song.style === "house") houseBar(bar);
      else paradeBar(bar);
      if (bar.mode === "shout" && previous !== "shout" && song.style !== "ragtime") hit("crash", t, song.style === "soul" ? 0.12 : 0.34);
    } else if (bar.mode === "drums") {
      if (song.style === "nouvelle-orleans") streetBeat(bar, 1);
      else if (song.style === "house") for (let b = 0; b < 4; b++) {
        hit("kick", t + b * beat, 0.66);
        hit(bar.index ? "open" : "hat", t + b * beat + 24, 0.3);
        if (bar.index && b % 2) hit("rim", t + b * beat, 0.36);
      }
      else for (let b = 0; b < song.beats; b++) hit(b % 2 ? "foot" : "ride", t + b * beat, 0.45);
    } else if (bar.mode === "break") {
      tutti(t, 24, 0.95);
      if (!isModern) hit("choke", t, 0.35);
    } else if (bar.mode === "stop") {
      for (let b = 0; b < song.beats; b += song.beats === 5 ? 3 : 2) {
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
      written("piano", n.tick, n.ticks * (low ? 0.95 : 0.8), n.midis, low ? 0.66 : 0.5, 0.002);
      if (low && n.ticks >= 24) note("bass", n.tick, n.ticks * 0.9, nearest(first! % 12, 36), 0.62);
    }
  if (song.horns)
    for (const n of parsePart(song.horns, measureTicks)) written("horn", n.tick, n.ticks * 0.94, n.midis, 0.5);

  return events.sort((a, b) => a.tick - b.tick);
}
