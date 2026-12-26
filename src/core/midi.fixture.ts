/** Pour les essais : écrit un petit fichier MIDI, comme le ferait un logiciel de musique. Les tics sont ceux du jeu, 48 par noire. */
export interface FixtureNote {
  readonly midi: number;
  readonly tick: number;
  readonly ticks: number;
  readonly velocity?: number;
}
export interface FixtureTrack {
  readonly name?: string;
  /** Instrument General MIDI, de 0 à 127. */
  readonly program?: number;
  /** De 0 à 15 ; 9 pour la batterie. */
  readonly channel?: number;
  readonly notes: readonly FixtureNote[];
}
export interface Fixture {
  readonly tracks: readonly FixtureTrack[];
  readonly bpm?: number;
  /** Plusieurs vitesses, à la place de `bpm`. */
  readonly tempos?: readonly { readonly tick: number; readonly bpm: number }[];
  /** Chiffrages et le tic où ils commencent. */
  readonly meters?: readonly { readonly tick: number; readonly beats: number; readonly beatType: number }[];
  readonly fifths?: number;
  readonly minor?: boolean;
  readonly title?: string;
  readonly marks?: readonly { readonly tick: number; readonly name: string }[];
  readonly division?: number;
  /** 0 : tout sur une seule piste. */
  readonly format?: 0 | 1;
}

const varlen = (n: number): number[] => {
  const out = [n & 0x7f];
  for (let v = n >> 7; v > 0; v >>= 7) out.unshift((v & 0x7f) | 0x80);
  return out;
};
const word = (n: number, bytes: number): number[] => Array.from({ length: bytes }, (_, i) => (n >> (8 * (bytes - 1 - i))) & 0xff);
const letters = (s: string): number[] => [...new TextEncoder().encode(s)];
const meta = (type: number, data: readonly number[]): number[] => [0xff, type, ...varlen(data.length), ...data];

/** Un fichier fait d'octets déjà prêts, une liste par piste. */
export function midiBytes(division: number, tracks: readonly (readonly number[])[], format = 1): Uint8Array<ArrayBuffer> {
  return new Uint8Array([...letters("MThd"), ...word(6, 4), ...word(format, 2), ...word(tracks.length, 2), ...word(division, 2),
    ...tracks.flatMap((t) => [...letters("MTrk"), ...word(t.length, 4), ...t])]);
}

interface Event { readonly at: number; readonly order: number; readonly bytes: readonly number[] }

/** Une piste : écarts de temps, et statut répété sous-entendu, comme dans les vrais fichiers. */
function chunk(events: readonly Event[]): number[] {
  const out: number[] = [];
  let [now, status] = [0, 0];
  for (const e of [...events].sort((a, b) => a.at - b.at || a.order - b.order)) {
    out.push(...varlen(e.at - now), ...(e.bytes[0] === status ? e.bytes.slice(1) : e.bytes));
    now = e.at;
    status = e.bytes[0]! < 0xf0 ? e.bytes[0]! : 0;
  }
  out.push(...varlen(0), ...meta(0x2f, []));
  return out;
}

export function midiFile({ tracks, bpm = 120, tempos = [{ tick: 0, bpm }], meters = [{ tick: 0, beats: 4, beatType: 4 }], fifths, minor = false, title, marks = [], division = 480, format = 1 }: Fixture): Uint8Array<ArrayBuffer> {
  const at = (tick: number): number => Math.round((tick * division) / 48);
  const head: Event[] = [
    ...(title === undefined ? [] : [{ at: 0, order: 0, bytes: meta(3, letters(title)) }]),
    ...tempos.map((t) => ({ at: at(t.tick), order: 1, bytes: meta(0x51, word(Math.round(60e6 / t.bpm), 3)) })),
    ...meters.map((m) => ({ at: at(m.tick), order: 2, bytes: meta(0x58, [m.beats, Math.log2(m.beatType), 24, 8]) })),
    ...(fifths === undefined ? [] : [{ at: 0, order: 3, bytes: meta(0x59, [fifths & 0xff, minor ? 1 : 0]) }]),
    ...marks.map((m) => ({ at: at(m.tick), order: 4, bytes: meta(6, letters(m.name)) })),
  ];
  const bodies = tracks.map((t, i): Event[] => {
    const channel = t.channel ?? (i < 9 ? i : i + 1);
    return [
      ...(t.name === undefined || format === 0 ? [] : [{ at: 0, order: 0, bytes: meta(3, letters(t.name)) }]),
      { at: 0, order: 1, bytes: [0xc0 | channel, t.program ?? 0] },
      // Une note s'éteint par une attaque de force nulle, comme le font beaucoup de logiciels.
      ...t.notes.flatMap((n) => [{ at: at(n.tick), order: 6, bytes: [0x90 | channel, n.midi, n.velocity ?? 90] }, { at: at(n.tick + n.ticks), order: 5, bytes: [0x90 | channel, n.midi, 0] }]),
    ];
  });
  const all = format === 0 ? [[...head, ...bodies.flat()]] : [head, ...bodies];
  return midiBytes(division, all.map(chunk), format);
}

/** « C4:4 r:4 D4:8 » en notes qui se suivent, à partir de `tick`. */
export function tune(text: string, tick = 0): FixtureNote[] {
  const out: FixtureNote[] = [];
  let now = tick;
  for (const token of text.trim().split(/\s+/)) {
    const [, step, sharp, octave, value, dot, triplet] = /^(?:r|([A-G])([#b]?)(-?\d)):(\d+)(\.?)(t?)$/.exec(token)!;
    const ticks = (192 / Number(value)) * (dot ? 1.5 : 1) * (triplet ? 2 / 3 : 1);
    if (step) out.push({ tick: now, ticks, midi: 12 * (Number(octave) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[step]! + (sharp === "#" ? 1 : sharp === "b" ? -1 : 0) });
    now += ticks;
  }
  return out;
}
