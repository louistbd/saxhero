/**
 * Lecture d'un fichier MIDI. Il dit quelles touches s'enfoncent et quand, pas ce qu'on lirait sur une partition : la mélodie,
 * l'armure et les figures se retrouvent ici. Ses hauteurs sont celles qu'on entend, quel que soit l'instrument.
 */
import { listIn, SheetError, tooManyNotes, type Sheet, type SheetNote } from "./musicxml";
import { TICKS } from "./notation";
import { findKey, type HeardNote } from "./harmony";
import { namePitch } from "./spelling";
import { writeDown } from "./transcribe";

// ── Le fichier ────────────────────────────────────────────────────────────────────────────────────────────────

/** Une touche enfoncée puis relâchée, en tics du jeu. */
interface Key {
  readonly midi: number;
  readonly tick: number;
  readonly ticks: number;
  readonly velocity: number;
}
interface Voice {
  readonly name: string;
  readonly keys: Key[];
  /** Instrument General MIDI. */
  program: number;
}
interface Meter { readonly tick: number; readonly beats: number; readonly beatType: number }
interface Contents {
  title: string;
  voices: Voice[];
  /** Attaques de la batterie. */
  drums: number[];
  tempos: { tick: number; bpm: number }[];
  meters: Meter[];
  key: { fifths: number; minor: boolean } | undefined;
  marks: { tick: number; name: string }[];
  /** Le fichier s'arrête au milieu de quelque chose. */
  cut: boolean;
  /** Combien de notes, batterie comprise. */
  notes: number;
}
const DRUMS = 9;
/** Mesures et notes : au-delà, le fichier est abîmé, ou ce n'est pas un morceau. */
const LONGEST = 1000;
const MOST_NOTES = 100_000;

