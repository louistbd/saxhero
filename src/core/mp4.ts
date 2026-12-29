/** Range des images et du son déjà compressés dans un fichier mp4 (ISO/IEC 14496-12, 14 et 15). */

export interface Sample {
  readonly data: Uint8Array;
  /** Dans l'unité de temps de la piste. */
  readonly duration: number;
  /** Une image complète, d'où l'on peut reprendre la lecture. */
  readonly key: boolean;
  /** Ce qu'il y a entre l'heure où on la décode et celle où on la montre. */
  readonly shift?: number;
}
/** Couleurs, par leurs numéros dans la norme ISO/IEC 23091-2. */
export interface Colours { readonly primaries: number; readonly transfer: number; readonly matrix: number; readonly full: boolean }
export type Format =
  | { readonly codec: "avc1" | "vp09"; readonly width: number; readonly height: number; readonly config: Uint8Array; readonly colours?: Colours }
  /** `config` : ce que donne le navigateur. On sait s'en passer. */
  | { readonly codec: "mp4a" | "Opus"; readonly channels: number; readonly rate: number; readonly config: Uint8Array | undefined };
export interface Track {
  /** Unités de temps dans une seconde. */
  readonly timescale: number;
  readonly format: Format;
  readonly samples: readonly Sample[];
}

/** L'image et le son se suivent par paquets de cette durée, en secondes. */
const PACKET = 0.5;
/** L'unité de temps du fichier : la milliseconde. */
const MOVIE = 1000;
/** Ce que les encodeurs Opus ajoutent au début, en échantillons, quand le navigateur ne le dit pas. */
const OPUS_SKIP = 312;

type Bytes = readonly number[] | Uint8Array;
const u8 = (v: number): number[] => [v & 255];
const u16 = (v: number): number[] => [(v >> 8) & 255, v & 255];
const u32 = (v: number): number[] => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
const zeros = (n: number): number[] => Array<number>(n).fill(0);
const text = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

function join(parts: readonly Bytes[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
}
const box = (name: string, ...content: Bytes[]): Uint8Array<ArrayBuffer> => join([u32(8 + content.reduce((n, c) => n + c.length, 0)), text(name), ...content]);
/** Une boîte avec sa version, 0, et ses drapeaux. */
const full = (name: string, flags: number, ...content: Bytes[]): Uint8Array<ArrayBuffer> => box(name, u32(flags), ...content);
const table = (name: string, rows: readonly (readonly number[])[]): Uint8Array<ArrayBuffer> => full(name, 0, u32(rows.length), rows.flatMap((row) => row.flatMap(u32)));

/** L'image telle quelle, ni tournée ni agrandie. */
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);

const lengthOf = ({ samples }: Track): number => samples.reduce((sum, s) => sum + s.duration, 0);
const secondsOf = (track: Track): number => lengthOf(track) / track.timescale;
const isPicture = (format: Format): format is Extract<Format, { width: number }> => "width" in format;

/** Une étiquette MPEG-4 : son numéro, la longueur de son contenu, son contenu. */
const tag = (id: number, ...content: Bytes[]): Uint8Array<ArrayBuffer> => { const inside = join(content); return join([u8(id), u8(inside.length), inside]); };

/** Les fréquences que l'AAC sait nommer, par leur numéro. */
const AAC_RATES = [96_000, 88_200, 64_000, 48_000, 44_100, 32_000, 24_000, 22_050, 16_000, 12_000, 11_025, 8000];
/**
 * La recette du son en AAC. Safari la donne encore dans ses boîtes, une étiquette dans une autre (WebKit, fiche 302253) : on sort ce qu'il y a au fond.
 * S'il n'y a rien à en tirer, c'est de l'AAC simple : c'est ce que le jeu demande.
 */
