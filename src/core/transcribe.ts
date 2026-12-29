/**
 * Écrit en notes ce que le joueur vient de jouer sur la batterie : les figures les plus simples qui ressemblent à ce qu'on a entendu.
 * Les doigts tremblent, arrivent un peu tôt ou un peu tard : la partition, elle, doit rester lisible.
 */
import type { Sheet } from "./musicxml";
import { swingTick, TICKS, type Chord, type SongSource } from "./notation";
import { INSTRUMENTS, type InstrumentId } from "./instruments";
import { midiToPitch, pitchText } from "./pitch";
import { layNotes } from "./sheetSong";
import { namePitch } from "./spelling";

/** Une note entendue, en secondes depuis le premier temps. Négatif : pendant le décompte. */
export interface Played {
  /** Hauteur écrite, comme partout dans le jeu. */
  readonly midi: number;
  readonly start: number;
  readonly end: number;
  /** Dans le même souffle que la note d'avant. */
  readonly legato: boolean;
}
/** Une note écrite, en tics depuis le premier temps. */
export interface TuneNote {
  readonly midi: number;
  readonly tick: number;
  readonly ticks: number;
}
export interface Tempo {
  readonly bpm: number;
  /** Place de la deuxième croche, comme dans `SongSource`. */
  readonly swing: number;
}

/** Suit les gestes et en garde les notes. `breath` : 0 pour le silence, un nouveau numéro à chaque souffle. */
export class Recorder {
  readonly #notes: Played[] = [];
  #now: { readonly midi: number; readonly breath: number; readonly start: number; readonly legato: boolean } | undefined;

  input(at: number, breath: number, midi: number): void {
    const now = this.#now;
    if (now ? now.breath === breath && now.midi === midi : breath === 0) return;
    if (now) this.#notes.push(this.#close(at));
    this.#now = breath === 0 ? undefined : { midi, breath, start: at, legato: now?.breath === breath };
  }
  #close(at: number): Played {
    const { midi, start, legato } = this.#now!;
    return { midi, start, end: Math.max(start, at), legato };
  }
  /** Tout ce qui a été joué ; la note qui sonne encore s'arrête à `at`. */
  notes(at: number): Played[] {
    return this.#now ? [...this.#notes, this.#close(at)] : [...this.#notes];
  }
}

/** Deux notes se touchent si moins de tant de secondes les séparent. */
const TOUCH = 0.012;
/** Une main met au plus ce temps à se poser, en secondes : au-delà, c'est un glissé, et la note commence quand elle arrive. */
const LANDING = 0.08;

/** Enlève les notes de passage : les doigts n'arrivent jamais tous ensemble. La note qui suit prend leur début. */
function tidy(played: readonly Played[], shortest: number): Played[] {
  const out: Played[] = [];
  let from: number | undefined;
  played.forEach((n, i) => {
    const next = played[i + 1];
    const before = out.at(-1);
    const passing = n.end - n.start < shortest;
    const start = Math.max(from ?? n.start, n.start - LANDING);
    from = undefined;
    if (passing) {
      if (next?.legato && next.start - n.end < TOUCH) { from = start; return; }
      // En levant les doigts : la note d'avant allait jusque-là.
      if (n.legato && before && start - before.end < TOUCH) { out[out.length - 1] = { ...before, end: n.end }; return; }
    }
    // Un doigt a tremblé : c'est la même note.
    if (n.legato && before?.midi === n.midi && start - before.end < TOUCH) { out[out.length - 1] = { ...before, end: n.end }; return; }
    out.push({ ...n, start });
  });
  return out;
}

/** Écart habituel d'un doigt sur un clavier d'ordinateur, en secondes. */
const HUMAN = 0.045;
/** Découpages d'un temps. Un découpage serré doit nettement mieux coller que les croches pour être choisi, sauf s'il vient de servir. */
const GRIDS = [{ step: 24, price: 0 }, { step: 16, price: 6 }, { step: 12, price: 6 }] as const;
/** Un triolet de noires, étalé sur deux temps : ses tiers ne se balancent pas. */
const WIDE = { step: 32, price: 4 } as const;
/** Prix d'une note qu'on n'arrive pas à placer. */
const LOST = 40;

/** Place entendue d'une position écrite dans le temps, de 0 à 48. */
const heardAt = (slot: number, swing: number): number => (slot === TICKS ? TICKS : swingTick(slot, swing));

