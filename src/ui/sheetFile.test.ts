import { deflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import { readMusicXml } from "../core/musicxml";
import { firstChoice, songFromSheet } from "../core/sheetSong";
import { exampleSheet } from "./exampleSheet";
import { midiFile, tune } from "../core/midi.fixture";
import { openSheet, openText } from "./sheetFile";

const bytes = (b: Buffer): Uint8Array<ArrayBuffer> => new Uint8Array(b);
/** Une petite archive zip : chaque fichier est compressé, ou rangé tel quel. */
function zip(files: readonly { name: string; text?: string; packed?: boolean; data?: Buffer }[]): Uint8Array<ArrayBuffer> {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let at = 0;
  for (const f of files) {
    const raw = Buffer.from(f.text ?? "");
    const data = f.data ?? (f.packed ? deflateRawSync(raw) : raw);
    const name = Buffer.from(f.name);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(f.packed || f.data ? 8 : 0, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(head, name, data);
    list.push(entry, name);
    at += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(at, 16);
  return bytes(Buffer.concat([...parts, ...list, end]));
}
const SUMMARY = { name: "META-INF/container.xml", text: '<container><rootfiles><rootfile full-path="b.xml"/></rootfiles></container>' };

it("ouvre une partition en clair, en UTF-8 comme en UTF-16", async () => {
  expect(await openText(bytes(Buffer.from("<é/>")))).toBe("<é/>");
  expect(await openText(bytes(Buffer.from("\ufeff<é/>")))).toBe("<é/>");
  expect(await openText(bytes(Buffer.from("\ufeff<é/>", "utf16le")))).toBe("<é/>");
});
it("ouvre une archive .mxl, et y suit le sommaire", async () => {
  const [a, b] = [{ name: "a.xml", text: "<a/>" }, { name: "b.xml", text: "<b/>".repeat(50), packed: true }];
  expect(await openText(zip([a, b, SUMMARY]))).toBe(b.text);
  expect(await openText(zip([a, b]))).toBe("<a/>");
});
it("dit quoi faire d'un autre fichier", async () => {
  await expect(openText(bytes(Buffer.from("%PDF-1.7 …")))).rejects.toThrow("C'est un PDF");
  await expect(openText(zip([{ name: "x.mscx", text: "<museScore/>" }]))).rejects.toThrow("C'est un fichier MuseScore");
  // Un vrai fichier MuseScore a lui aussi un sommaire, qui commence par ses réglages.
  const own = ["style.mss", "x.mscx"].map((name) => ({ name, text: "<museScore/>" }));
  const list = { name: "META-INF/container.xml", text: `<container><rootfiles>${own.map((f) => `<rootfile full-path="${f.name}"/>`).join("")}</rootfiles></container>` };
  await expect(openText(zip([list, ...own]))).rejects.toThrow("C'est un fichier MuseScore");
  await expect(openText(bytes(Buffer.from('<?xml version="1.0"?>\n<museScore version="4.20">')))).rejects.toThrow("C'est un fichier MuseScore");
  await expect(openText(zip([{ name: "x.txt", text: "rien" }]))).rejects.toThrow("Il n'y a pas de partition");
  await expect(openText(bytes(Buffer.from("PK\u0003\u0004 abîmé")))).rejects.toThrow("Il n'y a pas de partition");
});
it("ouvre un fichier MIDI, seul ou dans une enveloppe .rmi", async () => {
  const midi = midiFile({ title: "Petit air", tracks: [{ name: "Alto Sax", program: 65, notes: tune("C5:4 D5:4 E5:2") }] });
  const riff = new Uint8Array(20 + midi.length);
  riff.set(new TextEncoder().encode("RIFF????RMIDdata????"));
  riff.set(midi, 20);
  for (const file of [midi, riff]) {
    const sheet = await openSheet(new Blob([file]));
    expect([sheet.title, sheet.parts[0]!.name, sheet.parts[0]!.notes.length]).toEqual(["Petit air", "Alto Sax", 3]);
  }
  // Tout le reste passe par MusicXML.
  expect((await openSheet(new Blob([exampleSheet()]))).parts[0]!.notes.length).toBeGreaterThan(10);
});
it("propose un exemple : les Saints en bossa, transposés pour l'alto", () => {
  const sheet = readMusicXml(exampleSheet());
  const song = songFromSheet(sheet, firstChoice(sheet));
  expect([song.title, song.style, song.bpm, song.beats, song.fifths, song.level]).toEqual(["Les Saints à la plage", "bossa", 138, 4, 3, "Facile"]);
  expect(song.melody.split(" | ").slice(2, 4)).toEqual(["r:4 A4:4 C#5:4 D5:4", "E5:1"]);
  expect(song.chords.split(" | ").slice(0, 4)).toEqual(["C6", "G7", "C6", "C6"]);
});
it("s'arrête avant qu'une archive piégée ne remplisse la mémoire", async () => {
  // Trois cents mégaoctets de vide tiennent dans trois cents kilo-octets.
  const bomb = zip([{ name: "a.xml", data: deflateRawSync(Buffer.alloc(300_000_000), { level: 1 }) }]);
  const start = performance.now();
  await expect(openSheet(new Blob([bomb]))).rejects.toThrow("trop lourd");
  expect(performance.now() - start).toBeLessThan(2500);
});
it("refuse un fichier trop lourd sans le lire", async () => {
  const heavy = { size: 60_000_000, arrayBuffer: () => { throw new Error("lu"); } } as unknown as Blob;
  await expect(openSheet(heavy)).rejects.toThrow("trop lourd");
  await expect(openSheet(new Blob(["MThd", new Uint8Array(9_000_000)]))).rejects.toThrow("trop lourd");
});
