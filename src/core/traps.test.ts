/** Des fichiers faits exprès pour bloquer la page. Chacun s'ouvre, ou se refuse avec une phrase claire, et vite. */
import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { midiBytes, midiFile, tune } from "./midi.fixture";
import { readMidi } from "./midi";
import { readMusicXml, SheetError, type Sheet } from "./musicxml";
import { compileScore } from "./notation";
import { firstChoice, songFromSheet } from "./sheetSong";
import { openTuneFile } from "./tune";
import { parseXml, textAt } from "./xml";

/** Millisecondes. Un lecteur qui piétine met des dizaines de secondes, ou ne finit jamais. */
const QUICK = 2500;
function quickly<T>(work: () => T): T {
  const start = performance.now();
  try { return work(); } finally { expect(performance.now() - start).toBeLessThan(QUICK); }
}
/** Tout le chemin d'un fichier déposé : « ouvert », ou la phrase que lit le joueur. Toute autre erreur est un bogue. */
const opened = (read: () => Sheet): string => quickly(() => {
  try {
    const sheet = read();
    const score = compileScore(songFromSheet(sheet, firstChoice(sheet, "piège.xml")));
    arrange(score);
    return score.notes.every((n) => n.midi >= 58 && n.midi <= 90) ? "ouvert" : "notes impossibles";
  } catch (e) {
    if (e instanceof SheetError) return e.message;
    throw e;
  }
});

interface Note { step?: string; alter?: string | number; octave?: string | number; duration?: string | number; extra?: string }
const note = ({ step = "C", alter = 0, octave = 4, duration = 1, extra = "" }: Note = {}): string =>
  `<note><pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch><duration>${duration}</duration>${extra}<voice>1</voice></note>`;
const BAR = ["C", "D", "E", "F"].map((step) => note({ step })).join("");
interface Page { body?: string; bars?: number; parts?: number; divisions?: string | number; beats?: string | number; type?: string | number; fifths?: string | number; extra?: string }
const page = ({ body = BAR, bars = 4, parts = 1, divisions = 1, beats = 4, type = 4, fifths = 0, extra = "" }: Page = {}): string => {
  const head = `<attributes><divisions>${divisions}</divisions><key><fifths>${fifths}</fifths></key><time><beats>${beats}</beats><beat-type>${type}</beat-type></time>${extra}</attributes>`;
  const part = Array.from({ length: bars }, (_, i) => `<measure>${i === 0 ? head : ""}${body}</measure>`).join("");
  return `<score-partwise>${`<part>${part}</part>`.repeat(parts)}</score-partwise>`;
};
const xml = (p: Page): string => opened(() => readMusicXml(page(p)));

describe("XML piégé", () => {
  it.each([
    ["des commentaires jamais fermés", "<!--".repeat(60_000)],
    ["des balises jamais fermées", "<a ".repeat(80_000)],
    ["des guillemets jamais fermés", '<a b="'.repeat(40_001)],
    ["des CDATA jamais fermés", "<![CDATA[".repeat(40_000)],
    ["des instructions jamais fermées", "<?".repeat(120_000)],
    ["des DOCTYPE jamais fermés", "<!DOCTYPE[".repeat(40_000)],
    ["un attribut d'un seul mot", `<a ${"b".repeat(200_000)}`],
  ])("%s", (_, text) => {
    expect(() => quickly(() => parseXml(text))).toThrow(/XML/);
  });
  it("un attribut immense, puis la suite se lit", () => {
    expect(textAt(quickly(() => parseXml(`<a ${"b".repeat(200_000)} c = "1"><d>ici</d></a>`)), "d")).toBe("ici");
    expect(quickly(() => parseXml(`<a ${"b".repeat(200_000)} c = "1>2"/>`)).attributes.get("c")).toBe("1>2");
  });
  it("trop d'éléments : la mémoire a une limite", () => {
    expect(() => parseXml(`<a>${"<b/>".repeat(2_000_001)}</a>`)).toThrow("trop");
  }, 20_000);
  it("une entité qui porte le nom d'une fonction reste ce qu'elle est", () => {
    expect(parseXml("<a>&constructor; &toString; &amp;</a>").text).toBe("&constructor; &toString; &");
  });
  it("garde un signe « < » perdu dans un texte", () => {
    expect(parseXml("<a>1 < 2</a>").text).toBe("1 < 2");
  });
});