/** Un découpage : des places tous les `step` tics jusqu'à `to`, et l'endroit où on les entend. */
interface Ruler { readonly step: number; readonly to: number; readonly sigma: number; heard(slot: number): number }
/** La meilleure façon de ranger des attaques sur un découpage, dans l'ordre et sans en mettre deux au même endroit. */
function fit(xs: readonly number[], ruler: Ruler, from: number): { cost: number; slots: (number | undefined)[] } {
  const [x, ...rest] = xs;
  if (x === undefined) return { cost: 0, slots: [] };
  const lost = fit(rest, ruler, from);
  let best = { cost: lost.cost + LOST, slots: [undefined, ...lost.slots] as (number | undefined)[] };
  for (let slot = from; slot <= ruler.to; slot += ruler.step) {
    const cost = ((x - ruler.heard(slot)) / ruler.sigma) ** 2;
    if (cost >= best.cost) continue;
    const then = fit(rest, ruler, slot + ruler.step);
    if (cost + then.cost < best.cost) best = { cost: cost + then.cost, slots: [slot, ...then.slots] };
  }
  return best;
}

/** Range chaque attaque sur un temps, une croche, un triolet ou une double croche. `undefined` : pas de place, la note se perd. */
function place(ticks: readonly number[], swing: number, sigma: number): (number | undefined)[] {
  const beats = new Map<number, number[]>();
  for (const t of ticks) {
    const beat = Math.floor(t / TICKS);
    beats.set(beat, [...(beats.get(beat) ?? []), t - beat * TICKS]);
  }
  /** `full` : le premier temps qui suit est déjà pris. */
  interface Path { readonly cost: number; readonly slots: readonly (number | undefined)[]; readonly full: number | undefined; readonly step: number }
  const list = [...beats];
  /** Pour chaque temps, le meilleur chemin de chaque façon d'y arriver. */
  const ways = Array.from({ length: list.length + 1 }, () => new Map<string, Path>());
  const arrive = (i: number, path: Path): void => {
    const key = `${path.step}${path.full !== undefined}`;
    if (path.cost < (ways[i]!.get(key)?.cost ?? Infinity)) ways[i]!.set(key, path);
  };
  arrive(0, { cost: 0, slots: [], full: undefined, step: 24 });
  list.forEach(([beat, xs], i) => {
    // Cinq notes par temps suffisent à tout le jazz ; au-delà, on ne garde que les premières.
    const [kept, more] = [xs.slice(0, 6), xs.slice(6)];
    const next = list[i + 1];
    const both = next?.[0] === beat + 1 ? [...xs, ...next[1].map((x) => x + TICKS)] : [];
    for (const p of ways[i]!.values()) {
      for (const { step, price } of GRIDS) {
        const { cost, slots } = fit(kept, { step, to: TICKS, sigma, heard: (slot) => heardAt(slot, swing) }, p.full === beat ? step : 0);
        arrive(i + 1, {
          cost: p.cost + cost + (p.step === step ? price / 2 : price), full: slots.includes(TICKS) ? beat + 1 : undefined, step,
          slots: [...p.slots, ...slots.map((s) => (s === undefined ? undefined : beat * TICKS + s)), ...more.map(() => undefined)],
        });
      }
      if (both.length < 2 || both.length > 4) continue;
      const { cost, slots } = fit(both, { step: WIDE.step, to: 2 * TICKS, sigma, heard: (slot) => slot }, p.full === beat ? WIDE.step : 0);
      if (slots.includes(undefined) || !slots.includes(WIDE.step) || !slots.includes(2 * WIDE.step)) continue;
      arrive(i + 2, { cost: p.cost + cost + (p.step === WIDE.step ? WIDE.price / 2 : WIDE.price), full: slots.includes(2 * TICKS) ? beat + 2 : undefined, step: WIDE.step, slots: [...p.slots, ...slots.map((s) => beat * TICKS + s!)] });
    }
  });
  return [...[...ways.at(-1)!.values()].reduce((a, b) => (b.cost < a.cost ? b : a)).slots];
}

