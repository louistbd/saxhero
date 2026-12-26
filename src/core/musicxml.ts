/**
 * Lecture d'une partition MusicXML, le format d'échange de MuseScore, Finale ou Sibelius.
 * On en garde une seule voix, celle du haut, et les accords chiffrés. Reprises et renvois sont déroulés.
 */
import { TICKS } from "./notation";
import { plainText } from "./text";
import { all, child, parseXml, textAt, type XmlNode } from "./xml";

/** Ce que le joueur doit savoir : le message s'affiche tel quel. */
export class SheetError extends Error {}

/** Une hauteur telle qu'elle est écrite dans le fichier ; `alter` peut valoir ±2. */
export interface SheetPitch {
  readonly step: string;
  readonly alter: number;
  readonly octave: number;
}
export interface SheetNote {
  readonly tick: number;
  readonly ticks: number;
  readonly pitch: SheetPitch;
}
export interface SheetChord {
  readonly tick: number;
  readonly root: Omit<SheetPitch, "octave">;
  readonly bass?: Omit<SheetPitch, "octave"> | undefined;
  /** Suffixe connu de `parseChords` : « m7 », « maj7 »… ou `SUS`. */
  readonly quality: string;
}
export interface SheetPart {
  readonly name: string;
  /** Demi-tons de la note écrite à la note réelle : -9 pour l'alto, 0 en ut. */
  readonly transpose: number;
  readonly fifths: number;
  readonly beats: number;
  readonly beatType: number;
  /** La mélodie : une note à la fois, dans l'ordre où on les joue. */
  readonly notes: readonly SheetNote[];
  /** Toutes les notes, accords et autres voix compris. */
  readonly everything: readonly SheetNote[];
  readonly chords: readonly SheetChord[];
  /** Transposition de la partie où les accords sont écrits. */
  readonly chordTranspose: number;
  readonly chordFifths: number;
  /** Lettres de repère : A, B, Pont… */
  readonly marks: readonly { readonly tick: number; readonly name: string }[];
  /** Durée de la levée ; 0 s'il n'y en a pas. */
  readonly pickup: number;
  readonly ticks: number;
}
export interface Sheet {
  readonly title: string;
  readonly composer: string;
  /** Noires par minute, si le fichier le dit. */
  readonly bpm: number | undefined;
  /** Indications écrites (« Medium swing »), en minuscules. */
  readonly words: string;
  /** Vient d'un fichier MIDI : les hauteurs sont celles qu'on entend, même pour un alto, et la première partie est la plus chantante. */
  readonly concert?: boolean;
  readonly parts: readonly SheetPart[];
}

/** Accord suspendu : la quarte à la place de la tierce. Se joue comme un accord de septième mineure posé sur une autre basse. */
export const SUS = "sus";
const KINDS: ReadonlyMap<string, string> = new Map(Object.entries({
  major: "", minor: "m", augmented: "aug", diminished: "dim", dominant: "7", "major-seventh": "maj7", "minor-seventh": "m7",
  "diminished-seventh": "dim7", "augmented-seventh": "aug", "half-diminished": "m7b5", "major-minor": "m6", "minor-major": "m6", "major-sixth": "6",
  "minor-sixth": "m6", "dominant-ninth": "9", "major-ninth": "maj7", "minor-ninth": "m7", "dominant-11th": "9", "major-11th": "maj7",
  "minor-11th": "m7", "dominant-13th": "13", "major-13th": "maj7", "minor-13th": "m7", "suspended-second": "", "suspended-fourth": SUS,
}));

