import { describe, expect, it } from "vitest";
import { arrange } from "../audio/band";
import { playOrder, readMusicXml, SheetError } from "./musicxml";
import { compileScore, parseChords, type SongSource } from "./notation";
import { firstChoice, isMine, onlyBand, songFromSheet } from "./sheetSong";
import { child, parseXml, textAt } from "./xml";

/** « G4:2 » : sol de deux divisions (croches). « r:8 » silence, « ~ » liaison vers la suivante, « + » avec la précédente. */
const note = (text: string): string => {
  const [, plus, name, long, tie] = /^(\+?)(r|[A-G][#b]?\d):(\d+)(~?)$/.exec(text)!;
  const pitch = name === "r" ? "<rest/>" : `<pitch><step>${name![0]}</step>${name!.length === 3 ? `<alter>${name![1] === "#" ? 1 : -1}</alter>` : ""}<octave>${name!.at(-1)}</octave></pitch>`;
  return `<note>${plus ? "<chord/>" : ""}${pitch}<duration>${long}</duration>${tie ? '<tie type="start"/>' : ""}</note>`;
};
const chord = (root: string, kind: string, bass = ""): string =>
  `<harmony><root><root-step>${root[0]}</root-step>${root[1] ? `<root-alter>${root[1] === "b" ? -1 : 1}</root-alter>` : ""}</root><kind>${kind}</kind>${bass && `<bass><bass-step>${bass}</bass-step></bass>`}</harmony>`;
interface Options { fifths?: number; time?: [number, number]; transpose?: number; extra?: string; name?: string }
/** Chaque mesure : du XML déjà prêt, ou une suite de notes. */
const sheet = (measures: readonly string[], o: Options = {}): string => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0"><work><work-title>Rue &amp; pluie</work-title></work><identification><creator type="composer">Moi</creator></identification>
<part-list><score-part id="P1"><part-name>${o.name ?? "Flûte"}</part-name></score-part></part-list><part id="P1">${measures.map((m, i) => `<measure number="${i + 1}">${i > 0 ? "" : `<attributes><divisions>2</divisions><key><fifths>${o.fifths ?? 0}</fifths></key>
<time><beats>${o.time?.[0] ?? 4}</beats><beat-type>${o.time?.[1] ?? 4}</beat-type></time>${o.transpose ? `<transpose><chromatic>${o.transpose}</chromatic></transpose>` : ""}</attributes>${o.extra ?? ""}`}${m.startsWith("<") ? m : m.split(" ").map(note).join("")}</measure>`).join("")}</part></score-partwise>`;
const notes = (text: string): string => text.split(" ").map(note).join("");
const song = (xml: string, change: Partial<ReturnType<typeof firstChoice>> = {}): SongSource => {
  const s = readMusicXml(xml);
  return songFromSheet(s, { ...firstChoice(s), times: 1, ...change });
};
const bars = (text: string): string[] => text.split(" | ");
const PLAIN = "G4:2 A4:2 B4:2 C5:2";

describe("XML", () => {
  it("lit éléments, attributs, entités et CDATA", () => {
    const root = parseXml('<?xml version="1.0"?><!-- <a> --><a x="1" y=\'&lt;b&gt;\'><b>un &#233;t&#xE9;</b><c/><d><![CDATA[<brut>]]></d></a>');
    expect([root.name, root.attributes.get("x"), root.attributes.get("y")]).toEqual(["a", "1", "<b>"]);
    expect([textAt(root, "b"), textAt(root, "d"), child(root, "c")?.children.length, textAt(root, "rien")]).toEqual(["un été", "<brut>", 0, ""]);
  });
  it("refuse un document coupé ou mal fermé", () => {
    for (const bad of ["", "<a><b></a>", "<a>", "bonjour"]) expect(() => parseXml(bad)).toThrow();
  });
});

describe("ordre des mesures", () => {
  it("joue une reprise deux fois, et ses deux cases", () => {
    expect(playOrder([{}, { repeatEnd: 2 }, {}])).toEqual([0, 1, 0, 1, 2]);
    expect(playOrder([{}, { repeatStart: true }, { endings: [1], repeatEnd: 2 }, { endings: [2] }, {}])).toEqual([0, 1, 2, 1, 3, 4]);
    expect(playOrder([{}, { endings: [1, 2], repeatEnd: 2 }, { endings: [3] }])).toEqual([0, 1, 0, 1, 0, 2]);
  });
  it("suit da capo, segno, fine et coda", () => {
    expect(playOrder([{}, { fine: true }, {}, { daCapo: true }])).toEqual([0, 1, 2, 3, 0, 1]);
    expect(playOrder([{}, { segno: true }, { toCoda: true }, { dalSegno: true }, { coda: true }])).toEqual([0, 1, 2, 3, 1, 2, 4]);
    // Au retour, on ne refait pas les reprises et on prend la dernière case.
    expect(playOrder([{}, { endings: [1], repeatEnd: 2 }, { endings: [2] }, { daCapo: true }])).toEqual([0, 1, 0, 2, 3, 0, 2, 3]);
  });
});

describe("partition lue", () => {
  it("à la trompette, une partie de trompette reste telle quelle, et une partie en do monte d'un ton", () => {
    const read = (xml: string): SongSource => { const s = readMusicXml(xml); return songFromSheet(s, { ...firstChoice(s), times: 1 }, "trompette"); };
    const own = read(sheet([PLAIN, PLAIN], { transpose: -2 }));
    expect(own.instrument).toBe("trompette");
    expect(compileScore(own).notes.slice(0, 4).map((n) => n.midi)).toEqual([67, 69, 71, 72]);
    const flute = read(sheet([PLAIN, PLAIN]));
    expect([flute.fifths, ...compileScore(flute).notes.slice(0, 4).map((n) => n.midi)]).toEqual([2, 69, 71, 73, 74]);
    // Dans une partition de groupe, chacun prend sa partie.
    const group = readMusicXml(sheet([PLAIN], { name: "Sax alto" }).replace("</part-list>", '<score-part id="P2"><part-name>Trumpet in Bb</part-name></score-part></part-list>')
      .replace("</score-partwise>", `<part id="P2"><measure number="1"><attributes><divisions>2</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>${notes(PLAIN)}</measure></part></score-partwise>`));
    expect([firstChoice(group).part, firstChoice(group, "", "trompette").part]).toEqual([0, 1]);
    // L'orchestre joue les mêmes accords que derrière le sax, qui n'a rien de nouveau à dire de lui.
    const alto = song(sheet([PLAIN, PLAIN]));
    expect(flute.chords).toBe(alto.chords);
    expect(alto).not.toHaveProperty("instrument");
  });
  it("donne titre, auteur, tempo et accords", () => {
    const s = readMusicXml(sheet([chord("Bb", "major-seventh", "D") + notes(PLAIN), chord("C", "half-diminished") + notes(PLAIN)], { extra: '<direction><direction-type><words>Medium Bossa</words></direction-type><sound tempo="132"/></direction>' }));
    expect([s.title, s.composer, s.bpm, s.words, s.parts[0]!.name]).toEqual(["Rue & pluie", "Moi", 132, "medium bossa", "Flûte"]);
    expect(s.parts[0]!.chords.map((c) => [c.root.step, c.root.alter, c.quality, c.bass?.step, c.tick])).toEqual([["B", -1, "maj7", "D", 0], ["C", 0, "m7b5", undefined, 192]]);
    expect(firstChoice(s)).toMatchObject({ style: "bossa", bpm: 132, title: "Rue & pluie", part: 0 });
  });
  it("réunit les notes liées, garde la note du haut des accords et saute les ornements", () => {
    const [part] = readMusicXml(sheet(["G4:4 A4:4~", `${notes("A4:2 C4:2 +E4:2 +G4:2")}<note><grace/><pitch><step>B</step><octave>5</octave></pitch></note>${notes("D5:4")}`])).parts;
    expect(part!.notes.map((n) => [n.pitch.step + n.pitch.octave, n.tick, n.ticks])).toEqual([["G4", 0, 96], ["A4", 96, 144], ["G4", 240, 48], ["D5", 288, 96]]);
    expect(part!.everything).toHaveLength(6);
  });
  it("reconnaît une levée et une mesure coupée en deux", () => {
    const [part] = readMusicXml(sheet(["G4:2", PLAIN, "G4:4 A4:2", "B4:2", PLAIN])).parts;
    expect([part!.pickup, part!.ticks]).toEqual([48, 48 + 3 * 192]);
  });
  it("garde les barres en place quand une mesure est mal lue : trop courte, trop longue, même à la reprise", () => {
    const again = '<barline location="right"><repeat direction="backward"/></barline>';
    const [part] = readMusicXml(sheet([PLAIN, "G4:2 A4:2 B4:2 C5:3 D5:2", PLAIN, "G4:2 A4:2 B4:1", `${notes("G4:2 A4:2 B4:2 C5:1")}${again}`, "E4:8"])).parts;
    expect(part!.ticks).toBe(11 * 192);
    const starts = part!.notes.map((n) => n.tick);
    for (const bar of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) expect(starts).toContain(bar * 192);
    // Une liaison passe par-dessus une mesure trop courte.
    const tied = [PLAIN, notes("G4:4 A4:3~"), notes("A4:4 G4:4").replace("</note>", '<tie type="stop"/></note>')];
    expect(readMusicXml(sheet(tied)).parts[0]!.notes.slice(4).map((n) => [n.pitch.step, n.tick, n.ticks])).toEqual([["G", 192, 96], ["A", 288, 192], ["G", 480, 96]]);
    // Ce qui dépasse est coupé à la barre.
    expect(part!.notes.filter((n) => n.tick >= 192 && n.tick < 384).map((n) => [n.pitch.step, n.tick - 192, n.ticks])).toEqual([["G", 0, 48], ["A", 48, 48], ["B", 96, 48], ["C", 144, 48]]);
  });
  it("compte une seule mesure quand un logiciel y écrit deux fois le même silence", () => {
    expect(readMusicXml(sheet([PLAIN, "r:8 r:8", PLAIN])).parts[0]!.ticks).toBe(3 * 192);
    // À plusieurs, celui qui remplit juste la mesure a raison.
    const other = `</part><part id="P2"><measure><attributes><divisions>2</divisions></attributes>${notes(PLAIN)}</measure><measure>${notes("C4:8 C4:8")}</measure></part></score-partwise>`;
    expect(readMusicXml(sheet([PLAIN, PLAIN]).replace("</part></score-partwise>", other)).parts.map((p) => p.ticks)).toEqual([2 * 192, 2 * 192]);
  });
  it("cale une levée au milieu du morceau sur la fin de la mesure d'avant, ou après un silence si la place est prise", () => {
    const from = (before: string): unknown[] => readMusicXml(sheet([PLAIN, `${notes(before)}<barline location="right"><bar-style>light-light</bar-style></barline>`, "E4:2", "F4:8"]))
      .parts[0]!.notes.slice(4).map((n) => [n.pitch.step, n.tick, n.ticks]);
    expect(from("G4:8")).toEqual([["G", 192, 144], ["E", 336, 48], ["F", 384, 192]]);
    expect(from("G4:4 r:4")).toEqual([["G", 192, 96], ["E", 336, 48], ["F", 384, 192]]);
    expect(from("G4:4 A4:4")).toEqual([["G", 192, 96], ["A", 288, 48], ["E", 336, 48], ["F", 384, 192]]);
    expect(from("G4:4 A4:2 B4:2").slice(3)).toEqual([["E", 528, 48], ["F", 576, 192]]);
  });
  it("retourne au début avec sa levée sans décaler les barres", () => {
    const again = (bar: string): string => `${notes(bar)}<barline location="right"><repeat direction="backward"/></barline>`;
    const downbeats = (measures: readonly string[]): number[] => {
      const [part] = readMusicXml(sheet(measures)).parts;
      return part!.notes.filter((n) => n.pitch.step === "C").map((n) => (n.tick - part!.pickup) / 192);
    };
    expect(downbeats(["E4:2", "C5:2 D5:6", again("C5:8"), "C5:8"])).toEqual([0, 1, 2, 3, 4]);
    expect(downbeats(["E4:2", "C5:2 D5:6", again("C5:6"), "C5:8"])).toEqual([0, 1, 2, 3, 4]);
    expect(downbeats(["E4:2", "C5:2 D5:6", `${notes("C5:6")}<direction><sound dacapo="yes"/></direction>`])).toEqual([0, 1, 2, 3]);
  });
  it("suit les renvois écrits en toutes lettres, et les signes de coda sans explication", () => {
    const say = (words: string): string => `<direction><direction-type><words>${words}</words></direction-type></direction>`;
    const sign = (name: string): string => `<direction><direction-type><${name}/></direction-type></direction>`;
    const count = (...signs: readonly [string, string, string, string, string]): number => readMusicXml(sheet(signs.map((x) => x + notes(PLAIN)))).parts[0]!.ticks / 192;
    expect(count("", say("Fine"), "", "", say("Menuetto da capo"))).toBe(7);
    expect(count("", say("Fine"), "", "", say("D.C.\n al Fine"))).toBe(7);
    expect(count("", sign("segno"), sign("coda"), say("Dal Segno al Coda"), sign("coda"))).toBe(7);
    expect(count("", "", say("To Coda"), say("D.C. al Coda"), say("Coda"))).toBe(8);
    expect(count(sign("segno"), sign("coda"), "", say("DS to Coda"), sign("coda"))).toBe(7);
    // Des mots qui n'en sont pas.
    expect(count("", say("decrescendo"), say("dolce"), say("Finesse"), say("gli dc"))).toBe(5);
  });
  it("garde la tierce d'un accord au nom inconnu", () => {
    const quality = (kind: string): string => readMusicXml(sheet([chord("D", kind) + notes(PLAIN)])).parts[0]!.chords[0]!.quality;
    expect(["minor-major", "major-minor", "minor-major-ninth", "power"].map(quality)).toEqual(["m6", "m6", "m", ""]);
    const named = sheet([`${chord("D", "other").replace("<kind>", '<kind text="m7">')}${notes(PLAIN)}`, `${chord("D", "other").replace("<kind>", '<kind text="maj7">')}${notes(PLAIN)}`]);
    expect(readMusicXml(named).parts[0]!.chords.map((c) => c.quality)).toEqual(["m", ""]);
  });
  it("devine la mesure quand le fichier ne la donne pas", () => {
    const untimed = (measures: readonly string[]): string => sheet(measures).replace(/<time>[\s\S]*?<\/time>/, "");
    const beats = (measures: readonly string[]): number => readMusicXml(untimed(measures)).parts[0]!.beats;
    expect([beats([PLAIN, "G4:8", PLAIN]), beats(["G4:2 A4:2 B4:2", "C5:6", "G4:6", "G4:5"]), beats(["G4:6 A4:4", "C5:10", PLAIN])]).toEqual([4, 3, 5]);
  });
  it("explique ce qui ne va pas", () => {
    expect(() => readMusicXml("Bonjour")).toThrow(SheetError);
    expect(() => readMusicXml("<html></html>")).toThrow("Ce fichier n'est pas une partition MusicXML.");
    expect(() => readMusicXml(sheet(["r:8"]))).toThrow("Il n'y a aucune note");
  });
});

describe("morceau tiré d'une partition", () => {
  it("transpose une mélodie en ut pour l'alto, avec deux mesures d'introduction et une fin", () => {
    // Si bémol réel : l'alto lit en sol. Les notes sonnent pareil : fa réel = ré écrit.
    const s = song(sheet([chord("Bb", "major") + notes("F4:2 Bb4:2 A4:2 Eb4:2"), chord("F", "dominant") + notes("F4:8")], { fifths: -2 }));
    expect(s.fifths).toBe(1);
    expect(bars(s.melody)).toEqual(["r:1", "r:1", "D5:4 G5:4 F#5:4 C5:4", "D5:1~", "D5:1"]);
    expect(bars(s.chords)).toEqual(["Bb", "F7", "Bb", "F7", "Bb"]);
    expect(bars(s.arrangement!)).toEqual(["light", "light+", "groove+", "stop", "end"]);
    expect(isMine(s)).toBe(true);
  });
  it("laisse une partie d'alto telle quelle et rend ses accords réels", () => {
    const s = song(sheet([chord("G", "major") + notes(PLAIN)], { fifths: 1, transpose: -9 }));
    expect([s.fifths, bars(s.melody)[2], bars(s.chords)[2]]).toEqual([1, "G4:4 A4:4 B4:4 C5:4", "Bb"]);
  });
  it("croit le joueur quand le fichier ne dit pas pour qui il est écrit, comme une page photographiée", () => {
    const page = (name: string): string => sheet([chord("A", "minor-seventh") + notes(PLAIN), notes(PLAIN)], { name, fifths: 1 });
    const as = (name: string, change = {}): unknown[] => { const s = song(page(name), change); return [bars(s.melody)[2], bars(s.chords)[2], s.fifths]; };
    // Sax alto : les notes de la page, telles quelles, et l'orchestre une sixte plus bas.
    expect(as("Alto Sax")).toEqual(["G4:4 A4:4 B4:4 C5:4", "Cm7", 1]);
    expect(as("Flûte", { written: "mib" })).toEqual(as("E♭ part"));
    expect(as("Flûte")).toEqual(["E5:4 F#5:4 G#5:4 A5:4", "Am7", 4]);
    expect(as("Tenor Sax")).toEqual(["D5:4 E5:4 F#5:4 G5:4", "Gm7", 2]);
    // Une page de sax et piano : les deux armures suffisent, et le piano garde la sienne.
    const duo = sheet([chord("A", "minor-seventh") + notes(PLAIN), notes(PLAIN)], { name: "Partie 1", fifths: 3 })
      .replace("</part-list>", '<score-part id="P2"><part-name>Partie 2</part-name></score-part></part-list>')
      .replace("</score-partwise>", `<part id="P2"><measure number="1"><attributes><divisions>2</divisions><key><fifths>0</fifths></key></attributes>${notes("C3:8")}</measure></part></score-partwise>`);
    expect([firstChoice(readMusicXml(duo)).written, bars(song(duo).melody)[2], bars(song(duo).chords)[2]]).toEqual(["mib", "G4:4 A4:4 B4:4 C5:4", "Cm7"]);
    expect(firstChoice(readMusicXml(duo.replace("<fifths>3</fifths>", "<fifths>0</fifths>"))).written).toBe("do");
    // Un fichier qui le dit est toujours cru.
    expect(song(sheet([PLAIN], { transpose: -9 }), { written: "do" }).melody).toBe(song(sheet([PLAIN], { transpose: -9 })).melody);
  });
  it("met la levée à la fin de l'introduction", () => {
    const s = song(sheet(["G4:2", PLAIN], { transpose: -9 }));
    expect(bars(s.melody).slice(0, 3)).toEqual(["r:1", "r:2 r:4 G4:4", "G4:4 A4:4 B4:4 C5:4"]);
  });
  it("écrit syncopes, triolets et liaisons par-dessus la barre", () => {
    const triplet = "<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration></note>";
    const xml = sheet(["G4:1 A4:2 B4:1 C5:4~", "C5:2 r:2 r:4", `<attributes><divisions>3</divisions></attributes>${triplet}${triplet}${triplet}<note><rest/><duration>6</duration></note>`], { transpose: -9 });
    expect(bars(song(xml).melody).slice(2, 5)).toEqual(["G4:8 A4:4 B4:8 C5:2~", "C5:4 r:4 r:2", "C5:4t C5:8t~ C5:8t C5:4t r:2"]);
  });
  it("lit un 6/8 comme deux temps de triolets, et groupe les 2/4 par deux", () => {
    const six = song(sheet(["G4:1 A4:1 B4:1 C5:3", "C5:6"], { time: [6, 8], transpose: -9, extra: '<sound tempo="120"/>' }));
    expect([six.beats, six.bpm, bars(six.melody)[2]]).toEqual([4, 80, "G4:8t A4:8t B4:8t C5:4 C5:2~"]);
    const two = song(sheet(["G4:2 A4:2", "B4:2 C5:2", "G4:4"], { time: [2, 4], transpose: -9 }));
    expect(bars(two.melody).slice(2)).toEqual(["G4:4 A4:4 B4:4 C5:4", "G4:2 r:2", "r:1"]);
    // À trois temps, l'orchestre joue toujours la valse jazz.
    const three = song(sheet(["G4:2 A4:2 B4:2"], { time: [3, 4], transpose: -9 }), { style: "funk" });
    expect([three.beats, three.style, bars(three.melody)[2]]).toEqual([3, "swing", "G4:4 A4:4 B4:4"]);
  });
  it("lit une mesure à cinq temps : trois temps, puis deux", () => {
    const change = chord("A", "minor") + notes("G4:6") + chord("D", "minor-seventh") + notes("A4:4");
    const xml = sheet(["G4:2 A4:2 B4:2 C5:2 D5:2", "G4:10", change, "G4:2 A4:6 r:2", "r:10", "r:2 A4:2 r:6"], { time: [5, 4], transpose: -9 });
    const five = song(xml, { style: "funk" });
    expect([five.beats, five.style]).toEqual([5, "swing"]);
    expect(bars(five.melody).slice(0, 8)).toEqual(["r:2. r:2", "r:2. r:2", "G4:4 A4:4 B4:4 C5:4 D5:4", "G4:2.~ G4:2", "G4:2. A4:2", "G4:4 A4:2~ A4:4 r:4", "r:2. r:2", "r:4 A4:4 r:4 r:2"]);
    expect(compileScore(five).chords.filter((c) => c.tick >= 4 * 240 && c.tick < 5 * 240).map((c) => [c.symbol, c.tick - 4 * 240, c.ticks])).toEqual([["Cm", 0, 144], ["Fm7", 144, 96]]);
    expect([onlyBand(readMusicXml(xml)), onlyBand(readMusicXml(sheet([PLAIN])))]).toEqual(["Jazz à cinq temps", undefined]);
    expect(arrange(compileScore(five)).length).toBeGreaterThan(20);
    // Un 5/8 se lit pareil, deux fois plus vite.
    const eighths = song(sheet(["G4:1 A4:1 B4:1 C5:1 D5:1"], { time: [5, 8], transpose: -9, extra: '<sound tempo="100"/>' }));
    expect([eighths.beats, eighths.bpm, bars(eighths.melody)[2]]).toEqual([5, 200, "G4:4 A4:4 B4:4 C5:4 D5:4"]);
  });
  it("ramène dans l'étendue de l'alto ce qui en sort", () => {
    const low = compileScore(song(sheet(["C2:2 D2:2 E2:2 F2:2"]))).notes.map((n) => n.midi);
    expect(low).toEqual([69, 71, 73, 74]);
    // Une seule note trop aiguë descend d'une octave ; les autres ne bougent pas.
    const high = compileScore(song(sheet([PLAIN, PLAIN, "G4:2 A4:2 B4:2 A6:2"], { transpose: -9 }))).notes.map((n) => n.midi);
    expect(high.slice(-4)).toEqual([67, 69, 71, 81]);
  });
  it("retrouve l'armure d'une partition qui n'en donne pas", () => {
    // Des si bémols partout, et aucune armure : c'est fa majeur, donc ré majeur pour l'alto.
    const s = song(sheet([chord("F", "major") + notes("F4:2 A4:2 Bb4:2 C5:2"), chord("Bb", "major") + notes("D5:2 Bb4:2 G4:2 Bb4:2"), chord("F", "major") + notes("F4:8")]));
    expect([s.fifths, bars(s.melody)[2], bars(s.chords).at(-1)]).toEqual([2, "D5:4 F#5:4 G5:4 A5:4", "F"]);
    // Une armure écrite est respectée.
    expect(song(sheet(["F#4:2 G4:2 F#4:2 C#5:2"], { fifths: -1 })).fifths).toBe(2);
  });
  it("invente une grille simple quand il n'y a pas d'accords", () => {
    const s = song(sheet(["C4:2 E4:2 G4:2 E4:2", "D4:2 F4:2 G4:2 B4:2", "F4:2 A4:2 C5:4", "C4:8"]));
    expect(bars(s.chords).slice(2, 6)).toEqual(["C", "G7", "F", "C"]);
    for (const c of compileScore(s).chords) expect(() => parseChords(c.symbol)).not.toThrow();
  });
  it("rend les accords suspendus et augmentés, et saute les barres obliques", () => {
    const sharpFive = `<harmony><root><root-step>G</root-step></root><kind>dominant</kind><degree><degree-value>5</degree-value><degree-alter>1</degree-alter><degree-type>alter</degree-type></degree></harmony>`;
    const slash = `<note><pitch><step>B</step><octave>4</octave></pitch><duration>8</duration><notehead>slash</notehead></note>`;
    const s = song(sheet([chord("C", "suspended-fourth") + notes(PLAIN), sharpFive + notes(PLAIN), chord("C", "major") + slash]));
    expect(bars(s.chords).slice(2, 5)).toEqual(["Gm7/C", "Gaug", "C"]);
    expect(bars(s.melody)[4]).toBe("r:1");
  });
  it("coupe en parties : les lettres de la partition, ou huit mesures", () => {
    const letter = (x: string): string => `<direction><direction-type><rehearsal>${x}</rehearsal></direction-type></direction>${notes(PLAIN)}`;
    const marked = song(sheet([letter("A"), ...Array<string>(7).fill(PLAIN), letter("B"), ...Array<string>(7).fill(PLAIN)]));
    expect(marked.sections).toEqual([{ name: "Introduction", from: 1, to: 2 }, { name: "A", from: 3, to: 10 }, { name: "B", from: 11, to: 19 }]);
    const plain = song(sheet(Array<string>(20).fill(PLAIN)));
    expect(plain.sections.map((s) => [s.name, s.from, s.to])).toEqual([["Introduction", 1, 2], ["Mesures 1 à 8", 3, 10], ["Mesures 9 à 20", 11, 23]]);
  });
  it("rejoue le thème : même mélodie, mêmes accords, la levée dans la dernière mesure du tour d'avant", () => {
    const once = [chord("C", "major") + notes("G4:4 E4:4"), chord("G", "dominant") + notes("D4:4 r:4")];
    const twice = song(sheet(once, { transpose: -9 }), { times: 2 });
    expect(bars(twice.melody)).toEqual(["r:1", "r:1", "G4:2 E4:2", "D4:2 r:2", "G4:2 E4:2", "D4:2 r:2", "r:1"]);
    expect(bars(twice.chords).slice(2, 6)).toEqual(["Eb", "Bb7", "Eb", "Bb7"]);
    // Une levée d'une noire. L'accord du début ne se réécrit pas dans le fichier : le tour d'après le retrouve quand même.
    const lead = song(sheet(["B4:2", chord("G", "major") + notes("G4:8"), notes("A4:8")], { transpose: -9 }), { times: 2 });
    expect(bars(lead.melody)).toEqual(["r:1", "r:2 r:4 B4:4", "G4:1", "A4:2. B4:4", "G4:1", "A4:1~", "A4:1"]);
  });
  it("ne rejoue pas une introduction muette", () => {
    const s = song(sheet([chord("A", "minor") + notes("r:8"), "r:8", chord("C", "major") + notes("G4:8"), "A4:8"], { transpose: -9 }), { times: 2 });
    expect(bars(s.melody)).toEqual(["r:1", "r:1", "G4:1", "A4:1", "G4:1", "A4:1~", "A4:1"]);
    expect(bars(s.chords)).toEqual(["Cm", "Cm", "Eb", "Eb", "Eb", "Eb", "Cm"]);
    // La mélodie part avant la première mesure du thème : le thème garde ses quatre mesures.
    const early = song(sheet(["r:8", "r:6 E4:2", "G4:8", "A4:8", "B4:8", "C5:8"], { transpose: -9 }), { times: 2 });
    expect(bars(early.melody)).toEqual(["r:1", "r:2 r:4 E4:4", "G4:1", "A4:1", "B4:1", "C5:2. E4:4", "G4:1", "A4:1", "B4:1", "C5:1~", "C5:1"]);
  });
  it("propose assez de tours pour durer comme les autres morceaux, et nomme chaque tour", () => {
    const times = (count: number, bpm: number): number => firstChoice(readMusicXml(sheet(Array<string>(count).fill(PLAIN), { extra: `<sound tempo="${bpm}"/>` }))).times;
    expect([times(12, 160), times(16, 140), times(32, 200), times(32, 120), times(64, 140)]).toEqual([4, 3, 2, 1, 1]);
    const s = song(sheet(Array<string>(12).fill(PLAIN)), { times: 3 });
    expect(s.sections.slice(1)).toEqual([{ name: "Mesures 1 à 12", from: 3, to: 14 }, { name: "Mesures 1 à 12, 2e fois", from: 15, to: 26 }, { name: "Mesures 1 à 12, 3e fois", from: 27, to: 39 }]);
  });
  it("sépare un blues en groupes de douze mesures quand la grille se répète ainsi", () => {
    const blues = "C C C C F F C C G F C G".split(" ").map((c) => chord(c, "dominant") + notes(PLAIN));
    expect(song(sheet([...blues, ...blues])).sections.map((s) => [s.from, s.to])).toEqual([[1, 2], [3, 14], [15, 27]]);
  });
  it("arrange comme les classiques du jeu : début léger, silence avant le retour, final plus fort, fin nette", () => {
    const plan = (count: number, change = {}, o: Options = {}): string => bars(song(sheet(Array<string>(count).fill(PLAIN), o), change).arrangement!)
      .map((x) => ({ light: "l", groove: "g", shout: "S", break: "B", stop: "P", end: "E" })[x.replace("+", "")]! + (x.endsWith("+") ? "+" : "")).join("");
    const eight = (mode: string, end = `${mode}+`): string => mode.repeat(7) + end;
    const final = (mode: string, end: string): string => `${mode.repeat(7)}+${end}E`;
    expect(plan(32)).toBe(`ll+${eight("l")}${eight("g")}${eight("g", "B+")}${final("S", "P")}`);
    expect(plan(16)).toBe(`ll+${eight("l", "B+")}${final("g", "P")}`);
    // Assez long : un premier silence à mi-chemin.
    expect(plan(24, { times: 2 })).toBe(`ll+${eight("l")}${eight("g")}${eight("g", "B+")}${eight("g")}${eight("g", "B+")}${final("S", "P")}`);
    // Une ballade ne s'arrête jamais et finit doucement ; une valse n'a pas de coups secs.
    expect(plan(32, { bpm: 72 })).toBe(`ll+${eight("l")}${eight("g")}${eight("g")}${final("g", "l")}`);
    const waltz = plan(24, {}, { time: [3, 4] });
    expect([waltz.includes("B+"), waltz.includes("P"), waltz.endsWith("S+E")]).toEqual([true, false, true]);
  });
  it("n'arrête pas l'orchestre dans une mesure où le sax se tait aussi", () => {
    const eighth = (bar: string): string => bars(song(sheet([...Array<string>(7).fill(PLAIN), bar, ...Array<string>(8).fill(PLAIN)]), { bpm: 120 }).arrangement!)[9]!;
    // La même mesure avec le sax, avec une levée après un court silence, puis vide.
    expect([PLAIN, "r:4 A4:2 B4:2", "r:8", "G4:1 r:1 r:6"].map(eighth)).toEqual(["break+", "break+", "light+", "light+"]);
  });
  it("s'accompagne dans tous les styles, et garde son identifiant", () => {
    const xml = sheet([chord("D", "minor-seventh") + notes(PLAIN), chord("G", "dominant-13th") + notes(PLAIN), chord("C", "major-sixth") + notes("C5:8")]);
    for (const style of ["swing", "bossa", "manouche", "nouvelle-orleans", "ragtime", "soul", "funk", "house"] as const) expect(arrange(compileScore(song(xml, { style }))).length).toBeGreaterThan(20);
    expect(song(xml).id).toBe(song(xml, { bpm: 90 }).id);
    expect(song(xml).id).not.toBe(song(sheet([PLAIN])).id);
  });
});
