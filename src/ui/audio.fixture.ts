/** Pour les essais : le moteur de son, sans son. */
import type { AudioEngine, BandRequest, Recording, TakeRequest } from "../audio/types";
import type { PlayerState } from "../core/judge";
import type { Timeline } from "../core/notation";

export interface FakeAudio extends AudioEngine {
  now: number;
  bands: BandRequest[];
  takes: TakeRequest[];
  /** Les orchestres qui attendent : ce qu'on leur a demandé, et comment ils se sont arrêtés. */
  waiting: { readonly timeline: Timeline; readonly goes: { readonly at: number; readonly from: number; readonly to: number; readonly pace: number }[]; ended: "net" | "en douceur" | undefined }[];
  files: Recording[];
  stopped: number;
  played: PlayerState[];
}
/** Faux moteur : une horloge qu'on avance à la main, avec 40 ms de latence de sortie. */
export function fakeAudio(): FakeAudio {
  const a = {
    now: 10, bands: [] as BandRequest[], takes: [] as TakeRequest[], waiting: [] as FakeAudio["waiting"], files: [] as Recording[], stopped: 0, played: [] as PlayerState[],
    music: undefined, openMusic: async () => {}, load: async () => {}, unlock: async () => {},
    clock: () => a.now,
    heard: () => a.now - 0.04,
    heardAt: (ms: number) => ms / 1000 - 0.04,
    shownAt: (ms: number) => ms / 1000 - 0.04,
    play: (s: PlayerState) => { const l = a.played.at(-1); if (l?.breath !== s.breath || l?.pitch !== s.pitch) a.played.push(s); },
    startBand: (r: BandRequest) => { a.bands.push(r); return { stop: () => { a.stopped++; } }; },
    waitingBand: (timeline: Timeline) => {
      const band: FakeAudio["waiting"][number] = { timeline, goes: [], ended: undefined };
      a.waiting.push(band);
      return {
        go: (from: number, to: number, pace: number) => { if (band.ended) throw new Error("Cet orchestre est parti"); band.goes.push({ at: a.now, from, to, pace }); },
        // Comme le vrai : l'arrêter net après coup coupe aussi ce qui s'éteignait.
        stop: (ringing?: boolean) => { band.ended = ringing ? "en douceur" : "net"; },
      };
    },
    startTake: (take: TakeRequest) => { a.takes.push(take); return { stop: () => { a.stopped++; } }; },
    recordTake: async (o: Recording) => { a.files.push(o); return new Blob(); },
    render: async (o: Recording) => { a.files.push(o); return [new Float32Array(1), new Float32Array(1)]; },
    loadVoice: async () => {},
    click: () => {}, setVolumes: () => {}, setVoice: async () => {}, effect: () => {},
    setReal: () => {}, microphones: async () => [], openMicrophone: async () => { throw new Error("Pas de micro ici"); },
  };
  return a;
}