/** Retard régulier des doigts sur l'orchestre, en tics. Avec trop peu de notes, on ne peut pas savoir. */
function lateness(ticks: readonly number[], swing: number, sigma: number): number {
  if (ticks.length < 6) return 0;
  const gaps = place(ticks, swing, sigma).flatMap((slot, i) => (slot === undefined ? [] : [ticks[i]! - swingTick(slot, swing)])).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] ?? 0;
}

/**
 * Met chaque note à sa place, en tics, et enlève le retard régulier des doigts. Celles de passage, et celles qui n'ont pas de place, s'en vont.
 * `human` : écart habituel de celui qui joue, en secondes.
 */
export function settle(played: readonly Played[], { bpm, swing }: Tempo, human = HUMAN): (Played & { readonly tick: number })[] {
  /** Tics par seconde. */
  const second = (bpm / 60) * TICKS;
  const notes = tidy(played, Math.min(0.075, 12 / bpm)).sort((a, b) => a.start - b.start);
  const starts = notes.map((n) => n.start * second);
  const late = lateness(starts, swing, human * second);
  const slots = place(starts.map((t) => t - late), swing, human * second);
  return notes.flatMap((n, i) => (slots[i] === undefined ? [] : [{ ...n, start: n.start - late / second, end: n.end - late / second, tick: slots[i]! }]));
}

export function writeDown(played: readonly Played[], { bpm, swing }: Tempo, human = HUMAN): TuneNote[] {
  const kept = settle(played, { bpm, swing }, human);
  return kept.map(({ midi, tick, end }, i) => {
    const next = kept[i + 1];
    const room = next ? next.tick - tick : Infinity;
    // Un petit trou, ou une note détachée dans son temps : elle va jusqu'à la suivante. Sinon, elle s'arrête sur un temps.
    if (next && (room <= TICKS || next.start - end < Math.max(0.12, 15 / bpm))) return { midi, tick, ticks: room };
    const first = (Math.floor(tick / TICKS) + 1) * TICKS;
    const stop = Math.max(first, Math.round(end * (bpm / 60)) * TICKS);
    return { midi, tick, ticks: Math.min(room, stop - tick) };
  });
}

const scaleOf = (fifths: number): number[] => [0, 2, 4, 5, 7, 9, 11].map((i) => (((fifths * 7 + i) % 12) + 12) % 12);
const tonicOf = (fifths: number): number => (((fifths * 7) % 12) + 12) % 12;

/** Les armures, de la plus simple à la plus chargée. */
const KEYS = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6];
/** L'armure qui demande le moins d'altérations. Un air finit souvent chez lui : la dernière note départage. */
export function keyFor(notes: readonly TuneNote[]): { fifths: number; minor: boolean } {
  const last = notes.at(-1)!.midi % 12;
  const score = (f: number): number => inScale(notes, f) + (isHome(last, f) ? 0.08 : 0) - Math.abs(f) * 0.01;
  const fifths = KEYS.reduce((best, f) => (score(f) > score(best) ? f : best));
  return { fifths, minor: last === (tonicOf(fifths) + 9) % 12 };
}
/** Part du temps que l'air passe sur les notes de cette armure. */
function inScale(notes: readonly TuneNote[], fifths: number): number {
  const scale = scaleOf(fifths);
  return notes.reduce((s, n) => s + (scale.includes(n.midi % 12) ? n.ticks : 0), 0) / notes.reduce((s, n) => s + n.ticks, 0);
}
/** Cette note est la tonique de l'armure, en majeur ou en mineur. */
const isHome = (pc: number, fifths: number): boolean => pc === tonicOf(fifths) || pc === (tonicOf(fifths) + 9) % 12;

/**
 * L'armure d'un air dont on connaît les accords, un par temps, écrits comme lui : ils la disent mieux que l'air seul. On revient sans cesse
 * à l'accord de la maison, et le morceau finit dessus.
 */