/** L'accord connu le plus proche : les couleurs que l'orchestre ne sait pas jouer sont laissées de côté. */
function qualityOf(harmony: XmlNode): string {
  // Un nom inconnu garde au moins sa tierce.
  const kind = textAt(harmony, "kind");
  const quality = KINDS.get(kind) ?? (/minor/.test(kind) || /^(m(?!a)|-)/.test(child(harmony, "kind")?.attributes.get("text") ?? "") ? "m" : "");
  const altered = (value: number, alter: number): boolean =>
    all(harmony, "degree").some((d) => Number(textAt(d, "degree-value")) === value && Number(textAt(d, "degree-alter")) === alter);
  if (quality === "m7" && altered(5, -1)) return "m7b5";
  if (quality === "7" && altered(5, 1)) return "aug";
  // Une neuvième ou une treizième altérée jurerait avec la note normale.
  if (quality === "9" && (altered(9, -1) || altered(9, 1))) return "7";
  if (quality === "13" && (altered(13, -1) || altered(9, -1) || altered(9, 1))) return "7";
  return quality;
}

interface Flow {
  repeatStart?: boolean;
  /** Nombre de passages d'une reprise. */
  repeatEnd?: number;
  /** Numéros de la case (1, 2…) où se trouve la mesure. */
  endings?: readonly number[];
  /** Une partie commence ici, ou finit ici : double barre, reprise. */
  begins?: boolean;
  ends?: boolean;
  segno?: boolean;
  /** Le signe de coda, qui veut dire « vas-y » la première fois et « c'est ici » la seconde. */
  sign?: boolean;
  coda?: boolean;
  toCoda?: boolean;
  daCapo?: boolean;
  dalSegno?: boolean;
  fine?: boolean;
}
interface Bar {
  readonly notes: (SheetNote & { readonly voice: string; readonly tieStop: boolean; readonly tieStart: boolean })[];
  readonly chords: SheetChord[];
  readonly marks: string[];
  readonly flow: Flow;
  /** Durée de ce qui y est écrit. */
  filled: number;
  /** Mesure annoncée comme incomplète. */
  readonly partial: boolean;
}

// ── Ce qu'un fichier a le droit de dire ───────────────────────────────────────────────────────────────────────
// Il vient de n'importe où : une valeur impossible est ignorée, comme si elle n'était pas écrite.

/** Valeur du métronome, en noires. */
const UNITS: ReadonlyMap<string, number> = new Map([["whole", 4], ["half", 2], ["quarter", 1], ["eighth", 0.5]]);
/** Au-delà, le fichier est abîmé : un grand orchestre n'a pas cent parties, ni une partie vingt mille notes. */
const MOST_PARTS = 200;
const MOST_BARS = 5000;
const MOST_NOTES = 40_000;
export const tooManyNotes = (most: number): SheetError => new SheetError(`Il y a trop de notes dans ce fichier : plus de ${most.toLocaleString("fr-FR")}.`);
const within = (value: number, low: number, high: number): number | undefined => (value >= low && value <= high ? value : undefined);
/** La lettre et l'altération d'une note ou d'un accord. */
function letterOf(node: XmlNode | undefined, of: "" | "root-" | "bass-" = ""): SheetChord["root"] | undefined {
  const step = textAt(node, `${of}step`);
  const alter = within(Math.round(Number(textAt(node, `${of}alter`)) || 0), -2, 2);
  return /^[A-G]$/.test(step) && alter !== undefined ? { step, alter } : undefined;
}
function pitchOf(node: XmlNode | undefined): SheetPitch | undefined {
  const [letter, octave] = [letterOf(node), textAt(node, "octave")];
  return letter && /^\d$/.test(octave) ? { ...letter, octave: Number(octave) } : undefined;
}
/** « 3+2 » : les groupes s'ajoutent. */
function meterOf(time: XmlNode | undefined): Meter | undefined {
  const beats = within(textAt(time, "beats").split("+").reduce((sum, x) => sum + Number(x), 0), 1, 64);
  const beatType = Number(textAt(time, "beat-type"));
  return beats !== undefined && Number.isInteger(beats) && [1, 2, 4, 8, 16, 32, 64].includes(beatType) ? { beats, beatType } : undefined;
}