describe("partition piégée", () => {
  it.each([
    ["octave", { octave: "1e16" }], ["octave", { octave: "1e9" }], ["octave", { octave: "-3" }], ["octave", { octave: "x" }],
    ["note", { step: "H" }], ["note", { step: "constructor" }], ["note", { step: "" }],
  ] satisfies [string, Note][])("une %s impossible ne se joue pas", (_, bad) => {
    expect(xml({ body: note(bad) })).toBe("Il n'y a aucune note dans cette partition.");
    expect(xml({ body: BAR + note(bad) })).toBe("ouvert");
  });
  it.each([
    ["altération", { body: note({ alter: "1e16" }) + BAR }], ["armure", { fifths: "1e16" }], ["armure", { fifths: "1e9" }],
    ["transposition", { extra: "<transpose><chromatic>1e16</chromatic></transpose>" }], ["transposition", { extra: "<transpose><chromatic>1000000000</chromatic></transpose>" }],
    ["transposition", { extra: "<transpose><chromatic>2</chromatic><octave-change>1e9</octave-change></transpose>" }],
    ["division", { divisions: "1e-300" }], ["division", { divisions: -1 }], ["division", { divisions: "x" }],
    ["mesure", { beats: -4 }], ["mesure", { beats: 1e9 }], ["mesure", { type: "1e-9" }], ["mesure", { type: 7 }], ["mesure", { beats: "4+x" }],
    ["racine d'accord", { body: `<harmony><root><root-step>Z</root-step></root><kind>major</kind></harmony>${BAR}` }],
    ["altération d'accord", { body: `<harmony><root><root-step>C</root-step><root-alter>1e9</root-alter></root><kind>major</kind><bass><bass-step>?</bass-step></bass></harmony>${BAR}` }],
    ["couleur d'accord", { body: `<harmony><root><root-step>C</root-step></root><kind>constructor</kind></harmony>${BAR}` }],
  ] satisfies [string, Page][])("une %s impossible est ignorée", (_, p) => {
    expect(xml(p)).toBe("ouvert");
  });
  it.each([
    ["une durée sans fin", { body: note({ duration: "1e300" }) }, /trop longue : plus d'un million/], ["une très longue durée", { body: note({ duration: 4e8 }) }, /trop longue/],
    ["une reprise sans fin", { body: `${BAR}<barline><repeat direction="backward" times="1000000000"/></barline>` }, /trop longue/],
    ["cent mille mesures", { bars: 100_000, body: note({ duration: 4 }) }, /trop longue/],
  ] satisfies [string, Page, RegExp][])("%s : refusée", (_, p, said) => {
    expect(xml(p)).toMatch(said);
  });
  it("trente mille notes dans une mesure", () => {
    expect(xml({ bars: 1, divisions: 7500, body: note().repeat(30_000) })).toBe("ouvert");
  });
  it("trente mille notes liées dans une mesure", () => {
    expect(xml({ bars: 1, divisions: 7500, body: note({ extra: '<tie type="stop"/><tie type="start"/>' }).repeat(30_000) })).toBe("ouvert");
  });
  it("cent mille notes dans une mesure : c'est trop", () => {
    expect(xml({ bars: 1, divisions: 25_000, body: note().repeat(100_000) })).toMatch(/trop de notes/);
  });
  it("dix mille parties", () => {
    expect(xml({ bars: 1, parts: 10_000 })).toBe("ouvert");
  });
});

describe("fichier MIDI piégé", () => {
  const END = [0, 0xff, 0x2f, 0];
  const TUNE = [60, 64, 67, 72].flatMap((n) => [0, 0x90, n, 90, 48, 0x80, n, 0]);
  const many = (count: number, piece: readonly number[]): number[] => Array.from({ length: count }, () => piece).flat();
  const midi = (division: number, track: readonly number[]): string => opened(() => readMidi(midiBytes(division, [track])));
  it("cent mille notes presque au même instant", () => {
    expect(midi(32767, [...many(90_000, [0, 0x90, 60, 90, 1, 0x80, 60, 0]), ...END])).toBe("ouvert");
    expect(midi(32767, [...many(110_000, [0, 0x90, 60, 90, 1, 0x80, 60, 0]), ...END])).toMatch(/trop de notes/);
  });
  it("cent mille changements de mesure", () => {
    for (const division of [48, 480]) expect(midi(division, [...many(50_000, [1, 0xff, 0x58, 4, 4, 2, 24, 8, 1, 0xff, 0x58, 4, 3, 2, 24, 8]), ...TUNE, ...END])).toBe("ouvert");
  });
  it("une armure, une vitesse ou un titre impossibles", () => {
    expect(midi(48, [0, 0xff, 0x59, 2, 0x7f, 9, ...TUNE, ...END])).toBe("ouvert");
    expect(midi(48, [0, 0xff, 0x51, 3, 0, 0, 1, ...TUNE, ...END])).toBe("ouvert");
    expect(readMidi(midiBytes(48, [[0, 0xff, 3, 0x87, 0xa1, 0x20, ...many(118_944, [65]), ...TUNE, ...END]])).title.length).toBeLessThanOrEqual(200);
  });
});

describe("titres piégés", () => {
  // Ces signes invisibles retournent le texte qui les suit : un titre pourrait en cacher un autre.
  const tricky = "Air\u202e gentil\u2066\u200f\u0007 ";
  it("les signes invisibles ne passent pas", () => {
    const sheet = readMusicXml(page().replace("<score-partwise>", `<score-partwise><work><work-title>${tricky}</work-title></work>`));
    expect(sheet.title).toBe("Air gentil");
    expect(readMidi(midiFile({ title: tricky, tracks: [{ notes: tune("C5:4 D5:4") }] })).title).toBe("Air gentil");
    const shared = openTuneFile(JSON.stringify({ saxhero: 1, tune: { title: tricky, beats: 4, bpm: 100, style: "swing", times: 1, notes: [{ midi: 70, tick: 0, ticks: 48 }] } }));
    expect(shared?.title).toBe("Air gentil");
  });
});

describe("fichiers abîmés au hasard", () => {
  /** Un hasard qui se répète : le même numéro donne toujours le même fichier. */
  const dice = (seed: number) => (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    const a = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    const b = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
  };
  const HARD = ["0", "-1", "1e9", "1e300", "", "0.0001", "999999999999", "constructor", "__proto__", "3", "7", "64"];
  it("une partition dont des nombres et des balises ont changé", () => {
    const whole = page({ bars: 8, extra: "<transpose><chromatic>-9</chromatic></transpose>", body: `<harmony><root><root-step>C</root-step></root><kind>major</kind></harmony>${BAR}<barline><repeat direction="backward" times="2"/></barline>` });
    for (let seed = 0; seed < 60; seed++) {
      const r = dice(seed);
      let text = whole;
      for (let k = 0; k < 4; k++) {
        const spots = [...text.matchAll(k % 2 === 0 ? />(-?[\w.]+)</g : /<\/?[\w-]+[^>]*>/g)];
        const m = spots[Math.floor(r() * spots.length)]!;
        text = k % 2 === 0 ? `${text.slice(0, m.index + 1)}${HARD[Math.floor(r() * HARD.length)]}${text.slice(m.index + 1 + m[1]!.length)}` : r() < 0.4 ? text.slice(0, m.index) + text.slice(m.index + m[0].length) : text;
      }
      expect(opened(() => readMusicXml(text)), `numéro ${seed}`).not.toBe("notes impossibles");
    }
  });
  it("un fichier MIDI dont des octets ont changé", () => {
    const whole = midiFile({ title: "Air", tracks: [{ name: "Sax", program: 65, notes: tune("C5:4 D5:8 E5:8 F5:2 G5:4 A5:4 G5:2 E5:1 ".repeat(6)) }, { program: 33, notes: tune("C3:2 G2:2 ".repeat(20)) }] });
    for (let seed = 0; seed < 60; seed++) {
      const r = dice(seed);
      const bytes = whole.slice(0, r() < 0.2 ? Math.floor(r() * whole.length) : undefined);
      for (let k = 0; k < 8; k++) bytes[8 + Math.floor(r() * bytes.length)] = Math.floor(r() * 256);
      expect(opened(() => readMidi(bytes)), `numéro ${seed}`).not.toBe("notes impossibles");
    }
  });
});