function aacRecipe(config: Uint8Array | undefined, rate: number, channels: number): Uint8Array {
  const index = AAC_RATES.indexOf(rate);
  const plain = new Uint8Array([0x10 | (index >> 1), ((index & 1) << 7) | (channels << 3)]);
  // Une vraie recette ne commence jamais par 3 : aucun son n'est de la famille zéro.
  if (!config || config[0] !== 3) return config && config.length >= 2 ? config : plain;
  let at = 0;
  /** Entre dans une étiquette, et dit combien d'octets elle contient : sept chiffres par octet. */
  const enter = (id: number): number => {
    if (config[at++] !== id) return 0;
    let size = 0, byte = 128;
    while (byte & 128) { byte = config[at++] ?? 0; size = (size << 7) | (byte & 127); }
    return size;
  };
  if (!enter(3)) return plain;
  at += 3;
  if (!enter(4)) return plain;
  at += 13;
  const size = enter(5);
  return size >= 2 && at + size <= config.length ? config.subarray(at, at + size) : plain;
}

/** Comment décoder la piste. */
function entryOf(format: Format): Uint8Array<ArrayBuffer> {
  const start = [...zeros(6), ...u16(1)];
  if (isPicture(format)) {
    const { codec, width, height, config, colours } = format;
    return box(codec, start, zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff),
      codec === "avc1" ? box("avcC", config) : full("vpcC", 1 << 24, config),
      colours ? box("colr", text("nclx"), u16(colours.primaries), u16(colours.transfer), u16(colours.matrix), u8(colours.full ? 0x80 : 0)) : []);
  }
  const { codec, channels, rate, config } = format;
  const sound = [start, zeros(8), u16(channels), u16(16), zeros(4), u32(rate * 65_536)] as const;
  if (codec === "mp4a") return box(codec, ...sound, full("esds", 0,
    tag(3, u16(1), u8(0), tag(4, u8(0x40), u8(0x15), zeros(11), tag(5, aacRecipe(config, rate, channels))), tag(6, u8(2)))));
  // L'en-tête du navigateur range ses nombres à l'envers, « petit bout d'abord » ; le mp4, à l'endroit.
  const skip = config && config.length >= 12 ? config[10]! | (config[11]! << 8) : OPUS_SKIP;
  return box(codec, ...sound, box("dOps", u8(0), u8(channels), u16(skip), u32(rate), u16(0), u8(0)));
}

/** Durées des trames d'Opus, en échantillons : la famille de réglages choisit la ligne (RFC 6716, 3.1). */
const OPUS_FRAMES = { voice: [480, 960, 1920, 2880], both: [480, 960], music: [120, 240, 480, 960] } as const;
/** Échantillons joués par un bout de son compressé, lus dans ce bout : tous les navigateurs ne les annoncent pas juste. */
export function packetLength(codec: "mp4a" | "Opus", data: Uint8Array): number {
  if (codec === "mp4a") return 1024;
  const start = data[0] ?? 0;
  const config = start >> 3, count = start & 3;
  const frame = config < 12 ? OPUS_FRAMES.voice[config % 4]! : config < 16 ? OPUS_FRAMES.both[config % 2]! : OPUS_FRAMES.music[config % 4]!;
  return frame * (count === 0 ? 1 : count < 3 ? 2 : (data[1] ?? 0) & 63);
}

/** Des valeurs qui se suivent, comptées par séries. */
function runsOf(values: readonly number[]): [count: number, value: number][] {
  const runs: [number, number][] = [];
  for (const value of values) {
    const last = runs.at(-1);
    if (last && last[1] === value) last[0]++; else runs.push([1, value]);
  }
  return runs;
}

/** Les morceaux de la piste, par paquets d'une demi-seconde. */
function packetsOf({ samples, timescale }: Track): Sample[][] {
  const packets: Sample[][] = [];
  let at = 0;
  for (const sample of samples) {
    const k = Math.floor(at / timescale / PACKET + 1e-6);
    while (packets.length <= k) packets.push([]);
    packets[k]!.push(sample);
    at += sample.duration;
  }
  return packets.filter((p) => p.length > 0);
}

