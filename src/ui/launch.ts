/** Lance un morceau : attend les sons, sa musique et ses images, puis ouvre le bon écran. */
import type { SongSource } from "../core/notation";
import { songFor } from "../core/transpose";
import { loadScene } from "../render/scene";
import type { App, Screen } from "./app";
import { gameScreen } from "./game";
import { learnScreen } from "./learn";
import { lostMusic } from "./music";
import type { Mode } from "./run";

export interface Launcher {
  /** `source` : le morceau tel que le jeu le garde ; il est écrit ici pour l'instrument du joueur. Le dernier clic l'emporte. */
  start(source: SongSource, mode: Mode): Promise<void>;
  /** Ce qu'on attend, à dire au joueur. Vide s'il n'y a rien à dire. */
  status(): string;
  /** On quitte l'écran : le départ en attente est annulé. */
  cancel(): void;
}

export function createLauncher(app: App): Launcher {
  let request = 0;
  let waiting: SongSource | undefined;
  return {
    async start(source, mode) {
      const mine = ++request;
      waiting = source;
      await app.audio.unlock();
      app.audio.effect("valider");
      const song = songFor(source, app.instrument);
      const [ready, music] = await Promise.all([app.soundFailed ? app.loadSounds() : app.loading, app.openMusic(song), loadScene(app.instrument, app.sceneOf(song), app.hat.id)]);
      if (mine === request) waiting = undefined;
      if (!ready || mine !== request) return;
      const play = (a: App): Screen => (mode === "apprendre" ? learnScreen(a, song) : gameScreen(a, song, mode));
      app.show(music ? play : lostMusic(song.recording!, play));
    },
    status() {
      if (app.soundFailed) return "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer.";
      if (!waiting) return "";
      return app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : waiting.recording ? "J'ouvre ta musique…" : "";
    },
    cancel() { request++; },
  };
}
