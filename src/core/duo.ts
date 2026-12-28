/**
 * « En duo » : la deuxième voix d'un morceau. Elle part avec chaque note de l'air et le suit en tierces ou en sixtes, avec les notes des accords ;
 * si l'accord change sous une note tenue, c'est elle qui bouge. Rien n'est tiré au sort : de toutes les lignes possibles, on garde la moins chère.
 */
import { chordsOf, knowsChords, speller, type Harmony } from "./chorus";
import { instrumentOf, type Instrument, type InstrumentId } from "./instruments";
import { compileScore, keyAlter, TICKS, type ScoreNote, type SongSource } from "./notation";
import { parsePitch, pitchToMidi, STEPS } from "./pitch";
import { figures } from "./sheetSong";

/** Ce que coûte un écart avec l'air, en demi-tons : rien pour une tierce, presque rien pour une sixte. Un écart qui n'est pas là frotte, ou double l'air. */
const GAPS: Readonly<Record<number, number>> = { 3: 0, 4: 0, 5: 1.4, 6: 1.8, 7: 1.4, 8: 0.25, 9: 0.25, 10: 3, 12: 3, 15: 1.2, 16: 1.2 };
/** Passer au-dessus de l'air : seulement s'il descend trop bas. */
const ABOVE = 1;
const CROSS = 1.6;
/** Une note hors de l'accord : de passage, elle fait avancer la ligne ; tenue, elle gêne. Moins si l'air n'y est pas non plus : ils passent ensemble. */
const PASSING = 0.25;
const OUTSIDE = 1.7;
const TOGETHER = 0.4;
const FOREIGN = 12;
/** Se répéter pendant que l'air avance ; bouger pendant qu'il se répète, sauf si l'accord vient de changer ; le suivre en quintes ou en quartes. */
const STUCK = 0.8;
const RESTLESS = 1.6;
const STIR = 0.2;
const HOLLOW = 0.7;
/** Les notes faciles de l'instrument : au-delà, chaque demi-ton coûte un peu. */
const EASY: Readonly<Record<InstrumentId, { readonly from: number; readonly to: number }>> = { sax: { from: 62, to: 81 }, trompette: { from: 58, to: 79 } };
const HARD = 0.3;

/** Un moment de l'air sous un seul accord : une note entière, ou un morceau de note tenue. */
interface Moment {
  readonly note: ScoreNote;
  readonly tick: number;
  readonly ticks: number;
  /** Ses accords, et la part qu'ils y tiennent. */
  readonly under: readonly (readonly [Harmony, number])[];
}
interface Choice {
  readonly midi: number;
  readonly cost: number;
  /** Dessous ou dessus. */
  readonly side: -1 | 1;
}

/** Coupe les notes tenues là où l'accord change, s'il reste au moins un temps de chaque côté. */
function momentsOf(notes: readonly ScoreNote[], chords: readonly Harmony[]): Moment[] {
  return notes.flatMap((note) => {
    const end = note.tick + note.ticks;
    const cuts = [note.tick];
    for (const { tick } of chords) if (tick - cuts.at(-1)! >= TICKS && end - tick >= TICKS) cuts.push(tick);
    return cuts.map((tick, i) => {
      const ticks = (cuts[i + 1] ?? end) - tick;
      return { note, tick, ticks, under: chordsUnder(chords, tick, ticks, note.midi) };
    });
  });
}

/** Les notes de la gamme qui vont avec un accord : celles de l'armure, sans celles que l'accord altère. */
function scaleWith({ tones }: Harmony, key: ReadonlySet<number>): ReadonlySet<number> {
  const altered = [...tones.keys()].filter((pc) => !key.has(pc));
  return new Set([...tones.keys(), ...[...key].filter((pc) => !altered.some((a) => (a - pc + 12) % 12 === 1 || (pc - a + 12) % 12 === 1))]);
}

/** Les accords entendus pendant une note. Une note brève qui annonce l'accord suivant va avec lui. */
function chordsUnder(chords: readonly Harmony[], tick: number, ticks: number, midi: number): (readonly [Harmony, number])[] {
  const under = chords.flatMap((h, i) => {
    const [from, to] = [i === 0 ? -Infinity : h.tick, chords[i + 1]?.tick ?? Infinity];
    const part = (Math.min(to, tick + ticks) - Math.max(from, tick)) / ticks;
    return part > 1e-6 ? [[h, part] as const] : [];
  });
  const next = chords[chords.indexOf(under.at(-1)![0]) + 1];
  const early = under.length === 1 && next && ticks <= TICKS / 2 && next.tick - tick <= TICKS / 2 && !under[0]![0].tones.has(midi % 12) && next.tones.has(midi % 12);
  return early ? [[next, 1]] : under;
}

/** Combien une note compte à l'oreille : longue, ou sur le temps. */
const weight = ({ tick, ticks }: Moment): number => Math.min(2.5, Math.max(0.25, ticks / TICKS)) * (tick % TICKS === 0 || ticks >= TICKS * 1.5 ? 1.3 : 0.8);

function choicesFor(moment: Moment, scales: ReadonlyMap<Harmony, ReadonlySet<number>>, { id, lowest, highest }: Instrument): Choice[] {
  const { from, to } = EASY[id];
  const air = moment.note.midi;
  const out: Choice[] = [];
  for (const [gap, far] of Object.entries(GAPS)) for (const side of [-1, 1] as const) {
    const midi = air + side * Number(gap);
    if (midi < lowest || midi > highest) continue;
    let cost = far + (side > 0 ? ABOVE : 0) + HARD * (Math.max(0, from - midi) + Math.max(0, midi - to));
    for (const [chord, part] of moment.under) {
      if (chord.tones.has(midi % 12)) continue;
      cost += part * (scales.get(chord)!.has(midi % 12) ? PASSING + OUTSIDE * weight(moment) * (chord.tones.has(air % 12) ? 1 : TOGETHER) : FOREIGN);
    }
    out.push({ midi, cost, side });
  }
  return out;
}

