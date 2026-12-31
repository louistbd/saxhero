/** La vidéo d'une partie ou d'un solo : ce qu'on y voit, ce qu'on y entend, et le panneau qui la prépare. */
import type { AudioEngine, EffectName, Recording } from "../audio/types";
import type { JudgeEvent } from "../core/judge";
import type { SongSource } from "../core/notation";
import { drawBill, drawHeader, drawPads, drawVerdict, type Bill, type Header } from "../render/film";
import { inkOf } from "../render/inks";
import type { App } from "./app";
import { download, h, plate } from "./dom";
import { FILM, filmRecipe, Left, makeFilm, project, type Film, type Recipe, type Replay } from "./film";
import { padRows, type KeyboardState } from "./keyboard";
import { choice as button, minutes, percent, RANKS, verdictOf, type Overlay } from "./parts";
import { RING, Run, TAIL } from "./run";
import { SoloRun } from "./soloRun";
import { createStage, SOLO_AT, type Shown, type StageOptions } from "./stage";

const { width, height } = FILM;
/** Ce qui précède le premier temps, et le temps que la carte de fin reste, en secondes. */
const BEFORE = 0.3;
const CARD = 4.6;
/** Taille d'un texte courant, comme dans une fenêtre de cette taille. */
const UNIT = 15;
/** La carte de fin, à droite du canard et de la ligne de jeu. */
const BILL = { x: 590, y: 96, width: 640, height: 530 } as const;
/** La couleur de chaque lettre, comme au bilan. */
const MEDALS: Readonly<Record<(typeof RANKS)[number], string>> = { S: "#FFD02E", A: "#59E89C", B: "#6CC4FF", C: "#FFA48C", D: "#C9BFDC", E: "#C9BFDC" };

let known: Promise<Recipe | undefined> | undefined;
/** Ce que ce navigateur sait compresser. Rien : le jeu ne propose pas de vidéo. */
export const recipe = (): Promise<Recipe | undefined> => (known ??= filmRecipe());

/** La fin : comment la salle applaudit, si le canard fait la fête, et ce que dit la carte. */
interface Ending extends Pick<Bill, "rank" | "score" | "detail"> { readonly effect: EffectName; readonly happy: boolean }
/** Ce qu'on voit à un instant. */
interface Look extends Pick<Header, "points" | "level"> { readonly shown: Shown; readonly options?: StageOptions }
interface Subject<R extends Replay> {
  readonly song: SongSource;
  /** Sous le titre. */
  readonly by: string;
  /** Le son, avec `BEFORE` secondes avant le premier temps. */
  readonly recording: Recording;
  readonly end: Ending;
  /** Rejoue la partie avec ce moteur muet, et répète ce que le jeu en dit. */
  open(silent: AudioEngine, say: (e: JudgeEvent) => void): R;
  look(run: R): Look;
}

/** Avec quoi on a joué : c'est ce qui étonne le plus. */
function instrumentLine(app: App): string {
  const sax = app.instrument === "sax";
  return app.real ? `Joué avec ${sax ? "un vrai saxophone" : "une vraie trompette"}` : `Joué au clavier d'ordinateur, avec les vrais doigtés ${sax ? "du saxophone" : "de la trompette"}`;
}

function filmOf<R extends Replay>(app: App, { song, by, recording, end, open, look }: Subject<R>): Film {
  /** L'orchestre s'est tu : la carte arrive, et la salle applaudit. */
  const closing = recording.seconds - RING + TAIL;
  const seconds = closing + CARD;
  return {
    seconds,
    sound: (rate) => app.audio.render({ ...recording, effects: [{ name: end.effect, at: closing }], seconds }, rate),
    roll() {
      const view = plate(width, height);
      const ink = inkOf(song.id);
      let keys: KeyboardState | undefined;
      const stage = createStage(app, song, { view, keys: { el: view.canvas, draw: (state) => { keys = state; } } });
      let now = 0;
      let said: NonNullable<ReturnType<typeof verdictOf>> & { readonly at: number } | undefined;
      const { run, show } = project(app.audio, (silent) => open(silent, (e) => {
        const word = verdictOf(e, !!app.real);
        if (word) said = { ...word, at: now };
      }));
      const bill: Bill = { ...end, title: song.title, how: instrumentLine(app) };
      return (at) => {
        now = at - BEFORE;
        show(now);
        const over = at >= closing;
        const { shown, options, points, level = 1 } = look(run);
        // Sous la carte, le dernier accord n'a plus rien à dire.
        const { haut, bande, jeu, pavillon } = stage.draw(shown, over ? { ...options, chords: undefined, multiplier: end.happy ? 4 : 1, finale: end.happy ? "fete" : "couac" } : { ...options, multiplier: level })!;
        const ctx = view.canvas.getContext("2d")!;
        const under = haut + bande;
        if (over) drawBill(ctx, BILL, ink, bill, at - closing, app.calm);
        else {
          drawHeader(ctx, width, haut, ink, { title: song.title, by, progress: now / (closing - BEFORE - TAIL), level, ...(points !== undefined && { points }) });
          if (keys) drawPads(ctx, width - 1.8 * UNIT, under + 1.8 * UNIT, UNIT, padRows(app, keys));
          if (said) drawVerdict(ctx, Math.max(jeu, pavillon) + 0.8 * UNIT, under + 1.3 * UNIT + 2.9 * UNIT * 0.82, 2.9 * UNIT, said.text, said.kind, now - said.at, app.calm);
        }
        return view.canvas;
      };
    },
  };
}