/** Les mesures dans l'ordre où on les joue : reprises, cases, da capo, coda. */
export function playOrder(flow: readonly Flow[]): number[] {
  /** Dernier numéro des cases voisines : combien de fois on passe. */
  const passes = (i: number): number => {
    let [from, to] = [i, i];
    while (flow[from - 1]?.endings) from--;
    while (flow[to + 1]?.endings) to++;
    return Math.max(2, ...flow.slice(from, to + 1).flatMap((f) => f.endings ?? []));
  };
  const order: number[] = [];
  let [i, start, pass, jumped] = [0, 0, 1, false];
  while (i < flow.length && order.length < 1500) {
    const f = flow[i]!;
    if (f.repeatStart && start !== i) [start, pass] = [i, 1];
    if (f.endings && !f.endings.includes(jumped ? passes(i) : pass)) { i++; continue; }
    order.push(i);
    if (jumped && f.fine) break;
    const coda = flow.findIndex((x) => x.coda);
    if (jumped && f.toCoda && coda > i) { i = coda; continue; }
    if (f.repeatEnd && !jumped && pass < (f.endings ? passes(i) : f.repeatEnd)) { pass++; i = start; continue; }
    if (f.repeatEnd || (f.endings && !flow[i + 1]?.endings)) [start, pass] = [i + 1, 1];
    if (!jumped && (f.daCapo || f.dalSegno)) {
      jumped = true;
      i = f.dalSegno ? Math.max(0, flow.findIndex((x) => x.segno)) : 0;
      continue;
    }
    i++;
  }
  return order;
}

const heightOf = (p: SheetPitch): number => 12 * p.octave + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[p.step]! + p.alter;

/** Une seule note à la fois : à chaque instant, la plus haute. */
function topLine(notes: readonly SheetNote[]): SheetNote[] {
  const line: SheetNote[] = [];
  for (const n of [...notes].sort((a, b) => a.tick - b.tick || heightOf(b.pitch) - heightOf(a.pitch))) {
    const last = line.at(-1);
    if (last && n.tick < last.tick + last.ticks - 1e-6) {
      if (n.tick <= last.tick + 1e-6 || heightOf(n.pitch) < heightOf(last.pitch)) continue;
      line[line.length - 1] = { ...last, ticks: n.tick - last.tick };
    }
    line.push(n);
  }
  return line;
}

/** La liste rangée sous ce nom, neuve la première fois. */
export function listIn<K, V>(map: Map<K, V[]>, key: K): V[] {
  let list = map.get(key);
  if (!list) map.set(key, list = []);
  return list;
}

/** La voix principale : la plus haute de celles qui jouent vraiment. */
function leadVoice(notes: readonly { readonly voice: string; readonly pitch: SheetPitch }[]): string {
  const voices = new Map<string, number[]>();
  for (const n of notes) listIn(voices, n.voice).push(heightOf(n.pitch));
  const most = Math.max(...[...voices.values()].map((v) => v.length));
  const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
  return [...voices].filter(([, v]) => v.length >= most / 2).sort((a, b) => mean(b[1]) - mean(a[1]))[0]![0];
}

interface Found { bpm: number | undefined; words: string[] }
interface Meter { readonly beats: number; readonly beatType: number }
interface RawPart {
  readonly name: string;
  readonly transpose: number;
  readonly fifths: number;
  readonly bars: readonly Bar[];
  /** Mesure en vigueur à chaque mesure. */
  readonly meters: readonly Meter[];
  /** Le fichier donne un chiffrage (3/4, 4/4…). */
  readonly timed: boolean;
}

