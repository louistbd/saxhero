import { describe, expect, it } from "vitest";
import { mp4, packetLength, type Track } from "./mp4";

/** Une boîte lue dans le fichier : son nom, où commence son contenu, et sa taille. */
interface Box { readonly name: string; readonly at: number; readonly size: number }
const file = (tracks: readonly Track[]): DataView => {
  const parts = mp4(tracks);
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) { bytes.set(part, at); at += part.length; }
  return new DataView(bytes.buffer);
};
const boxes = (v: DataView, from = 0, to = v.byteLength): Box[] => {
  const found: Box[] = [];
  for (let at = from; at < to;) {
    const size = v.getUint32(at);
    if (size < 8 || at + size > to) throw new Error(`Boîte de ${size} octets à ${at}, sur ${to}`);
    found.push({ name: String.fromCharCode(...new Uint8Array(v.buffer, at + 4, 4)), at: at + 8, size: size - 8 });
    at += size;
  }
  return found;
};
/** La boîte rangée à cet endroit, « moov/trak/mdia » ; `nth` : laquelle des pistes. */
const box = (v: DataView, path: string, nth = 0): Box =>
  path.split("/").reduce<Box>((inside, name) => boxes(v, inside.at, inside.at + inside.size).filter((b) => b.name === name)[name === "trak" ? nth : 0]!, { name: "", at: 0, size: v.byteLength });
const table = (v: DataView, path: string, nth: number, width: number, skip = 4): number[][] => {
  const { at } = box(v, path, nth);
  return Array.from({ length: v.getUint32(at + skip) }, (_, i) => Array.from({ length: width }, (_, k) => v.getUint32(at + skip + 4 + (i * width + k) * 4)));
};
const STBL = "moov/trak/mdia/minf/stbl";

/** Les morceaux d'une piste, retrouvés comme un lecteur vidéo les cherche : par paquets, à leur place dans le fichier. */
function samples(v: DataView, nth: number): number[][] {
  const sizes = table(v, `${STBL}/stsz`, nth, 1, 8).map(([s]) => s!);
  const offsets = table(v, `${STBL}/stco`, nth, 1).map(([o]) => o!);
  const runs = table(v, `${STBL}/stsc`, nth, 3);
  const found: number[][] = [];
  offsets.forEach((offset, i) => {
    let at = offset;
    for (let k = runs.findLast(([first]) => first! <= i + 1)![1]!; k > 0; k--) {
      const size = sizes[found.length]!;
      found.push([...new Uint8Array(v.buffer, at, size)]);
      at += size;
    }
  });
  return found;
}
const picture = (images: number, shape: Partial<Track["format"]> = {}): Track => ({
  timescale: 30, format: { codec: "avc1", width: 1280, height: 720, config: new Uint8Array([1, 100, 0, 31]), ...shape } as Track["format"],
  samples: Array.from({ length: images }, (_, i) => ({ data: new Uint8Array((i % 7) + 1).fill(i), duration: 1, key: i % 30 === 0 })),
});
const sound = (packets: number, shape: Partial<Track["format"]> = {}): Track => ({
  timescale: 48_000, format: { codec: "mp4a", channels: 2, rate: 48_000, config: new Uint8Array([0x11, 0x90]), ...shape } as Track["format"],
  samples: Array.from({ length: packets }, (_, i) => ({ data: new Uint8Array((i % 5) + 1).fill(100 + (i % 100)), duration: 1024, key: true })),
});

