/**
 * Fait d'une partition lue un morceau du jeu : notes écrites pour l'instrument du joueur, grille réelle, introduction,
 * fin et passages à travailler. L'orchestre, lui, s'invente dans `src/audio/band.ts`.
 */
import { effortOf, levelFor } from "./effort";
import { INSTRUMENTS, type Instrument, type InstrumentId } from "./instruments";
import { SheetError, SUS, type Sheet, type SheetChord, type SheetPart } from "./musicxml";
import { parseChords, TICKS, type Section, type SongSource } from "./notation";
import { ALTO_TRANSPOSITION, parsePitch, pitchToMidi } from "./pitch";

export type Style = SongSource["style"];
/** L'instrument pour lequel une partition est écrite : ce qui sépare la note lue de la note entendue. */
export type Written = "mib" | "do" | "sib";
const HEARD: Record<Written, number> = { mib: ALTO_TRANSPOSITION, do: 0, sib: -2 };
/** Le fichier ne dit pas pour quel instrument il est écrit : c'est le cas d'une page photographiée. */
export const saysNothing = (part: SheetPart): boolean => part.transpose === 0;

/** Ce que le joueur peut changer avant d'ajouter sa partition. */
export interface SheetChoice {
  readonly title: string;
  readonly part: number;
  /** Ne sert que si la partie ne le dit pas elle-même. */
  readonly written: Written;
  readonly style: Style;
  /** Temps par minute, une fois la partition ramenée à trois ou quatre temps. */
  readonly bpm: number;
  /** Combien de fois le thème est joué. */
  readonly times: number;
}
export const MOST_TIMES = 4;

/** Place de la deuxième croche, et vitesse quand le fichier n'en dit rien. */
const STYLES: Record<Style, { readonly swing: number; readonly bpm: number }> = {
  swing: { swing: 0.62, bpm: 140 }, bossa: { swing: 0.5, bpm: 130 }, manouche: { swing: 0.6, bpm: 180 }, "nouvelle-orleans": { swing: 0.62, bpm: 160 },
  ragtime: { swing: 0.5, bpm: 90 }, soul: { swing: 0.58, bpm: 80 }, funk: { swing: 0.5, bpm: 104 }, house: { swing: 0.5, bpm: 122 },
};
export const isStyle = (name: unknown): name is Style => typeof name === "string" && Object.hasOwn(STYLES, name);
/** Plus c'est rapide, plus les croches s'égalisent. */
export const swingOf = (style: Style, bpm: number): number => (style === "swing" && bpm > 200 ? 0.56 : STYLES[style].swing);

// ── Hauteurs ──────────────────────────────────────────────────────────────────────────────────────────────────

const LINE = "FCGDAEB";
/** Place sur la ligne des quintes : do = 0, sol = 1, fa = -1, fa♯ = 6. Transposer revient à ajouter un nombre. */
export const placeOf = (step: string, alter: number): number => LINE.indexOf(step) - 1 + 7 * alter;
export function spell(place: number, low: number, high: number): string {
  let p = place;
  while (p > high) p -= 12;
  while (p < low) p += 12;
  return LINE[(p + 8) % 7]! + (["b", "", "#"][Math.floor((p + 1) / 7) + 1] ?? "");
}
/** Quintes à ajouter pour monter de tant de demi-tons, sans dépasser six altérations à la clé. */
export function fifthsUp(fifths: number, semitones: number): number {
  let to = fifths + (((semitones * 7) % 12) + 12) % 12;
  while (to > 6) to -= 12;
  return to - fifths;
}

/** L'armure du fichier. S'il n'en donne aucune, celle qui demande bien moins d'altérations : beaucoup de grilles sont écrites sans. */
function keyOf(part: SheetPart): number {
  const places = part.notes.map((n) => placeOf(n.pitch.step, n.pitch.alter));
  const outside = (f: number): number => places.filter((p) => p < f - 1 || p > f + 5).length;
  if (part.fifths !== 0 || outside(0) < places.length * 0.08) return part.fifths;
  const best = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6].reduce((a, b) => (outside(b) < outside(a) ? b : a));
  return outside(best) < outside(0) * 0.6 ? best : 0;
}

