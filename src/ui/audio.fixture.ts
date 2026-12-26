/** Pour les essais : le moteur de son, sans son. */
import type { AudioEngine, BandRequest } from "../audio/types";
import type { PlayerState } from "../core/judge";
import type { TakeSound } from "../core/take";

export interface FakeAudio extends AudioEngine {
  now: number;
  bands: BandRequest[];
  takes: { sounds: readonly TakeSound[]; zero: number }[];
  stopped: number;
  played: PlayerState[];
}
/** Faux moteur : une horloge qu'on avance à la main, avec 40 ms de latence de sortie. */
export function fakeAudio(): FakeAudio {
  const a = {
    now: 10, bands: [] as BandRequest[], takes: [] as { sounds: readonly TakeSound[]; zero: number }[], stopped: 0, played: [] as PlayerState[],
    music: undefined, openMusic: async () => {}, load: async () => {}, unlock: async () => {},
    clock: () => a.now,
    heard: () => a.now - 0.04,
    heardAt: (ms: number) => ms / 1000 - 0.04,
    shownAt: (ms: number) => ms / 1000 - 0.04,
    play: (s: PlayerState) => { const l = a.played.at(-1); if (l?.breath !== s.breath || l?.pitch !== s.pitch) a.played.push(s); },
    startBand: (r: BandRequest) => { a.bands.push(r); return { stop: () => { a.stopped++; } }; },
    startTake: (sounds: readonly TakeSound[], zero: number) => { a.takes.push({ sounds, zero }); return { stop: () => { a.stopped++; } }; },
    recordTake: async () => new Blob(),
    click: () => {}, setVolumes: () => {}, setVoice: async () => {}, effect: () => {},
    setReal: () => {}, microphones: async () => [], openMicrophone: async () => { throw new Error("Pas de micro ici"); },
  };
  return a;
}