function readPart(part: XmlNode, name: string, found: Found): RawPart {
  let divisions = 1;
  let transpose = 0;
  let fifths: number | undefined;
  let meter: Meter = { beats: 4, beatType: 4 };
  let timed = false;
  const meters: Meter[] = [];
  const bars: Bar[] = [];
  let ending: readonly number[] | undefined;

  const readSound = (sound: XmlNode | undefined, flow: Flow): void => {
    if (!sound) return;
    const a = sound.attributes;
    const tempo = Number(a.get("tempo"));
    if (tempo > 0) found.bpm ??= tempo;
    if (a.get("dacapo") === "yes") flow.daCapo = true;
    if (a.has("dalsegno")) flow.dalSegno = true;
    if (a.has("tocoda")) flow.toCoda = true;
    if (a.has("coda")) flow.coda = true;
    if (a.has("segno")) flow.segno = true;
    if (a.has("fine")) flow.fine = true;
  };

  for (const measure of all(part, "measure")) {
    const bar: Bar = { notes: [], chords: [], marks: [], flow: {}, filled: 0, partial: measure.attributes.get("implicit") === "yes" };
    const { flow } = bar;
    let cursor = 0;
    let lastStart = 0;
    let longest = 0;
    let closing = false;
    const length = (node: XmlNode): number => Math.max(0, ((Number(textAt(node, "duration")) || 0) / divisions) * TICKS);

    for (const e of measure.children) {
      if (e.name === "attributes") {
        divisions = within(Number(textAt(e, "divisions")), 1, 1e6) ?? divisions;
        const key = textAt(e, "key", "fifths");
        if (key !== "") fifths ??= within(Math.round(Number(key)), -11, 11);
        const time = meterOf(child(e, "time"));
        if (time) { meter = time; timed = true; }
        const move = child(e, "transpose");
        if (move) transpose = within(Math.round((Number(textAt(move, "chromatic")) || 0) + 12 * (Number(textAt(move, "octave-change")) || 0)), -48, 48) ?? transpose;
      } else if (e.name === "note") {
        if (child(e, "grace")) continue;
        const ticks = length(e);
        const stacked = !!child(e, "chord");
        const tick = stacked ? lastStart : cursor;
        if (!stacked) { lastStart = cursor; cursor += ticks; longest = Math.max(longest, cursor); }
        const pitch = pitchOf(child(e, "pitch"));
        // Une barre oblique dans une grille de solo veut dire « improvise », pas « joue un si ».
        if (!pitch || child(e, "cue") || /slash/.test(textAt(e, "notehead")) || ticks <= 0 || Number(textAt(e, "staff") || 1) !== 1) continue;
        bar.notes.push({
          tick, ticks, pitch, voice: textAt(e, "voice") || "1", tieStop: hasTie(e, "stop"), tieStart: hasTie(e, "start"),
        });
      } else if (e.name === "backup") cursor = Math.max(0, cursor - length(e));
      else if (e.name === "forward") { cursor += length(e); longest = Math.max(longest, cursor); }
      else if (e.name === "harmony") {
        const root = letterOf(child(e, "root"), "root-");
        if (!root || textAt(e, "kind") === "none") continue;
        const offset = ((Number(textAt(e, "offset")) || 0) / divisions) * TICKS;
        bar.chords.push({
          tick: Math.max(0, cursor + offset), quality: qualityOf(e), root, bass: letterOf(child(e, "bass"), "bass-"),
        });
      } else if (e.name === "sound") readSound(e, flow);
      else if (e.name === "direction") {
        readSound(child(e, "sound"), flow);
        for (const type of all(e, "direction-type")) {
          if (child(type, "segno")) flow.segno = true;
          if (child(type, "coda")) flow.sign = true;
          for (const r of all(type, "rehearsal")) if (r.text.trim()) bar.marks.push(r.text.trim());
          const words = all(type, "words").map((w) => w.text.trim()).join(" ").trim();
          if (words) found.words.push(words.toLowerCase());
          const back = /^dc\b|\bd\. ?c\b|\bda\s+capo\b/i.test(words) ? "daCapo" : /^ds\b|\bd\. ?s\b|\bdal\s+segno\b/i.test(words) ? "dalSegno" : undefined;
          if (back) flow[back] = true;
          else if (/\bto coda\b/i.test(words)) flow.toCoda = true;
          if (/^fine\W*$/i.test(words)) flow.fine = true;
          if ([words, ...all(type, "rehearsal").map((r) => r.text)].some((w) => /^\W*coda\W*$/i.test(w))) flow.coda = true;
          const metronome = child(type, "metronome");
          const perMinute = Number(/[\d.]+/.exec(textAt(metronome, "per-minute"))?.[0]);
          const unit = UNITS.get(textAt(metronome, "beat-unit"));
          if (perMinute > 0 && unit) found.bpm ??= perMinute * unit * (child(metronome, "beat-unit-dot") ? 1.5 : 1);
        }
      } else if (e.name === "barline") {
        const mark = child(e, "ending");
        const type = mark?.attributes.get("type");
        if (type === "start") ending = (mark!.attributes.get("number") ?? "1").split(/[\s,]+/).map(Number).filter((n) => n > 0);
        else if (type) closing = true;
        if (/light-|heavy-/.test(textAt(e, "bar-style"))) flow[e.attributes.get("location") === "left" ? "begins" : "ends"] = true;
        const repeat = child(e, "repeat")?.attributes;
        if (repeat?.get("direction") === "forward") flow.repeatStart = true;
        if (repeat?.get("direction") === "backward") flow.repeatEnd = Number(repeat.get("times")) || 2;
      }
    }
    if (ending?.length) flow.endings = ending;
    if (closing) ending = undefined;

    bar.filled = longest;
    meters.push(meter);
    bars.push(bar);
  }
  return { name, transpose, fifths: fifths ?? 0, bars, meters, timed };
}

