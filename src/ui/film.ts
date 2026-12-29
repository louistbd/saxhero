/** Fait une vidéo : le jeu la dessine image par image, à son rythme, et le navigateur la compresse. Rien ne quitte l'ordinateur. */
import type { AudioEngine, BandHandle } from "../audio/types";
import { gainTo, PEAK } from "../audio/wav";
import { mp4, type Colours, type Sample, type Track } from "../core/mp4";

/** 1280 × 720, trente images par seconde : tous les téléphones savent le lire. */
export const FILM = { width: 1280, height: 720, rate: 30 } as const;
const { width, height, rate: RATE } = FILM;
/** Débits, en bits par seconde : une minute de vidéo pèse environ 12 Mo, et un morceau du jeu passe dans un message. */
const PICTURE_BITS = 1_500_000;
const SOUND_BITS = 160_000;
const SOUND_RATE = 48_000;
/** Une image complète toutes les quatre secondes : on peut avancer dans la vidéo. Ce sont les plus lourdes. */
const KEY_EVERY = 4 * RATE;
/** Images confiées d'avance au navigateur, au plus : chacune pèse quatre mégaoctets. */
const AHEAD = 6;
/** Temps de calcul avant de rendre la main à la page, en millisecondes. */
const BREATH = 24;
/** Le son se compresse par tranches de ce nombre d'échantillons. */
const BLOCK = 24_000;
/** Le mp4 compte le temps en trentièmes de seconde, découpés en mille. */
const TICK = 1000;

/** Ce qu'on sait lire partout d'abord. */
const PICTURES: readonly VideoEncoderConfig[] = [
  ...["avc1.64001f", "avc1.42e01f"].map((codec) => ({ codec, avc: { format: "avc" as const } })), { codec: "vp09.00.31.08" },
].map((c) => ({ ...c, width, height, bitrate: PICTURE_BITS, framerate: RATE }));
const SOUNDS: readonly AudioEncoderConfig[] = ["mp4a.40.2", "opus"].map((codec) => ({ codec, sampleRate: SOUND_RATE, numberOfChannels: 2, bitrate: SOUND_BITS }));

export interface Recipe { readonly pictures: readonly VideoEncoderConfig[]; readonly sound: AudioEncoderConfig }
/** Ce que ce navigateur sait compresser, du mieux lu au moins lu. Rien : il ne sait pas faire de vidéo. */
export async function filmRecipe(): Promise<Recipe | undefined> {
  if (!("VideoEncoder" in globalThis && "AudioEncoder" in globalThis)) return undefined;
  const known = async <C>(configs: readonly C[], ask: (config: C) => Promise<{ supported?: boolean | undefined }>): Promise<C[]> => {
    const answers = await Promise.all(configs.map((c) => ask(c).catch(() => ({ supported: false }))));
    return configs.filter((_, i) => answers[i]!.supported);
  };
  const [pictures, [sound]] = await Promise.all([known(PICTURES, (c) => VideoEncoder.isConfigSupported(c)), known(SOUNDS, (c) => AudioEncoder.isConfigSupported(c))]);
  return pictures.length > 0 && sound ? { pictures, sound } : undefined;
}

export interface Film {
  readonly seconds: number;
  /** Les deux voies du son, à 48 000 Hz. */
  sound(rate: number): Promise<readonly Float32Array<ArrayBuffer>[]>;
  /** Le film depuis le début. La fonction rendue dessine l'image de chaque instant, dans l'ordre. */
  roll(): (at: number) => HTMLCanvasElement;
}

/** Rend la main à la page. Une minuterie attendrait une seconde dès qu'on change d'onglet. */
const breathe = (): Promise<void> => new Promise((ok) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); ok(); };
  port2.postMessage(0);
});
/** La vidéo n'intéresse plus personne : on arrête de calculer. */
export class Left extends Error {}

const bytesOf = (chunk: EncodedVideoChunk | EncodedAudioChunk): Uint8Array => {
  const data = new Uint8Array(chunk.byteLength);
  chunk.copyTo(data);
  return data;
};
const viewOf = (source: AllowSharedBufferSource): Uint8Array => (ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength) : new Uint8Array(source));

/** Les couleurs, par leurs numéros dans la norme. */
const NUMBERS: Readonly<Record<string, number>> = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, "iec61966-2-1": 13 };
function coloursOf({ primaries, transfer, matrix, fullRange }: VideoColorSpaceInit = {}): Colours {
  return { primaries: NUMBERS[primaries ?? ""] ?? 1, transfer: NUMBERS[transfer ?? ""] ?? 1, matrix: NUMBERS[matrix ?? ""] ?? 1, full: fullRange ?? false };
}