export function keyWith(notes: readonly TuneNote[], chords: readonly Pick<Chord, "root" | "intervals">[]): { fifths: number; minor: boolean } {
  const [last, end] = [notes.at(-1)!.midi % 12, chords.at(-1)!.root];
  const share = (of: (c: Pick<Chord, "root" | "intervals">) => number): number => chords.reduce((s, c) => s + of(c), 0) / chords.length;
  const major = (f: number): number => share(({ root, intervals }) => (root === tonicOf(f) && intervals.includes(4) ? 1 : 0));
  const minor = (f: number): number => share(({ root, intervals }) => (root === (tonicOf(f) + 9) % 12 && intervals.includes(3) && intervals.includes(7) ? 1 : 0));
  const score = (f: number): number => {
    const scale = scaleOf(f);
    const inside = share(({ root, intervals }) => intervals.filter((i) => scale.includes((root + i) % 12)).length / intervals.length);
    return inScale(notes, f) + inside + 0.5 * (major(f) + minor(f)) + (isHome(end, f) ? 0.05 : 0) + (isHome(last, f) ? 0.03 : 0) - Math.abs(f) * 0.001;
  };
  const fifths = KEYS.reduce((best, f) => (score(f) > score(best) ? f : best));
  return { fifths, minor: minor(fifths) > major(fifths) };
}

/**
 * Où commence le morceau : la mesure de la première note, ou la suivante si elle n'est qu'une levée. Un thème compte le plus souvent
 * quatre, huit ou douze mesures : c'est ce qui départage.
 */
function barsOf(notes: readonly TuneNote[], bar: number): { from: number; count: number } {
  const [first, last] = [notes[0]!, notes.at(-1)!];
  let until = Math.ceil((last.tick + last.ticks) / bar);
  const here = Math.floor(first.tick / bar);
  const fits = (from: number): boolean => until > from && (until - from) % 4 === 0;
  // La queue d'une note trop tenue ne fait pas une mesure de plus.
  if (last.tick < (until - 1) * bar && (until - here) % 4 === 1 && until - here > 1) until--;
  const inside = first.tick - here * bar;
  const from = inside > 0 && until > here + 1 && !fits(here) && (fits(here + 1) || inside >= bar / 2) ? here + 1 : here;
  // Une dernière mesure de silence, que le joueur n'a pas attendue.
  return { from, count: until - from + ((until - from) % 4 === 3 ? 1 : 0) };
}

/** Une partition pour l'instrument joué, comme si on l'avait lue dans un fichier : `songFromSheet` en fait un morceau. */
export function tuneSheet(notes: readonly TuneNote[], o: { readonly title: string; readonly beats: 3 | 4 | 5; readonly bpm: number; readonly instrument?: InstrumentId }): Sheet {
  const { transposition } = INSTRUMENTS[o.instrument ?? "sax"];
  const bar = o.beats * TICKS;
  const { from, count } = barsOf(notes, bar);
  const { fifths, minor } = keyFor(notes);
  const start = Math.min(from * bar, Math.floor(notes[0]!.tick / TICKS) * TICKS);
  const end = (from + count) * bar;
  const written = notes.filter((n) => n.tick < end).map((n) => ({ tick: n.tick - start, ticks: Math.min(n.ticks, end - n.tick), pitch: namePitch(n.midi, fifths, minor) }));
  return {
    title: o.title, composer: "Joué par toi", bpm: o.bpm, words: "",
    parts: [{
      name: o.instrument === "trompette" ? "Trompette" : "Sax alto", transpose: transposition, fifths, beats: o.beats, beatType: 4, notes: written, everything: written,
      chords: [], chordTranspose: transposition, chordFifths: fifths, marks: [], pickup: from * bar - start, ticks: end - start,
    }],
  };
}

/** Ce qui s'écrit pendant qu'on joue : une mesure de décompte, puis `bars` mesures. Rien d'autre que la mélodie : l'orchestre, c'est la batterie. */
export function liveSong(notes: readonly TuneNote[], o: Tempo & { readonly beats: 3 | 4 | 5; readonly style: SongSource["style"] }, bars: number): SongSource {
  const bar = o.beats * TICKS;
  const count = bars + 1;
  const written = notes.map((n) => ({ from: n.tick + bar, to: Math.min(count * bar, n.tick + n.ticks + bar), name: pitchText(midiToPitch(n.midi)) }))
    .filter((n) => n.from >= 0 && n.to > n.from);
  return {
    id: `partition-${o.style}-encours`, title: "Ton morceau", credit: "Joué par toi", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2",
    bpm: o.bpm, beats: o.beats, beatUnit: 4, swing: o.swing, fifths: 0, melody: layNotes(written, count, bar),
    chords: Array.from({ length: count }, () => "C").join(" | "), sections: [{ name: "Thème", from: 1, to: count }], style: o.style,
  };
}
