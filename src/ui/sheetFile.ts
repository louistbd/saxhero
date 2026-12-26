/** Ouvre un fichier de partition : MusicXML en clair (.musicxml, .xml) ou compressé (.mxl, une archive zip), ou MIDI (.mid). */
import { readMidi } from "../core/midi";
import { readMusicXml, SheetError, type Sheet } from "../core/musicxml";

const textOf = (bytes: Uint8Array): string => {
  // Certains logiciels écrivent en UTF-16 : deux octets de repère au début.
  const [a, b] = bytes;
  const encoding = a === 0xff && b === 0xfe ? "utf-16le" : a === 0xfe && b === 0xff ? "utf-16be" : "utf-8";
  return new TextDecoder(encoding).decode(bytes);
};

/** Une symphonie entière pèse trente mégaoctets une fois dépliée ; un fichier MIDI, jamais plus d'un ou deux. */
const HEAVIEST = 48_000_000;
const HEAVIEST_MIDI = 8_000_000;
const tooHeavy = (): SheetError => new SheetError("Ce fichier est trop lourd pour une partition.");

/** Déplie morceau par morceau : une archive piégée en promet mille fois plus qu'elle ne pèse. */
async function inflate(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > HEAVIEST) {
      void reader.cancel();
      throw tooHeavy();
    }
    pieces.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const piece of pieces) { all.set(piece, at); at += piece.length; }
  return all;
}

/** Les fichiers d'une archive zip, lus à la demande. */
function entries(bytes: Uint8Array<ArrayBuffer>): Map<string, () => Promise<string>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  const files = new Map<string, () => Promise<string>>();
  if (end < 0) return files;
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const local = view.getUint32(at + 42, true);
    files.set(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength)), async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.slice(start, start + size);
      return textOf(method === 0 ? data : await inflate(data));
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return files;
}

const MUSESCORE = "C'est un fichier MuseScore. Ouvre-le dans MuseScore, puis Fichier, Exporter, MusicXML.";

/** Un fichier MIDI commence par MThd, ou par RIFF quand il est dans une enveloppe .rmi. */
const isMidi = (bytes: Uint8Array): boolean => /^(MThd|RIFF[^]{4}RMID)/.test(String.fromCharCode(...bytes.subarray(0, 12)));

export async function openSheet(file: Blob): Promise<Sheet> {
  if (file.size > HEAVIEST) throw tooHeavy();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (isMidi(bytes) && bytes.length > HEAVIEST_MIDI) throw tooHeavy();
  return isMidi(bytes) ? readMidi(bytes) : readMusicXml(await openText(bytes));
}

/** Le texte MusicXML d'un fichier. */
export async function openText(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    const start = textOf(bytes.slice(0, 400));
    if (start.startsWith("%PDF")) throw new SheetError("C'est un PDF. Il me faut le fichier MusicXML : dans MuseScore, Fichier, Exporter, MusicXML.");
    if (start.includes("<museScore")) throw new SheetError(MUSESCORE);
    return textOf(bytes);
  }
  try {
    const files = entries(bytes);
    // Le sommaire de l'archive dit quel fichier est la partition.
    const summary = await files.get("META-INF/container.xml")?.();
    const sheet = (f: string): boolean => /\.(musicxml|xml)$/i.test(f) && !f.startsWith("META-INF");
    const main = /full-path\s*=\s*["']([^"']+)["']/.exec(summary ?? "")?.[1];
    const name = main && files.has(main) && sheet(main) ? main : [...files.keys()].find(sheet);
    if (name) return await files.get(name)!();
    if ([...files.keys()].some((f) => f.endsWith(".mscx"))) throw new SheetError(MUSESCORE);
  } catch (e) {
    if (e instanceof SheetError) throw e;
    throw new SheetError("Ce fichier compressé est abîmé.");
  }
  throw new SheetError("Il n'y a pas de partition MusicXML dans ce fichier.");
}