function trackBox(track: Track, id: number, packets: readonly Sample[][], offsets: readonly number[]): Uint8Array<ArrayBuffer> {
  const { format, samples, timescale } = track;
  const picture = isPicture(format);
  const [width, height] = picture ? [format.width, format.height] : [0, 0];
  // Combien de morceaux par paquet : on ne le dit que quand cela change.
  const counts = packets.map((p, i) => [i + 1, p.length, 1]).filter(([, count], i) => count !== packets[i - 1]?.length);
  return box("trak",
    full("tkhd", 3, zeros(8), u32(id), u32(0), u32(Math.round(secondsOf(track) * MOVIE)), zeros(8), u16(0), u16(picture ? 0 : 1), u16(picture ? 0 : 0x100), u16(0), MATRIX, u32(width * 65_536), u32(height * 65_536)),
    box("mdia",
      full("mdhd", 0, zeros(8), u32(timescale), u32(lengthOf(track)), u16(0x55c4), u16(0)),
      full("hdlr", 0, u32(0), text(picture ? "vide" : "soun"), zeros(12), text(picture ? "Image\0" : "Son\0")),
      box("minf",
        picture ? full("vmhd", 1, zeros(8)) : full("smhd", 0, zeros(4)),
        box("dinf", full("dref", 0, u32(1), full("url ", 1))),
        box("stbl",
          full("stsd", 0, u32(1), entryOf(format)),
          table("stts", runsOf(samples.map((s) => s.duration))),
          samples.some((s) => s.shift) ? full("ctts", 1 << 24, u32(runsOf(samples.map((s) => s.shift ?? 0)).length), runsOf(samples.map((s) => s.shift ?? 0)).flat().flatMap(u32)) : [],
          picture ? table("stss", samples.flatMap((s, i) => (s.key ? [[i + 1]] : []))) : [],
          table("stsc", counts),
          full("stsz", 0, u32(0), u32(samples.length), join(samples.map((s) => u32(s.data.length)))),
          table("stco", offsets.map((o) => [o]))))));
}

/**
 * Le fichier, en morceaux à mettre bout à bout. Tout ce qu'il faut savoir pour le lire est au début, puis l'image et le son se suivent,
 * une demi-seconde de l'une, une demi-seconde de l'autre.
 */
export function mp4(tracks: readonly Track[]): Uint8Array<ArrayBuffer>[] {
  if (tracks.length === 0 || tracks.some((t) => t.samples.length === 0)) throw new Error("Rien à mettre dans la vidéo.");
  const packets = tracks.map(packetsOf);
  const order = Array.from({ length: Math.max(...packets.map((p) => p.length)) }, (_, k) => packets.flatMap((p, track) => (p[k] ? [{ track, samples: p[k] }] : []))).flat();
  const head = (offsets: readonly (readonly number[])[]): Uint8Array<ArrayBuffer>[] => [
    box("ftyp", text("isom"), u32(0x200), text("isomiso2avc1mp41")),
    box("moov",
      full("mvhd", 0, zeros(8), u32(MOVIE), u32(Math.round(Math.max(...tracks.map(secondsOf)) * MOVIE)), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(tracks.length + 1)),
      ...tracks.map((t, i) => trackBox(t, i + 1, packets[i]!, offsets[i]!))),
  ];
  const sizeOf = (parts: readonly { readonly length: number }[]): number => parts.reduce((n, p) => n + p.length, 0);
  // La place des paquets dépend de la taille du début, qui ne dépend que de leur nombre : on l'écrit d'abord avec des zéros.
  let at = sizeOf(head(packets.map((p) => p.map(() => 0)))) + 8;
  const offsets: number[][] = tracks.map(() => []);
  for (const { track, samples } of order) { offsets[track]!.push(at); at += sizeOf(samples.map((s) => s.data)); }
  const data = order.map(({ samples }) => join(samples.map((s) => s.data)));
  return [...head(offsets), join([u32(8 + sizeOf(data)), text("mdat")]), ...data];
}