const hasTie = (note: XmlNode, type: string): boolean => all(note, "tie").some((t) => t.attributes.get("type") === type);
const lengthOf = (m: Meter): number => (m.beats * TICKS * 4) / m.beatType;

/** Sans chiffrage dans le fichier, la durée la plus courante des mesures le donne. */
function usualMeter(filled: readonly number[]): Meter {
  const beats = filled.map((f) => Math.round(f / TICKS)).filter((b) => b >= 2 && b <= 5);
  const count = (b: number): number => beats.filter((x) => x === b).length;
  return { beats: [4, 3, 2, 5].reduce((best, b) => (count(b) > count(best) ? b : best)), beatType: 4 };
}

/** Une mesure telle qu'on la joue : son début et sa durée. `over` : une levée, posée sur la fin de ce qui précède. */
interface Step { readonly index: number; readonly at: number; readonly length: number; readonly over: boolean }

/**
 * Place chaque mesure jouée sans jamais décaler les barres. Une mesure trop courte se complète avec sa voisine si elles font la paire,
 * sinon avec du silence : une note mal lue sur une photo ne doit pas décaler tout le reste. Une levée au début d'une partie prend la fin
 * de la mesure d'avant, ou la fin d'une mesure de plus si la place est prise.
 */
function layOut(order: readonly number[], raws: readonly RawPart[], flow: readonly Flow[], filled: readonly number[], whole: readonly number[]): { steps: Step[]; pickup: number; ticks: number } {
  const steps: Step[] = [];
  const notesOf = (r: RawPart, index: number): Bar["notes"] => r.bars[index]?.notes ?? [];
  let pickup = 0;
  let now = 0;
  /** Première moitié d'une mesure écrite en deux fois, par exemple coupée par une reprise. */
  let half = 0;
  order.forEach((index, k) => {
    const [f, w] = [filled[index]!, whole[index]!];
    const put = (length: number, at = now, over = false): void => { steps.push({ index, at, length, over }); };
    const pair = (a: number): boolean => a > 0 && Math.abs(a + f - w) < 1e-6;
    const next = order[k + 1];
    if (f <= 0 || f > w - 1e-6) { put(Math.max(1, Math.round(f / w)) * w); now += steps.at(-1)!.length; half = 0; return; }
    if (pair(half)) { put(f); now += f; half = 0; return; }
    if (next !== undefined && pair(filled[next]!)) { put(f); now += f; half = f; return; }
    half = 0;
    if (k === 0) { put(f); now = pickup = f; return; }
    const { begins, repeatStart, segno, endings } = flow[index]!;
    const starts = begins || repeatStart || segno || flow[index - 1]?.ends || flow[index - 1]?.repeatEnd || raws.some((r) => r.bars[index]?.partial || r.bars[index]?.marks.length);
    const players = raws.filter((r) => notesOf(r, index).length > 0);
    if (players.length === 0 || (index > 0 && (f > w / 2 || endings || !starts))) { put(f); now += w; return; }
    const taken = steps.slice(-3).some((s) => players.some((r) => notesOf(r, s.index).some((n) => n.tick < s.length - 1e-6 && s.at + n.tick > now - f - 1e-6)));
    put(f, taken ? now + w - f : now - f, !taken);
    if (taken) now += w;
  });
  return { steps, pickup, ticks: now };
}

