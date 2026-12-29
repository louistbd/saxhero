/** Lance un morceau : attend les sons, sa musique et ses images, puis ouvre le bon écran. */
import type { SongSource } from "../core/notation";
import { loadScene } from "../render/scene";
import type { App, Screen } from "./app";
import { gameScreen, type Work } from "./game";
import { improviseScreen } from "./improvise";
import { learnScreen } from "./learn";
import { lostMusic } from "./music";
import type { Mode } from "./run";

/** Ce qu'on fait d'un morceau : le jouer, l'apprendre, le travailler, ou en inventer la mélodie. */
export type Activity = Mode | "improviser";

export interface Launcher {
  /** `source` : le morceau tel que le jeu le garde ; il est écrit ici pour l'instrument du joueur, avec la deuxième voix s'il joue en duo. `work` : les mesures à travailler. Le dernier clic l'emporte. */
  start(source: SongSource, activity: Activity, duo?: boolean, work?: Work): Promise<void>;
  /** Ce qu'on attend, à dire au joueur. Vide s'il n'y a rien à dire. */
  status(): string;
  /** On quitte l'écran : le départ en attente est annulé. */
  cancel(): void;
}

export function createLauncher(app: App): Launcher {
  let request = 0;
  let waiting: SongSource | undefined;
  /** L'autre musicien n'a pas pu venir. */
  let alone = false;
  return {
    async start(source, activity, duo = false, work) {
      const mine = ++request;
      // Un solo s'invente seul.
      const song = duo && activity !== "improviser" ? app.duet(source) : app.fit(source);
      waiting = song;
      alone = false;
      await app.audio.unlock();
      app.audio.effect("valider");
      const [ready, partner, music] = await Promise.all([app.soundFailed ? app.loadSounds() : app.loading, app.callPartner(song.lead?.voice), app.openMusic(song), loadScene(app, app.sceneOf(song), app.hat.id)]);
      if (mine !== request) return;
      waiting = undefined;
      alone = !partner;
      if (!ready || !partner) return;
      const play = (a: App): Screen => (activity === "apprendre" ? learnScreen(a, song) : activity === "improviser" ? improviseScreen(a, song) : gameScreen(a, song, activity, work));
      app.show(music ? play : lostMusic(song.recording!, play));
    },
    status() {
      if (app.soundFailed || alone) return "Les sons n'ont pas pu être chargés. Vérifie ta connexion, puis choisis un mode pour réessayer.";
      if (!waiting) return "";
      return app.loaded < 1 ? `Les sons arrivent : ${Math.round(app.loaded * 100)} %` : waiting.recording ? "J'ouvre ta musique…" : "";
    },
    cancel() { request++; },
  };
}
