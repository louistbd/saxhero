/** Ce qu'on vient d'improviser au jeu libre : enregistré au fil de l'eau, à réécouter avec le même orchestre, ou à garder en fichier. */
import type { AudioEngine, BandHandle, BandRequest, TakeRequest } from "../audio/types";
import type { Fingering } from "../core/keys";
import type { Timeline } from "../core/notation";
import { riffSounds } from "../core/riff";
import type { Sounding } from "../core/soloist";
import { recentPart, soundsBetween, Tape, type Take, type TakeHands, type TakeSound } from "../core/take";
import type { Answer } from "./dialogue";
import type { Layer } from "./riffs";

/** Ce qu'on réécoute au plus, en secondes. Plus long, on garde la fin. */
export const LONGEST = 150;
/** Moins de notes que ça, on essayait ses doigts. */
const FEWEST = 4;
/** Silence avant la première note, et résonance après la dernière. */
const BEFORE = 0.3;
const AFTER = 2;

/** Ce que montre la réécoute à cet instant. */
export interface Shown {
  readonly at: number;
  readonly keys: Fingering;
  readonly pitch: number;
  readonly blowing: boolean;
  /** La note de l'autre musicien, s'il joue. */
  readonly other: number | undefined;
  /** Mesure de la grille qu'on entend, à partir de 0 ; -1 sans orchestre. */
  readonly measure: number;
}
export interface Improvisation {
  /**
   * On repart de zéro. `turn` : ce que l'orchestre joue à chaque tour, s'il est là. Les heures se comptent alors depuis son premier temps.
   * `riffs` : ceux du joueur, qui tournent avec lui. `answers` : ce que lui répond l'autre musicien. Ces listes continuent de se remplir.
   */
  begin(turn: Timeline | undefined, riffs?: readonly Layer[], answers?: readonly Answer[]): void;
  /** Ce qu'on a entendu du joueur depuis. */
  readonly sounds: readonly TakeSound[];
  sound(at: number, sounding: Sounding): void;
  hands(at: number, hands: Omit<TakeHands, "at">): void;
  /** Il y a de quoi réécouter. */
  readonly ready: boolean;
  readonly playing: boolean;
  play(): void;
  stop(): void;
  keep(onProgress: (ratio: number) => void): Promise<Blob>;
  /** À appeler à chaque image. Plus rien quand c'est fini. */
  shown(): Shown | undefined;
}

export function createImprovisation(audio: Pick<AudioEngine, "clock" | "heard" | "startBand" | "startTake" | "recordTake">): Improvisation {
  interface Recorded { readonly tape: Tape; readonly turn: Timeline | undefined; readonly riffs: readonly Layer[]; readonly answers: readonly Answer[] }
  let recording: Recorded = { tape: new Tape(), turn: undefined, riffs: [], answers: [] };
  /** La dernière qui valait la peine : elle reste tant que la suivante n'a rien donné. */
  let kept: Recorded | undefined;
  let playback: { readonly take: Take; readonly other: readonly TakeSound[]; readonly turn: Timeline | undefined; readonly zero: number; readonly to: number; readonly handles: readonly BandHandle[] } | undefined;

  const worth = ({ tape }: Recorded): boolean => tape.take.sounds.filter((s) => s.breath).length >= FEWEST;
  const best = (): Recorded | undefined => (worth(recording) ? recording : kept);

  /** Les orchestres et les musiciens : le joueur d'abord, puis l'autre musicien et les riffs. `at` : l'heure où tout commence. */
  function parts(at: number): { bands: BandRequest[]; takes: TakeRequest[]; zero: number; take: Take; other: readonly TakeSound[]; turn: Timeline | undefined; from: number; to: number } | undefined {
    const chosen = best();
    if (!chosen) return undefined;
    const { tape: { take }, turn, riffs, answers } = chosen;
    const part = recentPart(take.sounds, LONGEST, turn?.duration);
    if (!part) return undefined;
    const { from } = part;
    // La conversation finit avec la dernière réponse.
    const said = answers.flatMap((a) => a.sounds);
    const to = Math.max(part.to, said.at(-1)?.at ?? -Infinity);
    const other = soundsBetween(said, from, to);
    const zero = at + BEFORE - from;
    const bands: BandRequest[] = [];
    if (turn) for (let k = Math.round(from / turn.duration); k * turn.duration < to; k++)
      bands.push({ timeline: turn, fromTick: 0, toTick: turn.score.ticks, startAt: zero + k * turn.duration, countInBeats: 0, melody: false, metronome: false });
    const loops = riffs.map((l): TakeRequest => ({ sounds: riffSounds(l.riff, Math.max(from, l.from), Math.min(to + AFTER, l.to)), zero, voice: l.voice, behind: l.behind }));
    const others = [...answers.slice(0, 1).map(({ voice }): TakeRequest => ({ sounds: other, zero, voice, beside: true })), ...loops].filter((t) => t.sounds.length);
    return { bands, takes: [{ sounds: soundsBetween(take.sounds, from, to), zero }, ...others], zero, take, other, turn, from, to };
  }

  function stop(): void {
    for (const handle of playback?.handles ?? []) handle.stop();
    playback = undefined;
  }

  return {
    stop,
    begin(turn, riffs = [], answers = []) {
      stop();
      kept = best();
      recording = { tape: new Tape(), turn, riffs, answers };
    },
    get sounds() { return recording.tape.take.sounds; },
    sound: (at, sounding) => { if (!playback) recording.tape.sound(at, sounding); },
    hands: (at, hands) => { if (!playback) recording.tape.hands(at, hands); },
    get ready() { return best() !== undefined; },
    get playing() { return playback !== undefined; },
    play() {
      stop();
      const p = parts(audio.clock());
      if (p) playback = { take: p.take, other: p.other, turn: p.turn, zero: p.zero, to: p.to, handles: [...p.bands.map((b) => audio.startBand(b)), ...p.takes.map((t) => audio.startTake(t))] };
    },
    async keep(onProgress) {
      const p = parts(0);
      if (!p) throw new Error("Rien à garder");
      return audio.recordTake({ bands: p.bands, takes: p.takes, seconds: BEFORE + p.to - p.from + AFTER }, onProgress);
    },
    shown() {
      if (!playback) return undefined;
      const { take, other, turn, zero, to } = playback;
      const at = audio.heard() - zero;
      if (at > to + AFTER) { stop(); return undefined; }
      const sound = take.sounds.findLast((s) => s.at <= at);
      const his = other.findLast((s) => s.at <= at);
      const bars = turn?.score.measures.length ?? 0;
      return {
        at, keys: take.hands.findLast((x) => x.at <= at)?.keys ?? new Set(), pitch: sound?.pitch ?? 0, blowing: !!sound?.breath,
        other: his?.breath ? his.pitch : undefined,
        measure: turn && at >= 0 ? Math.floor((at / turn.duration) * bars + 1e-6) % bars : -1,
      };
    },
  };
}
