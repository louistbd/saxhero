/** Pour les essais : le moteur de son, sans son. */
import type { AudioEngine, BandRequest, TakeRequest } from "../audio/types";
import type { PlayerState } from "../core/judge";

export interface FakeAudio extends AudioEngine {
  now: number;
  bands: BandRequest[];
  takes: TakeRequest[];
  files: Parameters<AudioEngine["recordTake"]>[0][];
  stopped: number;
  played: PlayerState[];
}
/** Faux moteur : une horloge qu'on avance à la main, avec 40 ms de latence de sortie. */
export function fakeAudio(): FakeAudio {
  const a = {
    now: 10, bands: [] as BandRequest[], takes: [] as TakeRequest[], files: [] as Parameters<AudioEngine["recordTake"]>[0][], stopped: 0, played: [] as PlayerState[],
    music: undefined, openMusic: async () => {}, load: async () => {}, unlock: async () => {},
    clock: () => a.now,
    heard: () => a.now - 0.04,
    heardAt: (ms: number) => ms / 1000 - 0.04,
    shownAt: (ms: number) => ms / 1000 - 0.04,
    play: (s: PlayerState) => { const l = a.played.at(-1); if (l?.breath !== s.breath || l?.pitch !== s.pitch) a.played.push(s); },
    startBand: (r: BandRequest) => { a.bands.push(r); return { stop: () => { a.stopped++; } }; },
    startTake: (take: TakeRequest) => { a.takes.push(take); return { stop: () => { a.stopped++; } }; },
    recordTake: async (o: Parameters<AudioEngine["recordTake"]>[0]) => { a.files.push(o); return new Blob(); },
    loadVoice: async () => {},
    click: () => {}, setVolumes: () => {}, setVoice: async () => {}, effect: () => {},
    setReal: () => {}, microphones: async () => [], openMicrophone: async () => { throw new Error("Pas de micro ici"); },
  };
  return a;
}