/** Un titre ou un repère n'a pas besoin de plus d'octets. */
const LONGEST_TEXT = 200;
/** Les vieux logiciels écrivent en Latin-1, les récents en UTF-8. */
function textOf(data: Uint8Array): string {
  const bytes = data.subarray(0, LONGEST_TEXT);
  const clean = (s: string): string => s.replace(/[\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  try { return clean(decodeURIComponent([...bytes].map((b) => `%${b.toString(16).padStart(2, "0")}`).join(""))); } catch { return clean(String.fromCharCode(...bytes)); }
}

function contentsOf(bytes: Uint8Array): Contents {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const found: Contents = { title: "", voices: [], drums: [], tempos: [], meters: [], key: undefined, marks: [], cut: false, notes: 0 };
  // Un fichier .rmi range le MIDI dans une enveloppe : on cherche son en-tête.
  let at = bytes.findIndex((_, i) => bytes[i] === 0x4d && bytes[i + 1] === 0x54 && bytes[i + 2] === 0x68 && bytes[i + 3] === 0x64);
  if (at < 0 || at + 14 > bytes.length) throw new SheetError("Ce fichier MIDI est abîmé.");
  const division = view.getUint16(at + 12);
  // Soit des tics par noire, soit des images par seconde : dans ce cas, une noire vaut une demi-seconde.
  const quarter = division & 0x8000 ? ((256 - (division >> 8)) * (division & 0xff)) / 2 : division;
  const scale = TICKS / (quarter || 480);
  at += 8 + view.getUint32(at + 4);
  for (let track = 0; at + 8 <= bytes.length; track++) {
    const length = view.getUint32(at + 4);
    if (view.getUint32(at) === 0x4d54726b) readTrack(bytes, at + 8, Math.min(bytes.length, at + 8 + length), scale, track, found);
    if (at + 8 + length > bytes.length) found.cut = true;
    at += 8 + length;
  }
  return found;
}

function readTrack(bytes: Uint8Array, from: number, end: number, scale: number, track: number, found: Contents): void {
  let at = from;
  let now = 0;
  let name = "";
  /** Dernier ordre reçu : il se sous-entend quand il se répète. */
  let running = 0;
  const programs = new Map<number, number>();
  const voices = new Map<number, Voice>();
  const held = new Map<number, { tick: number; velocity: number }>();
  const byte = (): number => {
    if (at >= end) throw new RangeError("fin de piste");
    return bytes[at++]!;
  };
  const number = (): number => {
    let n = 0;
    for (let i = 0; i < 4; i++) { const b = byte(); n = (n << 7) | (b & 0x7f); if (b < 0x80) break; }
    return n;
  };
  const release = (channel: number, midi: number): void => {
    const key = held.get(channel * 128 + midi);
    if (!key) return;
    held.delete(channel * 128 + midi);
    if (++found.notes > MOST_NOTES) throw tooManyNotes(MOST_NOTES);
    if (now > key.tick) voices.get(channel)!.keys.push({ midi, tick: key.tick * scale, ticks: (now - key.tick) * scale, velocity: key.velocity });
  };
  const readMeta = (type: number, data: Uint8Array): void => {
    const tick = now * scale;
    if (type === 3) { name ||= textOf(data); if (track === 0) found.title = name; }
    if (type === 6) { const mark = textOf(data); if (/\p{L}/u.test(mark) && mark.length <= 24) found.marks.push({ tick, name: mark }); }
    if (type === 0x51 && data.length >= 3) { const micros = (data[0]! << 16) | (data[1]! << 8) | data[2]!; if (micros > 0) found.tempos.push({ tick, bpm: 60e6 / micros }); }
    if (type === 0x58 && data.length >= 2 && data[0]! > 0 && data[0]! <= 32 && data[1]! <= 4) found.meters.push({ tick, beats: data[0]!, beatType: 2 ** data[1]! });
    if (type === 0x59 && data.length >= 2) found.key ??= { fifths: (data[0]! << 24) >> 24, minor: data[1] === 1 };
  };
  try {
    for (;;) {
      now += number();
      const first = byte();
      if (first === 0xff) {
        const type = byte();
        const length = number();
        if (type === 0x2f) break;
        readMeta(type, bytes.subarray(at, Math.min(end, at + length)));
        at += length;
      } else if (first === 0xf0 || first === 0xf7) at += number();
      else {
        if (first >= 0x80) running = first; else at--;
        const [order, channel] = [running & 0xf0, running & 0x0f];
        const one = byte() & 0x7f;
        if (order === 0xc0) { programs.set(channel, one); continue; }
        if (order === 0xd0) continue;
        const two = byte() & 0x7f;
        if (order !== 0x80 && order !== 0x90) continue;
        const struck = order === 0x90 && two > 0;
        if (channel === DRUMS) { if (struck && ++found.notes <= MOST_NOTES) found.drums.push(now * scale); continue; }
        release(channel, one);
        if (!struck) continue;
        if (!voices.has(channel)) voices.set(channel, { name: "", keys: [], program: programs.get(channel) ?? 0 });
        held.set(channel * 128 + one, { tick: now, velocity: two });
      }
    }
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    found.cut = true;
  }
  for (const key of [...held.keys()]) release(Math.floor(key / 128), key % 128);
  // Un nom de piste ne vaut que si elle n'a qu'un instrument.
  const own = voices.size === 1 && /\p{L}/u.test(name) && !/^(track|piste|untitled|staff|sans titre)\W*\d*$/i.test(name) ? name.slice(0, 30) : "";
  for (const v of voices.values()) if (v.keys.length > 0) found.voices.push({ ...v, name: own || instrumentName(v.program) });
}

const FAMILIES = ["Piano", "Vibraphone", "Orgue", "Guitare", "Basse", "Cordes", "Chœur", "Cuivres", "Anches", "Flûte", "Synthé", "Nappe", "Synthé", "Cordes pincées", "Percussions", "Bruitage"] as const;
const NAMES: Readonly<Record<number, string>> = {
  6: "Clavecin", 21: "Accordéon", 22: "Harmonica", 40: "Violon", 41: "Alto", 42: "Violoncelle", 43: "Contrebasse", 46: "Harpe", 48: "Cordes", 49: "Cordes", 50: "Cordes", 51: "Cordes",
  56: "Trompette", 57: "Trombone", 58: "Tuba", 59: "Trompette bouchée", 60: "Cor", 64: "Sax soprano", 65: "Sax alto", 66: "Sax ténor", 67: "Sax baryton",
  68: "Hautbois", 69: "Cor anglais", 70: "Basson", 71: "Clarinette", 105: "Banjo",
};
const instrumentName = (program: number): string => NAMES[program] ?? FAMILIES[program >> 3]!;

// ── Les mesures ───────────────────────────────────────────────────────────────────────────────────────────────

interface Layout { readonly main: Meter; readonly pickup: number; place(tick: number): number }

/** Une seule longueur de mesure pour tout le morceau : une mesure plus courte se complète avec du silence, une petite mesure au début est une levée. */
function layOut(meters: readonly Meter[], end: number): Layout {
  const first: Meter = { tick: 0, beats: 4, beatType: 4 };
  const sorted = [...(meters.some((m) => m.tick <= 0) ? [] : [first]), ...meters].sort((a, b) => a.tick - b.tick);
  // Deux chiffrages au même endroit : le dernier écrit compte.
  const spans = sorted.filter((m, i) => sorted[i + 1]?.tick !== m.tick && m.tick < end).map((m, i, all) => ({ ...m, ticks: (all[i + 1]?.tick ?? end) - m.tick }));
  const times = new Map<string, number>();
  const time = (m: Meter): number => times.get(`${m.beats}/${m.beatType}`)!;
  for (const s of spans) times.set(`${s.beats}/${s.beatType}`, (times.get(`${s.beats}/${s.beatType}`) ?? 0) + s.ticks);
  const main = spans.length > 0 ? spans.reduce((best, m) => (time(m) > time(best) ? m : best)) : { ...first, ticks: 0 };
  const bar = (main.beats * TICKS * 4) / main.beatType;
  const pickup = spans.length > 1 && spans[0]!.ticks < bar - 1 ? spans[0]!.ticks : 0;
  let added = 0;
  const shifts = spans.map((s, i) => {
    const shift = { tick: s.tick, by: added };
    if (i > 0 || pickup === 0) added += Math.ceil(s.ticks / bar - 0.02) * bar - s.ticks;
    return shift;
  });
  /** Le dernier changement avant cet instant, cherché de moitié en moitié : il peut y en avoir un par mesure. */
  const place = (tick: number): number => {
    let [low, high] = [0, shifts.length];
    while (low < high) { const middle = (low + high) >> 1; if (shifts[middle]!.tick <= tick + 1e-6) low = middle + 1; else high = middle; }
    return tick + (shifts[low - 1]?.by ?? 0);
  };
  return { main, pickup, place };
}

// ── La mélodie ────────────────────────────────────────────────────────────────────────────────────────────────

/** Une seule note à la fois : celle du haut. */
function lineOf(keys: readonly Key[]): Key[] {
  const tops: Key[] = [];
  /** Un accord joué à la main s'étale un peu. */
  const together = 4;
  for (const k of [...keys].sort((a, b) => a.tick - b.tick || b.midi - a.midi)) {
    const last = tops.at(-1);
    if (last && k.tick - last.tick <= together) { if (k.midi > last.midi) tops[tops.length - 1] = { ...k, tick: last.tick, ticks: k.tick + k.ticks - last.tick }; continue; }
    tops.push(k);
  }
  const line: Key[] = [];
  for (const k of tops) {
    const last = line.at(-1);
    // Une note qui passe sous une note tenue, c'est l'accompagnement.
    if (last && last.midi > k.midi && last.tick + last.ticks - k.tick > Math.max(6, k.ticks / 2)) continue;
    line.push(k);
  }
  // Un piano sur une seule piste : quand la main droite se tait, la gauche n'est pas la mélodie.
  if (keys.length < line.length * 1.15) return line;
  let [from, to] = [0, 0];
  return line.filter((k) => {
    while (line[from]!.tick < k.tick - 4 * TICKS) from++;
    while (to < line.length && line[to]!.tick <= k.tick + 4 * TICKS) to++;
    const near = line.slice(from, to).map((x) => x.midi).sort((a, b) => b - a);
    return k.midi > near[Math.floor(near.length / 4)]! - 13;
  });
}

const TUNE = /mel|mél|lead|solo|voca|voice|voix|chant|sing|theme|thème|right|droite/i;
const BACKING = /bass|drum|batt|perc|pad|string|cordes|chord|accord|comp|rhythm|rythm|harmon(?!ica)|choir|ooh|aah|back|left|gauche/i;
/** Trompettes, saxophones, clarinettes, flûtes, synthés solistes : souvent la mélodie. */
const soloist = (program: number): boolean => (program >= 56 && program <= 87 && program !== 58 && program !== 61 && program !== 62 && program !== 63) || program === 22 || program === 40;
const backing = (program: number): boolean => (program >= 32 && program <= 39) || (program >= 48 && program <= 51) || (program >= 88 && program <= 103) || program >= 112;

/** À quel point une partie ressemble à une mélodie : une note à la fois, au milieu du clavier, tout au long du morceau, et qui bouge. */
function likeATune(v: Voice, line: readonly Key[], bar: number, end: number): number {
  const mean = line.reduce((s, k) => s + k.midi, 0) / line.length;
  const heard = new Set(line.map((k) => Math.floor(k.tick / bar))).size / Math.max(1, Math.ceil(end / bar));
  const still = line.filter((k, i) => k.midi === line[i - 1]?.midi).length / line.length;
  const height = Math.min(1, Math.max(0, (mean - 48) / 10), Math.max(0, (108 - mean) / 12));
  return (2 * line.length) / v.keys.length + 1.5 * height + heard + 0.7 * (1 - still) + (TUNE.test(v.name) ? 2 : BACKING.test(v.name) ? -2 : 0) + (soloist(v.program) ? 0.6 : backing(v.program) ? -0.8 : 0);
}

// ── Le rythme ─────────────────────────────────────────────────────────────────────────────────────────────────

const phaseOf = (tick: number): number => ((tick % TICKS) + TICKS) % TICKS;
/** Un logiciel de partition tombe pile sur ces places ; une main, non. */
const EXACT = [0, 12, 16, 24, 32, 36, 48];
const exact = (tick: number): boolean => EXACT.some((x) => Math.abs(phaseOf(tick) - x) <= 1.2);

/** Où tombe vraiment la deuxième croche : 24 quand elles sont droites, 32 dans un swing franc. Rien s'il n'y en a pas assez pour le dire. */
function secondEighth(onsets: readonly number[]): number | undefined {
  const beats = new Map<number, number[]>();
  for (const t of onsets) listIn(beats, Math.floor(t / TICKS)).push(phaseOf(t));
  const seconds = [...beats.values()].filter((xs) => !xs.some((x) => x > 12.5 && x < 20)).flatMap((xs) => xs.filter((x) => x > 20.5 && x < 35)).sort((a, b) => a - b);
  return seconds.length < 4 ? undefined : seconds[Math.floor(seconds.length / 2)];
}

/** Durées qu'on écrit d'une seule figure. */
const LENGTHS = [12, 16, 24, 32, 36, 48, 72, 96, 144];
/** La figure écrite pour cette durée : une note est coupée un peu court le plus souvent, rarement tenue un peu trop. */
function fullLength(ticks: number): number {
  const beats = Math.max(1, Math.ceil(ticks / TICKS - 0.15)) * TICKS;
  if (ticks > 150) return beats;
  return LENGTHS.find((x) => ticks >= x * 0.8 && ticks <= x * 1.14) ?? Math.max(12, Math.round(ticks / 12) * 12);
}
/** Un petit trou avant la note suivante n'est pas un silence. */
const touches = (gap: number, room: number): boolean => gap <= Math.max(12, 0.3 * room);

/** Écart habituel d'un musicien sur un vrai clavier, en secondes. */
const MUSICIAN = 0.025;
/** Une partie jouée à la main : les figures les plus simples qui lui ressemblent. */
function tidyHand(line: readonly Key[], bpm: number, swing: number): { midi: number; tick: number; ticks: number }[] {
  const seconds = 60 / bpm / TICKS;
  return writeDown(line.map((k, i) => {
    const next = line[i + 1]?.tick ?? Infinity;
    const end = next < Infinity && touches(next - k.tick - k.ticks, next - k.tick) ? next : k.tick + k.ticks;
    return { midi: k.midi, start: k.tick * seconds, end: end * seconds, legato: false };
  }), { bpm, swing }, MUSICIAN);
}

/** Une partie sortie d'un logiciel : chaque attaque est déjà presque à sa place. */
function tidy(line: readonly Key[], swung: boolean): { midi: number; tick: number; ticks: number }[] {
  const beats = new Map<number, number[]>();
  const beatOf = (tick: number): number => Math.floor((tick + 1.5) / TICKS);
  for (const k of line) listIn(beats, beatOf(k.tick)).push(k.tick - beatOf(k.tick) * TICKS);
  const grids = new Map([...beats].map(([beat, xs]) => {
    const miss = (grid: number): number => xs.reduce((sum, x) => sum + Math.max(0, Math.abs(x - Math.round(x / grid) * grid) - 1), 0);
    // Un triolet de noires : une attaque au deuxième tiers de ce temps, la suivante au premier tiers du temps d'après.
    const wide = xs.at(-1)! > 28 && beats.get(beat + 1)?.[0]! > 13 && beats.get(beat + 1)?.[0]! < 20;
    return [beat, { grid: [24, 12, 16, 6, 8].reduce((best, g) => (miss(g) < miss(best) - 0.5 ? g : best)), triplet: wide || xs.some((x) => x > 13 && x < 20) }];
  }));
  const starts = line.map((k) => {
    const beat = beatOf(k.tick);
    const x = k.tick - beat * TICKS;
    const { grid, triplet } = grids.get(beat)!;
    return beat * TICKS + (swung && !triplet && x > 26 && x < 35.5 ? 24 : Math.round(x / grid) * grid);
  });
  return line.flatMap((k, i) => {
    const tick = starts[i]!;
    const long = k.tick + k.ticks - tick;
    if (i === starts.length - 1) return [{ midi: k.midi, tick, ticks: fullLength(long) }];
    const room = starts[i + 1]! - tick;
    if (room <= 0) return [];
    return [{ midi: k.midi, tick, ticks: touches(room - long, room) ? room : Math.min(room, fullLength(long)) }];
  });
}

// ── La tonalité ───────────────────────────────────────────────────────────────────────────────────────────────

/** Place de chaque degré dans les airs, du plus stable au plus étranger (Temperley). */
const MAJOR = [0.748, 0.06, 0.488, 0.082, 0.67, 0.46, 0.096, 0.715, 0.104, 0.366, 0.057, 0.4];
const MINOR = [0.712, 0.084, 0.474, 0.618, 0.049, 0.46, 0.105, 0.747, 0.404, 0.067, 0.133, 0.33];

/** L'armure du fichier si elle tient debout, sinon le ton où les accords s'enchaînent le mieux. */
function keyOf(keys: readonly Key[], said: Contents["key"], search: (among: readonly number[]) => { fifths: number; minor: boolean }): { fifths: number; minor: boolean } {
  const weight = Array.from({ length: 12 }, () => 0);
  for (const k of keys) weight[k.midi % 12]! += Math.min(k.ticks, 4 * TICKS);
  const alike = (profile: readonly number[], tonic: number): number => {
    const [a, b] = [weight.reduce((x, y) => x + y, 0) / 12, profile.reduce((x, y) => x + y, 0) / 12];
    let [top, left, right] = [0, 0, 0];
    for (let i = 0; i < 12; i++) { const [x, y] = [weight[(tonic + i) % 12]! - a, profile[i]! - b]; top += x * y; left += x * x; right += y * y; }
    return top / Math.sqrt(left * right || 1);
  };
  const scores = Array.from({ length: 24 }, (_, i) => {
    const [tonic, minor] = [i % 12, i >= 12];
    // Une tonalité mineure a l'armure du majeur, trois demi-tons plus haut.
    const fifths = ((((minor ? tonic + 3 : tonic) * 7) % 12) + 12) % 12;
    return { fifths: fifths > 6 ? fifths - 12 : fifths, minor, score: alike(minor ? MINOR : MAJOR, tonic) };
  });
  scores.sort((a, b) => b.score - a.score);
  // « Do majeur » est aussi ce qu'écrit un logiciel qui n'en sait rien.
  const own = said && said.fifths !== 0 ? scores.find((s) => (s.fifths - said.fifths) % 12 === 0) : undefined;
  if (own && own.score > scores[0]!.score - 0.25) return { fifths: said!.fifths, minor: said!.minor || own.minor };
  return search([...new Set(scores.map((s) => s.fifths))].slice(0, 5));
}

// ── La partition ──────────────────────────────────────────────────────────────────────────────────────────────

/** Le style qui va avec ces croches, avec les mots que `firstChoice` connaît. */
const feelOf = (second: number | undefined, bpm: number, drums: boolean): string =>
  second === undefined || second >= 27 ? "" : bpm < 100 ? "soul" : bpm < 118 && drums ? "funk" : "bossa";

export function readMidi(bytes: Uint8Array): Sheet {
  const file = contentsOf(bytes);
  if (file.voices.length === 0) throw new SheetError(file.cut ? "Ce fichier MIDI est abîmé." : file.drums.length > 0 ? "Il n'y a que de la batterie dans ce fichier MIDI." : "Il n'y a aucune note dans ce fichier MIDI.");
  const endOf = (keys: readonly Key[]): number => keys.reduce((end, k) => Math.max(end, k.tick + k.ticks), 0);
  const last = Math.max(...file.voices.map((v) => endOf(v.keys)));
  const { main, pickup: short, place } = layOut(file.meters, last);
  const bar = (main.beats * TICKS * 4) / main.beatType;
  if (last > LONGEST * bar) throw new SheetError(`Ce fichier MIDI est trop long : plus de ${LONGEST} mesures.`);

  // Les mesures vides du début ne servent qu'au logiciel.
  const first = Math.min(...file.voices.map((v) => v.keys.reduce((min, k) => Math.min(min, k.tick), Infinity)));
  const pickup = first < short - 6 ? short : 0;
  const skipped = pickup > 0 ? 0 : short + Math.floor((place(first) - short + 6) / bar) * bar;
  const at = (tick: number): number => place(tick) - skipped;
  const voices = file.voices.map((v) => ({ ...v, keys: v.keys.map((k) => ({ ...k, tick: at(k.tick), ticks: at(k.tick + k.ticks) - at(k.tick) })).sort((a, b) => a.tick - b.tick) }));
  const all = voices.flatMap((v) => v.keys);
  const end = endOf(all);

  // Le tempo qui dure le plus longtemps : un ralenti final ne compte pas.
  const bpms = new Map<number, number>();
  file.tempos.sort((a, b) => a.tick - b.tick).forEach((t, i, list) => bpms.set(t.bpm, (bpms.get(t.bpm) ?? 0) + Math.max(0, Math.min(end + skipped, list[i + 1]?.tick ?? Infinity) - t.tick)));
  const bpm = [...bpms].reduce((best, x) => (x[1] > best[1] ? x : best), [120, 0] as [number, number])[0];

  const second = secondEighth([...all.map((k) => k.tick), ...file.drums.map(at)]);
  const swung = second !== undefined && second >= 27;
  const written = all.filter((k) => exact(k.tick)).length >= all.length * 0.8;
  const marks = file.marks.map((m) => ({ name: m.name, tick: Math.max(0, Math.round((at(m.tick) - pickup) / bar) * bar + pickup) }));

  let longest = pickup;
  const parts = voices.map((v) => {
    const line = lineOf(v.keys);
    const notes = written ? tidy(line, swung) : tidyHand(line, bpm, (swung ? second : 24) / TICKS);
    longest = Math.max(longest, ...notes.map((n) => n.tick + n.ticks));
    return { v, score: likeATune(v, line, bar, end), notes: notes.filter((n) => n.tick >= 0 && n.ticks > 0) };
  }).filter((p) => p.notes.length > 0).sort((a, b) => b.score - a.score);
  if (parts.length === 0) throw new SheetError("Il n'y a aucune note dans ce fichier MIDI.");
  const ticks = pickup + Math.max(1, Math.ceil((Math.max(longest, end - 12) - pickup) / bar - 0.02)) * bar;
  const heard = (k: { midi: number; tick: number; ticks: number }): HeardNote => ({ midi: k.midi, at: k.tick - pickup, end: k.tick + k.ticks - pickup });
  const bars = { beats: Math.max(1, Math.round(bar / TICKS)), count: Math.round((ticks - pickup) / bar) };
  const { fifths, minor } = keyOf(all, file.key, (among) => findKey(parts[0]!.notes.map(heard), parts.slice(1).flatMap((p) => p.v.keys.map(heard)), bars, among));
  const note = (k: { midi: number; tick: number; ticks: number }): SheetNote => ({ tick: k.tick, ticks: k.ticks, pitch: namePitch(k.midi, fifths, minor) });
  // Le premier nom est souvent celui du morceau, sauf s'il parle du fichier.
  const title = /\p{L}{3}/u.test(file.title) && !/tempo|conductor|untitled|sans titre|track|piste|midi|staff/i.test(file.title) && !voices.some((v) => v.name === file.title.slice(0, 30)) ? file.title : "";
  return {
    title, composer: "", bpm, words: feelOf(second, bpm, file.drums.length > 0), concert: true,
    parts: parts.map(({ v, notes }) => ({
      name: v.name, transpose: 0, fifths, beats: main.beats, beatType: main.beatType, notes: notes.map(note), everything: v.keys.map(note),
      chords: [], chordTranspose: 0, chordFifths: fifths, marks, pickup, ticks,
    })),
  };
}
