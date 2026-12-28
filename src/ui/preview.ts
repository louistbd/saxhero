/** L'extrait qu'on entend en choisissant un morceau : il tourne en boucle jusqu'au choix suivant. */
import type { BandHandle } from "../audio/types";
import { compileScore, makeTimeline, type SongSource } from "../core/notation";
import type { App } from "./app";

/** On laisse passer les morceaux survolés vite. */
const SETTLE_MS = 380;
const REST = 0.6;

export interface Preview {
  /** `asked` : le joueur l'a demandé, même s'il a coupé les extraits. `metronome` : avec un clic par temps, pour vérifier. */
  play(song: SongSource, asked?: boolean, metronome?: boolean): void;
  stop(): void;
}

export function createPreview(app: App): Preview {
  let band: BandHandle | undefined;
  let timer = 0;
  let request = 0;

  function stop(): void {
    request++;
    clearTimeout(timer);
    band?.stop();
    band = undefined;
  }

  return {
    stop,
    play(song, asked = false, metronome = false) {
      stop();
      if (!asked && !app.settings.previews) return;
      const mine = request;
      timer = window.setTimeout(() => void (async () => {
        // Avant le premier geste, le navigateur se tait : l'extrait part dès qu'il l'autorise.
        await app.audio.unlock();
        if (!(await app.loading) || mine !== request) return;
        await Promise.all([app.openMusic(song), app.callPartner(song.lead?.voice)]);
        if (mine !== request) return;
        const score = compileScore(song);
        const timeline = makeTimeline(score, 1);
        const last = score.measures[Math.min(song.preview.to, score.measures.length) - 1]!;
        const fromTick = score.measures[song.preview.from - 1]!.tick;
        const toTick = last.tick + last.ticks;
        const length = timeline.seconds(toTick) - timeline.seconds(fromTick) + REST;
        const loop = (): void => {
          if (mine !== request) return;
          band?.stop();
          band = app.audio.startBand({ timeline, fromTick, toTick, startAt: app.audio.clock() + 0.12, countInBeats: 0, melody: true, metronome });
          timer = window.setTimeout(loop, length * 1000);
        };
        loop();
      })(), SETTLE_MS);
    },
  };
}
