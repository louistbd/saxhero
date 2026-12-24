/** L'orchestre du jeu libre : un morceau sans mélodie, qui tourne en boucle sans jamais perdre le temps. */
import type { AudioEngine, BandHandle } from "../audio/types";
import { compileScore, makeTimeline, type SongSource, type Timeline } from "../core/notation";

/** Le tour suivant se prépare un peu avant la fin de celui-ci : l'horloge du son fait le reste. */
const AHEAD = 1.2;
const LEAD = 0.25;

export interface Backing {
  /** Compte une mesure, puis joue. Le son doit être débloqué et chargé. */
  start(song: SongSource): void;
  stop(): void;
  /** À appeler à chaque image. Rend la mesure qu'on entend, à partir de 0, ou -1 avant la première et à l'arrêt. */
  measure(): number;
}

export function createBacking(audio: Pick<AudioEngine, "clock" | "heard" | "startBand">): Backing {
  let playing: { readonly timeline: Timeline; readonly from: number; readonly length: number; turns: number } | undefined;
  let bands: BandHandle[] = [];

  function turn(countIn = 0): void {
    const { timeline, from, length, turns } = playing!;
    bands.push(audio.startBand({
      timeline, fromTick: 0, toTick: timeline.score.ticks, startAt: from + turns * length, countInBeats: countIn, melody: false, metronome: false,
    }));
    playing!.turns++;
    // Deux tours en arrière, plus rien ne résonne.
    if (bands.length > 2) bands.shift()!.stop();
  }
  function stop(): void {
    for (const band of bands) band.stop();
    bands = [];
    playing = undefined;
  }

  return {
    stop,
    start(song) {
      stop();
      const timeline = makeTimeline(compileScore(song), 1);
      const length = timeline.seconds(timeline.score.ticks) - timeline.seconds(0);
      playing = { timeline, length, turns: 0, from: audio.clock() + LEAD + (song.beats * 60) / song.bpm };
      turn(song.beats);
    },
    measure() {
      if (!playing) return -1;
      const { from, length, timeline } = playing;
      const now = audio.clock();
      // Onglet resté caché : on a manqué des tours entiers, on ne rejoue pas le retard.
      playing.turns = Math.max(playing.turns, Math.floor((now - from) / length));
      if (now > from + playing.turns * length - AHEAD) turn();
      const heard = audio.heard() - from;
      const { measures } = timeline.score;
      return heard < 0 ? -1 : Math.floor((heard / length) * measures.length + 1e-6) % measures.length;
    },
  };
}