/** Déroule une partie dans l'ordre joué. */
function unroll(raw: RawPart, steps: readonly Step[]): Pick<SheetPart, "notes" | "everything" | "chords" | "marks"> {
  type Played = Bar["notes"][number];
  const notes: Played[] = [];
  const chords: SheetChord[] = [];
  const marks: { tick: number; name: string }[] = [];
  /** Où sont les notes de chaque hauteur : une liaison se cherche parmi les dernières de la sienne. */
  const places = new Map<number, number[]>();
  /** Début de la mesure précédente. */
  let before = 0;
  for (const { index, at, length, over } of steps) {
    const bar = raw.bars[index];
    // La note tenue jusque-là laisse la place à la levée.
    if (over && bar?.notes.length) notes.forEach((n, i) => { if (n.tick + n.ticks > at) notes[i] = { ...n, ticks: at - n.tick }; });
    for (const x of [...(bar?.notes ?? [])].sort((a, b) => a.tick - b.tick)) {
      if (x.tick > length - 1e-6) continue;
      const n = { ...x, ticks: Math.min(x.ticks, length - x.tick) };
      const tick = at + n.tick;
      // Certains logiciels n'écrivent que le début de la liaison, ou que la fin. Avec les deux, elle passe par-dessus une mesure trop courte.
      const alike = listIn(places, heightOf(n.pitch));
      const held = alike.slice(-24).findLast((i) => {
        const x = notes[i]!;
        return (n.tieStop || x.tieStart) && (Math.abs(x.tick + x.ticks - tick) < 1e-6 || (n.tieStop && x.tieStart && n.tick === 0 && x.tick >= before && x.tick < at));
      });
      if (held !== undefined) notes[held] = { ...notes[held]!, ticks: tick + n.ticks - notes[held]!.tick, tieStart: n.tieStart };
      else alike.push(notes.push({ ...n, tick }) - 1);
    }
    for (const c of bar?.chords ?? []) chords.push({ ...c, tick: at + c.tick });
    for (const m of bar?.marks ?? []) marks.push({ tick: at, name: m });
    before = at;
  }
  const voice = notes.length > 0 ? leadVoice(notes) : "";
  return { notes: topLine(notes.filter((n) => n.voice === voice)), everything: notes, chords: chords.sort((a, b) => a.tick - b.tick), marks };
}