/** Ce que coûte d'aller d'une note à la suivante. */
function moveCost(a: Choice, b: Choice, before: Moment, now: Moment): number {
  const [air, by] = [Math.abs(now.note.midi - before.note.midi), Math.abs(b.midi - a.midi)];
  let cost = Math.max(0, by - 4) * 0.15 + Math.max(0, by - Math.max(2, air)) * 0.2 + (by > 12 ? 6 : 0);
  if (air > 0 && by === 0) cost += STUCK;
  if (air === 0 && by > 0) cost += before.under.at(-1)![0] === now.under.at(-1)![0] ? RESTLESS : STIR;
  const [was, is] = [Math.abs(before.note.midi - a.midi), Math.abs(now.note.midi - b.midi)];
  if (air > 0 && by > 0 && was === is && [5, 7, 12].includes(is)) cost += HOLLOW;
  if (a.side !== b.side) cost += CROSS;
  // Après un silence, une nouvelle phrase commence où elle veut.
  return now.tick - (before.tick + before.ticks) >= TICKS ? cost * 0.35 : cost;
}

/** La ligne la moins chère, moment par moment. */
function cheapest(moments: readonly Moment[], choices: readonly (readonly Choice[])[]): number[] {
  /** Pour chaque choix : le prix du meilleur chemin jusque-là, et d'où il vient. */
  const steps: { readonly total: number; readonly from: number }[][] = [];
  choices.forEach((here, i) => {
    steps.push(here.map((b) => {
      if (i === 0) return { total: b.cost, from: -1 };
      let best = { total: Infinity, from: -1 };
      choices[i - 1]!.forEach((a, k) => {
        const total = steps[i - 1]![k]!.total + moveCost(a, b, moments[i - 1]!, moments[i]!) + b.cost;
        if (total < best.total) best = { total, from: k };
      });
      return best;
    }));
  });
  const out: number[] = [];
  let at = steps.at(-1)!.reduce((best, s, k, all) => (s.total < all[best]!.total ? k : best), 0);
  for (let i = steps.length - 1; i >= 0; i--) {
    out.unshift(choices[i]![at]!.midi);
    at = steps[i]![at]!.from;
  }
  return out;
}

/** Peut-on jouer ce morceau en duo ? Il faut en connaître les accords. */
export const hasSecondVoice = knowsChords;

/** Le nom sous lequel garder un record ou une leçon : la deuxième voix a les siens. */
export const partKey = (id: string, second: boolean): string => (second ? `${id}/duo` : id);

/** Le même morceau, où le joueur tient la deuxième voix. `voice` : celle de l'autre musicien, qui joue l'air. Sur la musique du joueur, l'air est déjà dans le disque. */
export function secondVoice(song: SongSource, voice: string): SongSource {
  const { notes, symbols, measures } = compileScore(song);
  if (!hasSecondVoice(song) || notes.length === 0) return song;
  const chords = chordsOf(song);
  const key = new Set(STEPS.map((step) => ((pitchToMidi(parsePitch(`${step}4`)) + keyAlter(song.fifths, step)) % 12 + 12) % 12));
  const scales = new Map(chords.map((h) => [h, scaleWith(h, key)]));
  const player = instrumentOf(song);
  const moments = momentsOf(notes, chords);
  const midis = cheapest(moments, moments.map((m) => choicesFor(m, scales, player)));
  const nameOf = speller(song);
  /** Les notes à jouer : une note tenue ne se coupe que si la voix y bouge. */
  const played: { readonly from: number; to: number; readonly midi: number; readonly note: ScoreNote; name: string }[] = [];
  moments.forEach(({ note, tick, ticks }, i) => {
    const last = played.at(-1);
    const midi = midis[i]!;
    if (last?.note === note && last.midi === midi) last.to = tick + ticks;
    else played.push({ from: tick, to: tick + ticks, midi, note, name: "" });
  });
  for (const p of played) p.name = nameOf({ midi: p.midi, tick: p.from, ticks: p.to - p.from });

  // Le texte garde ses durées et ses liaisons, sauf là où une note se coupe.
  const signs = symbols.filter((s) => s.kind === "note");
  const { ticks: bar } = measures[0]!;
  let at = 0;
  const melody = song.melody.replace(/[A-G][#b]?\d:([\d.t]+)~?/g, (_, value: string) => {
    const { tick, ticks, measure } = signs[at++]!;
    const zero = measure * bar;
    return played.filter((p) => p.from < tick + ticks && p.to > tick).flatMap(({ from, to, name }) => {
      const [start, stop] = [Math.max(from, tick), Math.min(to, tick + ticks)];
      const values = stop - start === ticks ? [value] : figures(start - zero, stop - zero, bar, false);
      return values.map((v, k) => `${name}:${v}${stop < to || k < values.length - 1 ? "~" : ""}`);
    }).join(" ");
  });
  // Sur la musique du joueur, celui qui joue l'air reste : sinon, plus personne ne le jouerait.
  const { hush: _, ...whole } = song;
  return { ...whole, lead: { melody: song.melody, ...(!song.recording && { voice }) }, melody };
}