/** Une partie finie. `pearls` : son rang, de 0 (E) à 5 (S) ; `effect` : comment la salle l'a saluée. */
export function gameFilm(app: App, done: Run, { pearls, effect }: { readonly pearls: number; readonly effect: EffectName }): Film {
  const { score } = done.timeline;
  const { song } = score;
  const { points, justesse, bestStreak } = done.score.summary();
  const letter = RANKS[pearls]!;
  return filmOf(app, {
    song, by: `${song.credit}${song.lead ? ", en duo" : ""}`, recording: done.recording(BEFORE),
    end: {
      effect, happy: pearls >= 2, rank: { letter, color: MEDALS[letter] }, score: [points.toLocaleString("fr-FR"), "points"],
      detail: `${percent(justesse)} de justesse, ${bestStreak} ${bestStreak > 1 ? "notes" : "note"} à la suite`,
    },
    open(silent, say) {
      const run = new Run(score, silent, { ...done.options, replay: done.take, latency: 0, live: undefined });
      run.onEvent = say;
      return run;
    },
    look: (run) => ({ shown: run, points: run.score.points.toLocaleString("fr-FR"), level: run.score.multiplier }),
  });
}

/** Un solo, sur la grille d'un morceau. */
export function soloFilm(app: App, done: SoloRun): Film {
  const { song } = done.options;
  const { notes, inside } = done.summary;
  return filmOf(app, {
    song, by: "Solo improvisé", recording: done.recording(BEFORE),
    end: { effect: "foule", happy: true, score: [String(notes), notes > 1 ? "notes improvisées" : "note improvisée"], detail: `dont ${inside} avec l'accord` },
    open: (silent) => new SoloRun(silent, { ...done.options, replay: done, latency: 0 }),
    look: (run) => ({ shown: run.shown, options: { playAt: SOLO_AT, chords: { list: run.chords, up: run.up } } }),
  });
}

/**
 * Prépare la vidéo dans le panneau, puis l'enregistre. Rend de quoi abandonner.
 * `song` : sur une chanson du joueur, la musique n'est pas au jeu ; `done` : elle est faite, ou elle ne se fera pas ; `cancel` : le joueur n'en veut plus.
 */
export function keepVideo(panel: Overlay, film: Film, name: string, { song, done, cancel }: { readonly song: SongSource; done(): void; cancel(): void }): () => void {
  let wanted = true;
  const stop = (): void => { wanted = false; };
  const back = (): HTMLElement => h("div", { class: "modes" }, button("Revenir au bilan", done, true));
  const bar = h("progress", { max: 1, value: 0, aria: { label: "Calcul de la vidéo" } });
  const share = h("p", {}, percent(0));
  panel.open("Ta vidéo", h("p", {}, "Le jeu la dessine image par image. Elle reste sur ton ordinateur."), h("div", { class: "calcul" }, bar, share),
    h("div", { class: "modes" }, button("Annuler", () => { stop(); cancel(); })));
  void (async () => {
    try {
      const file = await makeFilm(film, (await recipe())!, (ratio) => { bar.value = ratio; share.textContent = percent(ratio); }, () => wanted && panel.el.isConnected);
      if (!wanted) return;
      download(file, name);
      panel.open("Ta vidéo est prête !", h("p", {}, `« ${name} » est dans tes téléchargements : ${minutes(film.seconds)}, ${Math.max(1, Math.round(file.size / 1e6))}\u00a0Mo.`), h("p", {}, song.recording ? "Envoie-la à tes proches. On y entend ta chanson : avant de la mettre en ligne, vérifie que tu en as le droit." : "Envoie-la à qui tu veux."), back());
    } catch (e) {
      if (e instanceof Left) return;
      console.warn(e);
      if (wanted) panel.open("La vidéo ne s'est pas faite", h("p", {}, "Ce navigateur s'est arrêté en route. « Garder le son » marche toujours."), back());
    }
  })();
  return stop;
}

/** Le bouton. Il reste caché si ce navigateur ne sait pas faire de vidéo. */
export function videoButton(onclick: () => void): HTMLButtonElement {
  const b = h("button", { type: "button", class: "lien", hidden: true, onclick: () => { b.blur(); onclick(); } }, "Garder la vidéo");
  return b;
}
/** Le montre si ce navigateur sait faire. On ne le demande qu'une fois la partie finie : la réponse peut occuper l'ordinateur. */
export const offerVideo = (b: HTMLButtonElement): void => void recipe().then((r) => { b.hidden = !r; });