async function pictures(config: VideoEncoderConfig, film: Film, onProgress: (ratio: number) => void, wanted: () => boolean): Promise<Track> {
  const chunks: { readonly data: Uint8Array; readonly at: number; readonly key: boolean }[] = [];
  let decoder: VideoDecoderConfig | undefined;
  let failed: DOMException | undefined;
  let wake = (): void => {};
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      decoder ??= meta?.decoderConfig;
      chunks.push({ data: bytesOf(chunk), at: Math.round((chunk.timestamp * RATE) / 1e6), key: chunk.type === "key" });
      wake();
    },
    error(e) { failed = e; wake(); },
  });
  try {
    encoder.configure(config);
    encoder.addEventListener("dequeue", () => wake());
    const draw = film.roll();
    const count = Math.ceil(film.seconds * RATE);
    let busy = performance.now();
    for (let i = 0; i < count; i++) {
      const frame = new VideoFrame(draw(i / RATE), { timestamp: Math.round((i * 1e6) / RATE), duration: Math.round(1e6 / RATE) });
      encoder.encode(frame, { keyFrame: i % KEY_EVERY === 0 });
      frame.close();
      while (!failed && encoder.encodeQueueSize > AHEAD) await new Promise<void>((ok) => { wake = ok; });
      if (performance.now() - busy > BREATH) {
        onProgress(i / count);
        await breathe();
        busy = performance.now();
      }
      if (!wanted()) throw new Left();
      if (failed) throw failed;
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  const { codec, colorSpace, description } = decoder ?? config as VideoDecoderConfig;
  const colours = coloursOf(colorSpace);
  // Les images arrivent dans l'ordre où il faut les décoder, qui n'est pas toujours celui où on les montre.
  const order = chunks.map((c) => c.at).sort((a, b) => a - b);
  const samples = chunks.map(({ data, at, key }, i): Sample => ({ data, key, duration: ((order[i + 1] ?? order[i]! + 1) - order[i]!) * TICK, shift: (at - order[i]!) * TICK }));
  const avc = codec.startsWith("avc1");
  if (avc && !description) throw new Error("Le navigateur n'a pas dit comment relire ses images.");
  return {
    timescale: RATE * TICK, samples,
    format: { codec: avc ? "avc1" : "vp09", width, height, colours, config: avc ? viewOf(description!) : new Uint8Array([0, 31, 0x82, colours.primaries, colours.transfer, colours.matrix, 0, 0]) },
  };
}

async function sound(config: AudioEncoderConfig, sides: readonly Float32Array[]): Promise<Track> {
  const samples: Sample[] = [];
  let decoder: AudioDecoderConfig | undefined;
  let failed: DOMException | undefined;
  const aac = config.codec.startsWith("mp4a");
  const encoder = new AudioEncoder({
    output(chunk, meta) {
      decoder ??= meta?.decoderConfig;
      samples.push({ data: bytesOf(chunk), key: true, duration: Math.round(((chunk.duration ?? 0) * SOUND_RATE) / 1e6) || (aac ? 1024 : 960) });
    },
    error(e) { failed = e; },
  });
  try {
    encoder.configure(config);
    const { length } = sides[0]!;
    const gain = gainTo(sides, PEAK);
    for (let at = 0; at < length; at += BLOCK) {
      const count = Math.min(BLOCK, length - at);
      const data = new Float32Array(count * sides.length);
      sides.forEach((side, i) => { for (let k = 0; k < count; k++) data[i * count + k] = side[at + k]! * gain; });
      const block = new AudioData({ format: "f32-planar", sampleRate: SOUND_RATE, numberOfFrames: count, numberOfChannels: sides.length, timestamp: Math.round((at * 1e6) / SOUND_RATE), data });
      encoder.encode(block);
      block.close();
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  const description = decoder?.description && viewOf(decoder.description);
  // Sans recette du navigateur : AAC simple, 48 000 Hz, deux voies.
  return { timescale: SOUND_RATE, samples, format: { codec: aac ? "mp4a" : "Opus", channels: sides.length, rate: SOUND_RATE, config: description ?? (aac ? new Uint8Array([0x11, 0x90]) : undefined) } };
}

/** Le fichier mp4. `wanted` : quelqu'un l'attend encore ; sinon, le calcul s'arrête sur `Left`. */
export async function makeFilm(film: Film, recipe: Recipe, onProgress: (ratio: number) => void, wanted: () => boolean): Promise<Blob> {
  const heard = film.sound(SOUND_RATE).then((sides) => sound(recipe.sound, sides));
  // S'il échoue pendant qu'on dessine, on ne le lit qu'à la fin.
  heard.catch(() => {});
  let seen: Track | undefined;
  let failure: unknown;
  for (const config of recipe.pictures) {
    try {
      seen = await pictures(config, film, onProgress, wanted);
      break;
    } catch (e) {
      if (e instanceof Left) throw e;
      // Une compression peut être annoncée et ne pas marcher : on essaie la suivante.
      console.warn(e);
      failure = e;
    }
  }
  if (!seen) throw failure;
  return new Blob(mp4([seen, await heard]), { type: "video/mp4" });
}

/** Une partie, ou un solo, qui se rejoue. */
export interface Replay {
  readonly time: number;
  start(): void;
  frame(ms: number): void;
}
const SILENT: BandHandle = { stop: () => {} };
/** Rejoue une partie sans un son, à l'instant qu'on veut : `show(t)` l'amène à l'instant `t` du morceau. On ne revient pas en arrière. */
export function project<R extends Replay>(audio: AudioEngine, open: (silent: AudioEngine) => R): { readonly run: R; show(time: number): void } {
  let now = 0;
  const clock = (): number => now;
  const nothing = (): void => {};
  const run = open({ ...audio, clock, heard: clock, heardAt: clock, shownAt: clock, play: nothing, effect: nothing, click: nothing, startBand: () => SILENT, startTake: () => SILENT });
  run.start();
  const zero = -run.time;
  return { run, show(time) { now = time + zero; run.frame(now * 1000); } };
}