/** Octaves à ajouter pour tenir dans l'étendue. Une partie déjà écrite pour l'instrument y reste, si elle y tient presque toute. */
function octavesFor(midis: readonly number[], { lowest, highest }: Instrument, own: boolean): number {
  const mean = midis.reduce((a, b) => a + b, 0) / midis.length;
  const outside = (k: number): number => midis.filter((m) => m + 12 * k < lowest || m + 12 * k > highest).length / midis.length;
  if (own && outside(0) < 0.15) return 0;
  // Au milieu de l'étendue.
  const cost = (k: number): number => outside(k) * 100 + Math.abs(mean + 12 * k - (lowest + 15));
  return [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((best, k) => (cost(k) < cost(best) ? k : best), 0);
}

// ── Rythme ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Nos mesures ont trois, quatre ou cinq noires. Les mesures composées (6/8, 12/8) deviennent des triolets. */
function meterOf(part: SheetPart): { scale: number; beats: 3 | 4 | 5 } {
  const { beats, beatType } = part;
  const scale = beatType !== 8 ? 1 : beats === 3 || beats === 5 ? 2 : beats % 3 === 0 ? 2 / 3 : 1;
  const quarters = Math.round(((beats * 4) / beatType) * scale * 4) / 4;
  return { scale, beats: quarters % 3 === 0 ? 3 : quarters % 5 === 0 ? 5 : 4 };
}

/**
 * Ce qui se rejoue quand on reprend au début, dans le temps du fichier : tout, sauf une introduction muette.
 * `from` : premier temps du thème ; `head` : première note, qui peut venir avant (levée) ; `long` : des mesures entières.
 */
function loopOf(part: SheetPart): { head: number; from: number; bar: number; long: number } {
  const { scale, beats } = meterOf(part);
  const bar = (beats * TICKS) / scale;
  const bars = (from: number): number => Math.max(1, Math.ceil((part.ticks - from) / bar - 1e-6));
  const first = part.notes[0]!.tick;
  let from = part.pickup;
  if (first - from >= bar) {
    from += Math.floor((first - from) / bar + 1e-6) * bar;
    // Une mélodie qui part avant le premier temps : le thème, lui, compte quatre, huit ou douze mesures à partir de la suivante.
    if (first > from + 1e-6 && bars(from) % 4 !== 0 && bars(from + bar) % 4 === 0) from += bar;
  }
  return { head: Math.min(first, from), from, bar, long: bars(from) * bar };
}

/** La même partition, avec le thème joué plusieurs fois de suite. */
function replayed(sheet: Sheet, index: number, times: number): Sheet {
  if (times <= 1) return sheet;
  const { head, from, long } = loopOf(sheet.parts[index]!);
  const turns = Array.from({ length: times }, (_, k) => k);
  return { ...sheet, parts: sheet.parts.map((p) => {
    // La levée d'un tour prend la place de ce qui finissait le tour d'avant.
    const play = (notes: SheetPart["notes"]): SheetPart["notes"] => turns.flatMap((k) => notes
      .filter((n) => (k === 0 || n.tick >= head) && (k === times - 1 || n.tick < head + long)).map((n) => ({ ...n, tick: n.tick + k * long })));
    // L'accord en place au début du thème n'y est pas toujours réécrit.
    const start = p.chords.findLast((c) => c.tick <= from) ?? p.chords[0];
    const again = start ? [{ ...start, tick: from }, ...p.chords.filter((c) => c.tick > from)] : [];
    const marks = [...(p.marks.some((m) => m.tick >= head && m.tick <= from) ? [] : [{ tick: from, name: "" }]), ...p.marks.filter((m) => m.tick >= head)];
    return {
      ...p, notes: play(p.notes), everything: play(p.everything), ticks: from + times * long,
      chords: turns.flatMap((k) => (k === 0 ? p.chords : again.map((c) => ({ ...c, tick: c.tick + k * long })))),
      marks: turns.flatMap((k) => (k === 0 ? p.marks : marks.map((m) => ({ ...m, tick: Math.max(from, m.tick) + k * long })))),
    };
  }) };
}

/** À trois ou cinq temps, l'orchestre n'a qu'une façon de jouer. Sinon, rien : le joueur choisit. */
export function onlyBand(sheet: Sheet): string | undefined {
  return { 3: "Valse jazz", 5: "Jazz à cinq temps", 4: undefined }[meterOf(sheet.parts[0]!).beats];
}

/** Cale les instants sur des doubles croches, des triolets ou des triples : le découpage le plus simple de chaque temps. */
function snapper(points: readonly number[]): (tick: number) => number {
  const beatOf = (tick: number): number => Math.floor(tick / TICKS + 1e-6);
  const beats = new Map<number, number[]>();
  for (const p of points) beats.set(beatOf(p), [...(beats.get(beatOf(p)) ?? []), p - beatOf(p) * TICKS]);
  const grids = new Map([...beats].map(([beat, xs]) => {
    const miss = (grid: number): number => xs.reduce((sum, x) => sum + Math.abs(x - Math.round(x / grid) * grid), 0);
    return [beat, [12, 16, 6, 8].find((g) => miss(g) < 0.5) ?? [12, 8, 6].reduce((best, g) => (miss(g) < miss(best) ? g : best))];
  }));
  return (tick) => {
    const beat = beatOf(tick);
    const grid = grids.get(beat) ?? 12;
    return beat * TICKS + Math.round((tick - beat * TICKS) / grid) * grid;
  };
}

const FIGURES: readonly (readonly [ticks: number, text: string])[] = [
  [192, "1"], [144, "2."], [96, "2"], [72, "4."], [48, "4"], [36, "8."], [32, "4t"], [24, "8"], [18, "16."], [16, "8t"], [12, "16"], [8, "16t"], [6, "32"],
];
/** Découpe une durée en figures lisibles, à l'intérieur d'une mesure : on voit chaque temps, sauf dans les syncopes courantes. */
function figures(from: number, to: number, bar: number, silence: boolean): string[] {
  const out: string[] = [];
  /** Cinq temps se lisent trois plus deux : rien ne passe par-dessus le quatrième. */
  const fourth = bar === 5 * TICKS ? 3 * TICKS : 0;
  for (let at = from; at < to;) {
    const left = to - at;
    const inside = at % TICKS;
    const half = at < fourth ? at : at - fourth;
    const fits = (ticks: number): boolean => {
      if (ticks > left) return false;
      if (ticks <= TICKS - inside) return ticks !== 24 || inside % 12 === 0;
      if (at < fourth && at + ticks > fourth) return false;
      // Un silence laisse toujours voir le milieu de la mesure.
      if (silence) return ticks === bar || (inside === 0 && (ticks === 48 || (ticks === 96 && half % 96 === 0 && at + 96 !== fourth) || (ticks === fourth && at === 0)));
      if (inside === 0) return ticks === 96 || ticks === 48 || (ticks === 144 && at <= 48) || (ticks === 192 && bar === 192) || (ticks === 72 && left % 12 === 0);
      // Croche, noire, croche : la noire passe par-dessus le temps.
      return half % 96 === 24 && ticks === left && (ticks === 48 || ticks === 72);
    };
    // Ce qui ne tient pas en une figure se partage : 30 = 24 + 6, 40 = 32 + 8.
    const [ticks, text] = FIGURES.find(([t]) => fits(t) && (t >= TICKS || t === left || t === TICKS - inside || (Math.min(left, TICKS - inside) - t) % (t % 8 === 0 && t !== 24 ? 8 : 6) === 0)) ?? FIGURES.at(-1)!;
    out.push(text);
    at += ticks;
  }
  return out;
}

/** Écrit des notes qui se suivent sur tant de mesures, silences compris, comme dans `SongSource.melody`. */
export function layNotes(notes: readonly { readonly from: number; readonly to: number; readonly name: string }[], count: number, bar: number): string {
  const cells = Array.from({ length: count }, (): string[] => []);
  const write = (from: number, to: number, name?: string): void => {
    for (let tick = from; tick < to;) {
      const i = Math.floor(tick / bar);
      const stop = Math.min(to, (i + 1) * bar);
      const values = figures(tick - i * bar, stop - i * bar, bar, !name);
      values.forEach((v, k) => cells[i]!.push(name ? `${name}:${v}${stop < to || k < values.length - 1 ? "~" : ""}` : `r:${v}`));
      tick = stop;
    }
  };
  let done = 0;
  for (const n of notes) {
    write(done, n.from);
    write(n.from, n.to, n.name);
    done = n.to;
  }
  write(done, count * bar);
  return cells.map((c) => c.join(" ")).join(" | ");
}

// ── Grille ────────────────────────────────────────────────────────────────────────────────────────────────────

const QUALITIES: readonly (readonly [quality: string, pcs: readonly number[]])[] = [
  ["", [0, 4, 7]], ["m", [0, 3, 7]], ["7", [0, 4, 7, 10]], ["m7", [0, 3, 7, 10]], ["maj7", [0, 4, 7, 11]], ["m7b5", [0, 3, 6, 10]],
];
/** Sans accords écrits : pour chaque mesure, l'accord qui contient le mieux ce qui s'y joue. `fifths` : armure réelle. */
function harmonise(notes: readonly { readonly at: number; readonly end: number; readonly pc: number }[], count: number, bar: number, fifths: number): string[] {
  const tonic = (((fifths * 7) % 12) + 12) % 12;
  const scale = [0, 2, 4, 5, 7, 9, 11].map((i) => (tonic + i) % 12);
  const favourites = new Set([`${tonic}`, `${(tonic + 7) % 12}7`, `${(tonic + 5) % 12}`, `${(tonic + 2) % 12}m7`, `${(tonic + 9) % 12}m7`, `${(tonic + 9) % 12}m`]);
  let before = "";
  return Array.from({ length: count }, (_, i) => {
    const weight = Array.from({ length: 12 }, () => 0);
    for (const n of notes) {
      const shared = Math.min(n.end, (i + 1) * bar) - Math.max(n.at, i * bar);
      if (shared > 0) weight[n.pc]! += shared * (n.at === i * bar ? 1.6 : 1);
    }
    const sum = weight.reduce((a, b) => a + b, 0);
    if (sum === 0) return before;
    let best = "";
    let most = -Infinity;
    for (let root = 0; root < 12; root++)
      for (const [quality, pcs] of QUALITIES) {
        const tones = pcs.map((x) => (root + x) % 12);
        const inside = tones.reduce((s, pc) => s + weight[pc]!, 0) / sum;
        const strange = tones.filter((pc) => !scale.includes(pc)).length;
        const name = `${root}${quality}`;
        const score = inside + weight[root]! / sum / 4 - strange * 0.12 - (pcs.length > 3 ? 0.06 : 0) + (favourites.has(name) ? 0.14 : 0);
        if (score > most) { most = score; best = spell(placeOfPc(root, fifths), -6, 6) + quality; }
      }
    return (before = best);
  });
}
/** L'orthographe d'une note la plus proche de l'armure. */
export function placeOfPc(pc: number, fifths: number): number {
  const place = (((pc * 7) % 12) + 12) % 12;
  return place > fifths + 6 ? place - 12 : place;
}

/** Les accords d'une mesure, un par moitié ou par temps seulement s'ils changent. */
function cellOf(names: readonly string[]): string {
  if (names.every((n) => n === names[0])) return names[0]!;
  if (names.length === 4 && names[0] === names[1] && names[2] === names[3]) return `${names[0]} ${names[2]}`;
  return names.join(" ");
}

// ── Morceau ───────────────────────────────────────────────────────────────────────────────────────────────────

/** La partie à jouer, d'après son nom : celle de l'instrument, sinon celle qui a l'air de porter la mélodie. */
const OWN: Readonly<Record<InstrumentId, RegExp>> = { sax: /sax|melod|mélod|voice|voix|chant|lead|solo/i, trompette: /trumpet|trompette|cornet|bugle|fl[uü]gel/i };
/** Premiers réglages : la partie à jouer, si elle est nommée, et le style écrit sur la partition. */
export function firstChoice(sheet: Sheet, fileName = "", instrument: InstrumentId = "sax"): SheetChoice {
  const part = Math.max(0, [OWN[instrument], OWN.sax].map((own) => sheet.parts.findIndex((p) => own.test(p.name))).find((i) => i >= 0) ?? 0);
  const about = `${sheet.words} ${sheet.title.toLowerCase()}`;
  const style: Style = /bossa|samba|latin/.test(about) ? "bossa" : /ragtime|\brag\b/.test(about) ? "ragtime" : /manouche|gypsy/.test(about) ? "manouche"
    : /funk/.test(about) ? "funk" : /soul|r ?& ?b|gospel/.test(about) ? "soul" : /dixie|new orleans|march/.test(about) ? "nouvelle-orleans" : "swing";
  const { scale, beats } = meterOf(sheet.parts[part]!);
  const slow = /ballad|lent|slow/.test(about);
  const bpm = Math.min(300, Math.max(40, Math.round(sheet.bpm !== undefined ? sheet.bpm * scale : slow ? 72 : STYLES[style].bpm)));
  // Un thème court se rejoue, pour durer comme les morceaux du jeu : une minute et quart environ.
  const { bar, long } = loopOf(sheet.parts[part]!);
  const missing = (times: number): number => Math.abs(((INTRO + 1 + (times * long) / bar) * beats * 60) / bpm - 75);
  const times = Array.from({ length: MOST_TIMES }, (_, i) => i + 1).reduce((best, n) => (missing(n) < missing(best) ? n : best));
  return {
    part, written: writtenFor(sheet, part), style, title: (sheet.title || fileName.replace(/\.\w+$/, "").replace(/[_-]+/g, " ")).trim().slice(0, 60) || "Ma partition", bpm, times,
  };
}

/** Pour qui une partie muette est écrite : son armure comparée à celle du piano, ou à défaut les mots de la page. */
function writtenFor(sheet: Sheet, index: number): Written {
  const part = sheet.parts[index]!;
  if (sheet.parts.length > 1) return ({ 3: "mib", 2: "sib" } as const)[(((part.fifths - sheet.parts.at(-1)!.fifths) % 12) + 12) % 12] ?? "do";
  const who = `${part.name} ${sheet.title} ${sheet.words}`.toLowerCase();
  return /alto sax|sax\w* alto|\bmi ?(♭|b\b|bémol)|\be ?(♭|b\b|-?flat)/.test(who) ? "mib"
    : /t[eé]nor sax|sax\w* t[eé]nor|soprano sax|sax\w* soprano|trumpet|trompette|clarinet|\bsi ?(♭|b\b|bémol)|\bb ?(♭|b\b|-?flat)/.test(who) ? "sib" : "do";
}

/** Même contenu, même identifiant : une partition ajoutée deux fois garde ses records. Le style y est, pour le décor. */
function idOf(style: Style, text: string): string {
  let hash = 5381;
  for (const c of text) hash = (Math.imul(hash, 33) ^ c.codePointAt(0)!) >>> 0;
  return `${MINE}${style}-${hash.toString(36)}`;
}
const MINE = "partition-";
export const isMine = (song: { readonly id: string }): boolean => song.id.startsWith(MINE);

/** Mesures d'introduction ajoutées quand la partition commence tout de suite. */
const INTRO = 2;
const LONGEST = 500;

export function songFromSheet(file: Sheet, choice: SheetChoice, instrument: InstrumentId = "sax"): SongSource {
  if (!file.parts[choice.part]) throw new SheetError("Cette partie n'existe pas.");
  const once = saysNothing(file.parts[choice.part]!) ? heardAs(file, file.parts[choice.part]!.fifths, HEARD[choice.written]) : file;
  const loop = loopOf(once.parts[choice.part]!);
  const sheet = replayed(once, choice.part, choice.times);
  const part = sheet.parts[choice.part]!;
  const { scale, beats } = meterOf(part);
  const style = beats === 4 ? choice.style : "swing";
  const bar = beats * TICKS;
  const pickup = part.pickup * scale;
  const written = part.notes[0]!.tick * scale;
  const lead = pickup > 0 ? INTRO * bar - pickup : written >= bar ? 0 : INTRO * bar;
  const at = (tick: number): number => lead + tick * scale;

  // Hauteurs : du fichier au son réel, puis à la note écrite de l'instrument.
  const player = INSTRUMENTS[instrument];
  const up = part.transpose - player.transposition;
  const fifths = keyOf(part);
  const shift = fifthsUp(fifths, up);
  const midiOf = (p: SheetPart["notes"][number]["pitch"]): number => pitchToMidi(parsePitch(`${p.step}4`)) + p.alter + 12 * (p.octave - 4) + up;
  const octaves = octavesFor(part.notes.map((n) => midiOf(n.pitch)), player, up === 0);
  const nameOf = (p: SheetPart["notes"][number]["pitch"]): string => {
    let midi = midiOf(p) + 12 * octaves;
    while (midi > player.highest) midi -= 12;
    while (midi < player.lowest) midi += 12;
    const letter = spell(placeOf(p.step, p.alter) + shift, -8, 12);
    return letter + Math.round((midi - pitchToMidi(parsePitch(`${letter}0`))) / 12);
  };

  const snap = snapper(part.notes.flatMap((n) => [at(n.tick), at(n.tick + n.ticks)]));
  const line = part.notes.map((n) => ({ from: snap(at(n.tick)), to: snap(at(n.tick + n.ticks)), name: nameOf(n.pitch) }));
  const notes = line.map((n, i) => ({ ...n, to: Math.min(n.to, line[i + 1]?.from ?? n.to) })).filter((n) => n.to > n.from);
  if (notes.length === 0) throw new SheetError("Il n'y a aucune note dans cette partition.");

  /** Mesures du morceau, puis une dernière pour que l'orchestre conclue. */
  const count = Math.ceil(Math.max(notes.at(-1)!.to, at(part.ticks)) / bar - 1e-6) + 1;
  if (count > LONGEST) throw new SheetError(choice.times > 1 ? `Avec le thème joué ${choice.times} fois, ce serait trop long : ${count} mesures.` : `Cette partition est trop longue : ${count} mesures, reprises comprises.`);
  // Une dernière note tenue jusqu'au bout se tient encore sur l'accord de fin : le sax et l'orchestre finissent ensemble.
  const held = notes.at(-1)!;
  if (held.to === (count - 1) * bar && held.to - held.from >= bar / 2) held.to = count * bar;
  const melody = layNotes(notes, count, bar);

  const tune = Math.ceil((lead + pickup) / bar - 1e-6);
  const concertFifths = fifths + fifthsUp(fifths, part.transpose);
  const ends = part.notes.at(-1)!.pitch;
  const chords = gridOf(sheet, part, { at, tune, count, bar, beats, concertFifths, intro: lead > 0, last: (((midiOf(ends) + player.transposition) % 12) + 12) % 12 });
  const bpm = Math.round(choice.bpm);
  const sections = sectionsOf(part, at, tune, count, bar, {
    from: Math.round(at(loop.from) / bar), bars: Math.round(loop.long / loop.bar), times: choice.times,
  }, groupOf(chords.slice(tune, count - 1)));
  /** Le sax se tait longtemps dans cette mesure : si l'orchestre s'arrêtait aussi, on croirait à une panne. */
  const empty = (i: number): boolean => {
    const inside = notes.filter((n) => n.to > i * bar && n.from < (i + 1) * bar);
    const rests = [...inside.map((n) => n.from), (i + 1) * bar].map((from, k) => from - (inside[k - 1]?.to ?? i * bar));
    return (Math.max(...rests) / TICKS) * (60 / bpm) > 1.2;
  };
  const arrangement = planOf(sections, tune, count, style, bpm, beats, empty);
  const song: SongSource = {
    id: idOf(style, choice.title + melody), title: choice.title.trim().slice(0, 60) || "Ma partition", credit: sheet.composer || "Partition ajoutée par toi", level: "Moyen", mood: "Ta partition",
    preview: { from: tune + 1, to: Math.min(count, tune + 8) }, reed: "2½", bpm, beats, beatUnit: 4, swing: swingOf(style, bpm),
    fifths: fifths + shift, melody, chords: chords.join(" | "), sections, style, arrangement: arrangement.join(" | "),
    ...(instrument !== "sax" && { instrument }),
  };
  const level = levelFor(effortOf(song));
  return { ...song, level, reed: { Facile: "2", Moyen: "2½", Difficile: "3" }[level] as SongSource["reed"] };
}

/** La même partition, pour un instrument qui sonne `heard` demi-tons plus haut que ce qu'il lit. Le piano, lui, a une autre armure. */
const heardAs = (sheet: Sheet, fifths: number, heard: number): Sheet => ({
  ...sheet, parts: sheet.parts.map((p) => ({
    ...p, transpose: p.transpose || (p.fifths === fifths ? heard : 0), chordTranspose: p.chordTranspose || (p.chordFifths === fifths ? heard : 0),
  })),
});

interface Frame {
  at(tick: number): number;
  /** Première mesure de la partition, après l'introduction. */
  readonly tune: number;
  readonly count: number;
  readonly bar: number;
  readonly beats: number;
  readonly concertFifths: number;
  readonly intro: boolean;
  /** Dernière note du morceau, en hauteur réelle, 0 = do. */
  readonly last: number;
}

function gridOf(sheet: Sheet, part: SheetPart, f: Frame): string[] {
  const { tune, count, bar, beats, concertFifths } = f;
  const up = fifthsUp(part.chordFifths, part.chordTranspose);
  const rootOf = (r: SheetChord["root"]): string => spell(placeOf(r.step, r.alter) + up, -6, 6);
  // Do7sus4 = sol mineur 7 sur une basse de do.
  const nameOf = (c: SheetChord): string => (c.quality === SUS ? `${spell(placeOf(c.root.step, c.root.alter) + up + 1, -6, 6)}m7/${rootOf(c.bass ?? c.root)}`
    : rootOf(c.root) + c.quality + (c.bass ? `/${rootOf(c.bass)}` : ""));
  let cells: string[];
  if (part.chords.length > 0) {
    const known = part.chords.map((c) => ({ beat: Math.round(f.at(c.tick) / TICKS), name: nameOf(c) }));
    let next = 0;
    let now = known[0]!.name;
    cells = Array.from({ length: count }, (_, i) => cellOf(Array.from({ length: beats }, (_, b) => {
      while (next < known.length && known[next]!.beat <= i * beats + b) now = known[next++]!.name;
      return now;
    })));
  } else {
    const everything = sheet.parts.flatMap((p) => p.everything.map((n) => ({
      at: f.at(n.tick), end: f.at(n.tick + n.ticks), pc: (((pitchToMidi(parsePitch(`${n.pitch.step}4`)) + n.pitch.alter + p.transpose) % 12) + 12) % 12,
    })));
    cells = harmonise(everything, count, bar, concertFifths);
    const first = cells.find((c) => c !== "") ?? spell(concertFifths, -6, 6);
    cells = cells.map((c) => c || first);
  }

  const start = cells[tune]!.split(" ")[0]!;
  const root = /^[A-G][#b]?/.exec(start)![0];
  if (f.intro) {
    // Le premier accord, puis sa dominante, qui appelle le thème.
    cells[0] = start;
    cells[tune - 1] = `${spell(placeOf(root[0]!, { "#": 1, b: -1 }[root[1] ?? ""] ?? 0) + 1, -6, 6)}7`;
  }
  // La dernière mesure revient à la maison : l'accord final s'il porte la dernière note, sinon la tonique.
  const final = cells[count - 2]!.split(" ").at(-1)!.replace(/\/.*$/, "");
  const tonic = spell(concertFifths, -6, 6);
  const settled = /^[A-G][#b]?(m|6|m6|maj7|m7)?$/.test(final) && parseChords(final).intervals.slice(0, 3).some((i) => (parseChords(final).root + i) % 12 === f.last);
  const blues = final === `${tonic}7` || final === `${tonic}9` || final === `${tonic}13`;
  cells[count - 1] = settled ? final : blues ? `${tonic}6` : start === `${spell(concertFifths + 3, -6, 6)}m` || start === `${spell(concertFifths + 3, -6, 6)}m7` ? start : tonic;
  return cells;
}

/** Mesures par groupe : douze si la grille se répète comme un blues, huit sinon. */
function groupOf(chords: readonly string[]): number {
  const alike = (gap: number): number => chords.slice(gap).filter((c, i) => c === chords[i]).length / (chords.length - gap);
  return chords.length >= 24 && chords.length % 12 === 0 && alike(12) > 0.8 && alike(12) > alike(8) ? 12 : 8;
}

/** Les parties à travailler : les lettres de la partition, ou des groupes de mesures. Chaque tour recommence les siennes. */
function sectionsOf(
  part: SheetPart, at: (tick: number) => number, tune: number, count: number, bar: number,
  loop: { readonly from: number; readonly bars: number; readonly times: number }, group: number,
): Section[] {
  const starts = new Map<number, string>();
  for (const m of part.marks) {
    const i = Math.max(tune, Math.round(at(m.tick) / bar));
    if (i < count - 1 && !starts.has(i)) starts.set(i, m.name.slice(0, 24));
  }
  if (!starts.has(tune)) starts.set(tune, "");
  const borders = [...starts].sort((a, b) => a[0] - b[0]);
  const sections: Section[] = tune > 0 ? [{ name: "Introduction", from: 1, to: tune }] : [];
  /** Numéro sur la partition d'une mesure du morceau. */
  const numberOf = (i: number): number => i - tune + 1 - loop.bars * Math.max(0, Math.min(loop.times - 1, Math.floor((i - loop.from) / loop.bars)));
  const used = new Map<string, number>();
  borders.forEach(([from, mark], k) => {
    const end = borders[k + 1]?.[0] ?? count;
    for (let i = from; i < end;) {
      // Pas de petit reste : une partie fait de quatre à douze mesures. La mesure ajoutée pour la fin ne compte pas.
      const to = end - i <= 13 && (end - i <= 12 || end === count) ? end : i + group;
      const name = mark || `Mesures ${numberOf(i)} à ${numberOf(Math.min(to, count - 1) - 1)}`;
      const times = (used.get(name) ?? 0) + 1;
      used.set(name, times);
      sections.push({ name: times > 1 ? `${name}, ${times}e fois` : name, from: i + 1, to });
      i = to;
    }
  });
  return sections;
}

/**
 * Le plan de l'orchestre, sur le modèle des classiques du jeu : un début léger, un seul coup puis le sax tout seul avant le retour,
 * un final plus fort, et deux coups secs avant l'accord de fin. Une ballade ou une soul ne s'arrête jamais.
 */
function planOf(sections: readonly Section[], tune: number, count: number, style: Style, bpm: number, beats: number, empty: (bar: number) => boolean): string[] {
  const parts = sections.filter((s) => s.from > tune);
  const last = parts.length - 1;
  const ballad = bpm < 100 && !["soul", "ragtime", "funk", "house"].includes(style);
  const calm = ballad || style === "soul";
  /** Dernières mesures où l'orchestre s'arrête : avant le final et, si c'est long, à mi-chemin. */
  const breaks = new Set(calm || last < 1 ? [] : [parts[last - 1]!.to, ...(last >= 5 ? [parts[Math.floor((last + 1) / 2) - 1]!.to] : [])]);
  /** Dernière mesure du thème, s'il la joue autrement que les précédentes. */
  const close = ballad ? "light" : calm || beats === 3 || style === "funk" ? "" : "stop";
  return Array.from({ length: count }, (_, i) => {
    if (i === count - 1) return "end";
    if (i === count - 2 && close) return close;
    if (breaks.has(i + 1) && !empty(i)) return "break+";
    const k = parts.findIndex((s) => i + 1 <= s.to);
    const mode = i < tune || (k === 0 && last > 0) ? "light" : k === last && last >= 2 && !ballad ? "shout" : "groove";
    const relaunch = i + 1 === (i < tune ? tune : k === last ? count - (close ? 2 : 1) : parts[k]!.to);
    return relaunch ? `${mode}+` : mode;
  });
}