describe("un fichier mp4", () => {
  it("annonce tout avant les images, pour se lire sans attendre la fin", () => {
    expect(boxes(file([picture(60), sound(94)])).map((b) => b.name)).toEqual(["ftyp", "moov", "mdat"]);
  });

  it("rend chaque image et chaque morceau de son, à sa place", () => {
    const [images, son] = [picture(75), sound(120)];
    const v = file([images, son]);
    expect(samples(v, 0)).toEqual(images.samples.map((s) => [...s.data]));
    expect(samples(v, 1)).toEqual(son.samples.map((s) => [...s.data]));
  });

  it("entrelace l'image et le son : un lecteur n'a jamais à courir d'un bout à l'autre du fichier", () => {
    const v = file([picture(90), sound(141)]);
    const [images, son] = [0, 1].map((nth) => table(v, `${STBL}/stco`, nth, 1).map(([o]) => o!));
    expect(images).toHaveLength(6);
    expect(son).toHaveLength(6);
    const order = [...images!.map((at) => ["image", at] as const), ...son!.map((at) => ["son", at] as const)].sort((a, b) => a[1] - b[1]);
    expect(order.map(([what]) => what)).toEqual(Array.from({ length: 6 }, () => ["image", "son"]).flat());
  });

  it("dit combien de temps il dure, en tout et piste par piste", () => {
    const v = file([picture(75), sound(94)]);
    const mvhd = box(v, "moov/mvhd").at;
    expect(v.getUint32(mvhd + 16) / v.getUint32(mvhd + 12)).toBeCloseTo(2.5, 3);
    const durations = [0, 1].map((nth) => { const { at } = box(v, "moov/trak/mdia/mdhd", nth); return v.getUint32(at + 16) / v.getUint32(at + 12); });
    expect(durations[0]).toBeCloseTo(2.5, 6);
    expect(durations[1]).toBeCloseTo((94 * 1024) / 48_000, 6);
    expect(table(v, `${STBL}/stts`, 0, 2)).toEqual([[75, 1]]);
    expect(table(v, `${STBL}/stts`, 1, 2)).toEqual([[94, 1024]]);
  });

  it("garde des durées différentes", () => {
    const track = sound(4);
    const v = file([{ ...track, samples: track.samples.map((s, i) => ({ ...s, duration: i === 3 ? 500 : 960 })) }]);
    expect(table(v, `${STBL}/stts`, 0, 2)).toEqual([[3, 960], [1, 500]]);
  });

  it("sait qu'une image peut se décoder avant de se montrer", () => {
    expect(boxes(file([picture(4)]), box(file([picture(4)]), STBL).at, box(file([picture(4)]), STBL).at + box(file([picture(4)]), STBL).size).map((b) => b.name)).not.toContain("ctts");
    const track = picture(4);
    // On les montre dans l'ordre 1, 3, 4, 2 : la deuxième attend, les deux autres passent devant.
    const v = file([{ ...track, samples: track.samples.map((s, i) => ({ ...s, shift: [0, 2, -1, -1][i]! })) }]);
    const rows = table(v, `${STBL}/ctts`, 0, 2).map(([count, shift]) => [count, shift! | 0]);
    expect(rows).toEqual([[1, 0], [1, 2], [2, -1]]);
    // Des retards négatifs demandent la version 1 de la boîte.
    expect(v.getUint8(box(v, `${STBL}/ctts`).at)).toBe(1);
  });

  it("marque les images complètes, d'où l'on peut reprendre la lecture ; le son n'en a pas besoin", () => {
    const v = file([picture(75), sound(94)]);
    expect(table(v, `${STBL}/stss`, 0, 1)).toEqual([[1], [31], [61]]);
    expect(boxes(v, box(v, STBL, 1).at, box(v, STBL, 1).at + box(v, STBL, 1).size).map((b) => b.name)).not.toContain("stss");
  });

  it("décrit l'image : sa taille, et de quoi la décoder", () => {
    const v = file([picture(2)]);
    const [entry] = boxes(v, box(v, `${STBL}/stsd`).at + 8, box(v, `${STBL}/stsd`).at + box(v, `${STBL}/stsd`).size);
    expect(entry!.name).toBe("avc1");
    expect([v.getUint16(entry!.at + 24), v.getUint16(entry!.at + 26)]).toEqual([1280, 720]);
    const [config] = boxes(v, entry!.at + 78, entry!.at + entry!.size);
    expect(config!.name).toBe("avcC");
    expect([...new Uint8Array(v.buffer, config!.at, config!.size)]).toEqual([1, 100, 0, 31]);
    const tkhd = box(v, "moov/trak/tkhd").at;
    expect([v.getUint32(tkhd + 76) >> 16, v.getUint32(tkhd + 80) >> 16]).toEqual([1280, 720]);
  });

  it("dit les couleurs de l'image, quand on les connaît", () => {
    const v = file([picture(2, { colours: { primaries: 1, transfer: 13, matrix: 6, full: false } })]);
    const stsd = box(v, `${STBL}/stsd`);
    const [entry] = boxes(v, stsd.at + 8, stsd.at + stsd.size);
    const colr = boxes(v, entry!.at + 78, entry!.at + entry!.size).find((b) => b.name === "colr")!;
    expect(String.fromCharCode(...new Uint8Array(v.buffer, colr.at, 4))).toBe("nclx");
    expect([4, 6, 8].map((k) => v.getUint16(colr.at + k))).toEqual([1, 13, 6]);
    expect(v.getUint8(colr.at + 10)).toBe(0);
  });

  it("décrit le son en AAC, avec la recette donnée par le navigateur", () => {
    const v = file([sound(3)]);
    const stsd = box(v, `${STBL}/stsd`);
    const [entry] = boxes(v, stsd.at + 8, stsd.at + stsd.size);
    expect(entry!.name).toBe("mp4a");
    expect([v.getUint16(entry!.at + 16), v.getUint32(entry!.at + 24) / 65_536]).toEqual([2, 48_000]);
    const [esds] = boxes(v, entry!.at + 28, entry!.at + entry!.size);
    const bytes = [...new Uint8Array(v.buffer, esds!.at, esds!.size)];
    expect(esds!.name).toBe("esds");
    // Chaque étiquette dit la longueur de ce qu'elle contient : jusqu'au bout, sans rien de trop.
    expect(bytes.slice(4, 6)).toEqual([0x03, esds!.size - 6]);
    expect(bytes.slice(9, 13)).toEqual([0x04, 17, 0x40, 0x15]);
    expect(bytes.slice(24, 28)).toEqual([0x05, 2, 0x11, 0x90]);
    expect(bytes.slice(28)).toEqual([0x06, 1, 2]);
  });

  it("sort la recette de l'AAC de son emballage : Safari donne toute la boîte au lieu de ce qu'elle contient", () => {
    const start = [0, 0, 0, 0x04, 0x80, 0x80, 0x80, 20, 0x40, 0x14, 0, 0x18, 0, 0, 1, 0xf4, 0, 0, 1, 0xf4, 0, 0x05, 0x80, 0x80, 0x80, 2, 0x11, 0x90];
    const wrapped = [[0x03, 0x80, 0x80, 0x80, start.length, ...start], [0x03, 0x80, 0x80, 0x80, start.length + 6, ...start, 0x06, 0x80, 0x80, 0x80, 1, 2], [0x03, start.length, ...start]];
    const written = (config: readonly number[] | undefined): Uint8Array => new Uint8Array(file([sound(3, { config: config && new Uint8Array(config) } as Partial<Track["format"]>)]).buffer);
    for (const config of wrapped) expect(written(config)).toEqual(written([0x11, 0x90]));
    // Une boîte abîmée, ou rien du tout : on sait ce qu'on a demandé, de l'AAC simple à 48 000 Hz et deux voies.
    for (const config of [undefined, [], [0x03], [0x03, 0x80, 0x80, 0x80, 0x22, 0, 0], [0x03, 5, 0, 0, 0, 9, 9]]) expect(written(config)).toEqual(written([0x11, 0x90]));
  });

  it("décrit le son en Opus, et le silence du début à sauter", () => {
    // « OpusHead », version 1, 2 voies, 312 échantillons à sauter, 48 000 Hz, gain 0.
    const head = new Uint8Array([...new TextEncoder().encode("OpusHead"), 1, 2, 0x38, 0x01, 0x80, 0xbb, 0, 0, 0, 0, 0]);
    for (const [config, skip] of [[head, 312], [undefined, 312]] as const) {
      const v = file([sound(3, { codec: "Opus", config } as Partial<Track["format"]>)]);
      const stsd = box(v, `${STBL}/stsd`);
      const [entry] = boxes(v, stsd.at + 8, stsd.at + stsd.size);
      const [dops] = boxes(v, entry!.at + 28, entry!.at + entry!.size);
      expect([entry!.name, dops!.name, dops!.size]).toEqual(["Opus", "dOps", 11]);
      expect([v.getUint8(dops!.at), v.getUint8(dops!.at + 1), v.getUint16(dops!.at + 2), v.getUint32(dops!.at + 4)]).toEqual([0, 2, skip, 48_000]);
    }
  });

  it("sait combien dure un bout de son en le regardant : tous les navigateurs ne le disent pas juste", () => {
    expect(packetLength("mp4a", new Uint8Array([0x21, 0x10, 0x04]))).toBe(1024);
    // Opus : le premier octet dit la durée d'une trame et combien il y en a (RFC 6716, 3.1).
    const opus = (config: number, frames: number, count = 0): number => packetLength("Opus", new Uint8Array([(config << 3) | frames, count]));
    expect([16, 17, 18, 19, 28, 29, 30, 31].map((c) => opus(c, 0))).toEqual([120, 240, 480, 960, 120, 240, 480, 960]);
    expect([12, 13, 14, 15].map((c) => opus(c, 0))).toEqual([480, 960, 480, 960]);
    expect([0, 1, 2, 3, 8, 9, 10, 11].map((c) => opus(c, 0))).toEqual([480, 960, 1920, 2880, 480, 960, 1920, 2880]);
    // Deux trames, égales ou non ; ou un nombre écrit dans l'octet suivant, avec deux autres renseignements à côté.
    expect([opus(31, 1), opus(31, 2), opus(18, 3, 0xc0 | 5)]).toEqual([1920, 1920, 2400]);
  });

  it("refuse un film vide", () => {
    expect(() => mp4([])).toThrow();
    expect(() => mp4([picture(0)])).toThrow();
  });
});