export function readMusicXml(text: string): Sheet {
  let root: XmlNode;
  try { root = parseXml(text); } catch { throw new SheetError("Ce fichier est abîmé, ou ce n'est pas une partition MusicXML."); }
  if (root.name !== "score-partwise") throw new SheetError("Ce fichier n'est pas une partition MusicXML.");
  const names = new Map(all(child(root, "part-list"), "score-part").map((p) => [p.attributes.get("id") ?? "", textAt(p, "part-name")]));
  const found: Found = { bpm: undefined, words: [] };
  const raws = all(root, "part").slice(0, MOST_PARTS).map((p, i) => readPart(p, names.get(p.attributes.get("id") ?? "") || `Partie ${i + 1}`, found));
  if (!raws.some((r) => r.bars.some((b) => b.notes.length > 0))) throw new SheetError("Il n'y a aucune note dans cette partition.");

  // Reprises et renvois ne sont parfois écrits que sur une partie : ils valent pour toutes.
  const longest = raws.reduce((best, r) => (r.bars.length > best.bars.length ? r : best));
  if (longest.bars.length > MOST_BARS) throw new SheetError(`Cette partition est trop longue : ${longest.bars.length.toLocaleString("fr-FR")} mesures.`);
  if (raws.some((r) => r.bars.reduce((sum, b) => sum + b.notes.length, 0) > MOST_NOTES)) throw tooManyNotes(MOST_NOTES);
  const flow = longest.bars.map((_, i) => raws.reduce<Flow>((f, r) => ({ ...f, ...r.bars[i]?.flow }), {}));
  const signs = flow.flatMap((f, i) => (f.sign ? [i] : []));
  if (signs.length > 1 && !flow.some((f) => f.coda)) flow[signs.at(-1)!]!.coda = true;
  if (signs.length > 0 && !flow.some((f) => f.toCoda) && signs[0]! < flow.findIndex((f) => f.coda)) flow[signs[0]!]!.toCoda = true;

  /** Ce que remplissent les parties qui jouent. Celles qui se taisent ont parfois une pause trop longue, ou écrite deux fois. */
  const written = longest.bars.map((_, i) => {
    const here = raws.flatMap((r) => r.bars[i] ?? []);
    const playing = here.filter((b) => b.notes.length > 0);
    return { silent: playing.length === 0, lengths: (playing.length > 0 ? playing : here).map((b) => b.filled) };
  });
  const most = written.map((x) => Math.max(0, ...x.lengths));
  const meters = raws.some((r) => r.timed) ? longest.meters : most.map(() => usualMeter(most));
  const whole = meters.map(lengthOf);
  const filled = most.map((f, i) => (f > whole[i]! && (written[i]!.silent || written[i]!.lengths.some((x) => Math.abs(x - whole[i]!) < 1e-6)) ? whole[i]! : f));
  const { steps, pickup, ticks } = layOut(playOrder(flow), raws, flow, filled, whole);
  const counts = new Map<string, number>();
  const nameOf = (m: Meter): string => `${m.beats}/${m.beatType}`;
  for (const m of meters) counts.set(nameOf(m), (counts.get(nameOf(m)) ?? 0) + 1);
  const main = meters.reduce((best, m) => (counts.get(nameOf(m))! > counts.get(nameOf(best))! ? m : best));

  const played = raws.map((r) => ({ r, ...unroll(r, steps) }));
  // De même, les accords sont souvent au-dessus d'une seule partie.
  const grid = played.reduce((best, p) => (p.chords.length > best.chords.length ? p : best));
  const marks = played.map((p) => p.marks).reduce((best, m) => (m.length > best.length ? m : best));
  const creators = all(child(root, "identification"), "creator");
  const composer = (creators.find((c) => c.attributes.get("type") === "composer") ?? creators[0])?.text ?? "";
  const parts = played.filter((p) => p.notes.length > 0);
  if (parts.length === 0) throw new SheetError("Il n'y a aucune note dans cette partition.");
  return {
    title: plainText(textAt(root, "work", "work-title") || textAt(root, "movement-title")), composer: plainText(composer),
    bpm: found.bpm, words: found.words.join(" ; "),
    parts: parts.map(({ r, notes, everything, chords }) => {
      const from = chords.length > 0 ? { chords, r } : grid;
      return {
        name: r.name, transpose: r.transpose, fifths: r.fifths, ...main, notes, everything,
        chords: from.chords, chordTranspose: from.r.transpose, chordFifths: from.r.fifths, marks, pickup, ticks,
      };
    }),
  };
}
