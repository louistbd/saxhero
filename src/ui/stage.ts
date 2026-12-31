/** La scène d'une partie : décor, canard et partition, dessinés d'après la partie en cours. */
import type { InstrumentId } from "../core/instruments";
import { plays, surely } from "../core/judge";
import type { SongSource } from "../core/notation";
import { nearestTo } from "../core/trumpet";
import { bellOf, drawBackdrop, drawConfetti, drawHero, drawHits, drawQuack, drawSpotlight, rightOf } from "../render/scene";
import { actionLabel } from "../input/bindings";
import { createStaffRenderer } from "../render/staff";
import type { StaffView } from "../render/types";
import type { App } from "./app";
import { surface, type Surface } from "./dom";
import { createConsole, type KeyboardView } from "./keyboard";
import { createDresser } from "./lobby";
import type { Run } from "./run";

export interface StageOptions {
  /** À partir de cette note, les doigts ne sont plus montrés. */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Ne pas montrer les clés à enfoncer. */
  readonly hideExpected?: boolean;
  readonly multiplier?: number;
  /** Fin du morceau : le canard fête ça, ou pas. */
  readonly finale?: "fete" | "couac" | undefined;
  /** Partition qui s'écrit en jouant, et ce qui y est écrit d'avance. */
  readonly writing?: StaffView["writing"];
  /** Notes à retrouver : on n'en montre que le rythme. */
  readonly hidden?: ReadonlySet<number> | undefined;
  /** C'est à l'orchestre de jouer. */
  readonly listening?: boolean;
  /** « Improviser » : les accords, et leurs notes. */
  readonly chords?: StaffView["chords"];
  /** Place de la barre, de 0 à 1. Le canard reste alors sous la page : à gauche de la barre, il cacherait des notes à relire. */
  readonly playAt?: number;
}

/** Ce que la scène montre d'une partie. */
export type Shown = Pick<Run, "timeline" | "time" | "beat" | "hands" | "sounding" | "blowing" | "right" | "results" | "couacs" | "next" | "target" | "passage"> & Partial<Pick<Run, "leaving">> & { readonly options: Pick<Run["options"], "mode"> };

export interface Stage {
  /** Le dessin, sur toute la fenêtre. */
  readonly canvas: HTMLElement;
  /** Les touches à enfoncer, en grand. */
  readonly keys: HTMLElement;
  /** À appeler quand une nouvelle partie commence. */
  reset(): void;
  /** Rend la place de chaque chose, ou rien si la fenêtre est trop petite pour dessiner. */
  draw(run: Shown, options?: StageOptions): Places | undefined;
  /** L'instant du morceau sous un point de la fenêtre, s'il est sur la page. Les notes défilent. */
  timeAt(x: number, y: number): number | undefined;
  destroy(): void;
}

/** Le haut de la partition et sa hauteur, la barre de jeu, et le bord droit du canard. */
export interface Places { readonly haut: number; readonly bande: number; readonly jeu: number; readonly pavillon: number }

/** « Improviser » : place de la ligne de jeu. À gauche, ce qu'on vient d'écrire ; à droite, les accords qui arrivent. */
export const SOLO_AT = 0.44;
const QUACK_SECONDS = 0.7;
/** Au bilan, le chapeau gagné tombe après la lettre et le score. */
export const HAT_DELAY = 1.3;

/** De combien le canard déborde sur la page, et son écart du bord. Le bras du trompettiste monte devant la barre : plus petit, il ne cache pas les pistons. */
const POSE: Readonly<Record<InstrumentId, { readonly rise: number; readonly away: number }>> = { sax: { rise: 0.4, away: 0.13 }, trompette: { rise: 0.17, away: 0.1 } };

/** Partage de la fenêtre : la bande de papier, et le canard qui déborde dessus, sauf s'il cacherait des notes. */
export function stageLayout(width: number, height: number, clear: boolean, instrument: InstrumentId = "sax"): { top: number; band: number; hero: number; heroX: number; feet: number } {
  const { rise, away } = POSE[instrument];
  const top = Math.max(64, height * 0.118);
  const band = Math.min(height * 0.52, width * 0.34);
  const under = height - top - band;
  const hero = Math.min(clear ? under * 0.94 : under + band * rise, width * 0.33);
  return { top, band, hero, heroX: Math.max(hero * 0.46, width * away), feet: height * 0.975 };
}

/** `on` : où dessiner, quand ce n'est pas sur la page. */
export function createStage(app: App, song: SongSource, on?: { readonly view: Surface; readonly keys: KeyboardView }): Stage {
  let staff = createStaffRenderer();
  const view = on?.view ?? surface("decor", `Partition de ${song.title} : les notes arrivent vers la ligne de jeu`);
  const keys = on?.keys ?? createConsole(app);
  const dress = createDresser(app);
  let placed = "";
  let page: { readonly top: number; readonly bottom: number; readonly at: (x: number) => number } | undefined;

  return {
    canvas: view.canvas,
    keys: keys.el,
    reset() { staff = createStaffRenderer(); },
    timeAt: (x, y) => (page && y > page.top && y < page.bottom ? page.at(x) : undefined),
    draw(run, options = {}) {
      const { width, height } = view;
      if (width < 100 || height < 100) return undefined;
      const { calm } = app;
      const { hands, timeline, time, results, sounding } = run;
      const level = options.multiplier ?? 1;
      const target = timeline.notes[run.target];
      const free = options.playAt !== undefined;
      const fixed = app.settings.stillPage && !free;
      const { instrument } = app;
      const l = stageLayout(width, height, fixed || free, instrument);
      // Au bilan, la partition s'en va : le canard a la scène pour lui. Ce qu'on vient d'inventer, lui, reste à lire.
      const bow = !!options.finale && !options.writing;
      const hero = bow ? Math.min(height * 0.76, width * 0.4) : l.hero;
      const [heroX, feet] = bow ? [width * 0.2, height * 0.965] : [l.heroX, l.feet];
      const beat = run.beat;
      const right = !!target && surely(hands.state, target.midi);
      // Avant de souffler, les pistons donnent plusieurs notes : le repère se pose sur la plus proche de celle qu'on attend.
      const { pitch, pitches } = hands.state;
      const ready = pitches ? nearestTo(pitches, target?.midi ?? pitch) : pitch;
      const scene = { song: app.sceneOf(song), beat, level, calm };
      const ctx = view.begin();

      drawBackdrop(ctx, { x: 0, y: 0, width, height }, scene);
      if (!bow) drawSpotlight(ctx, scene.song, heroX, feet, hero, true);
      if (level === 4 && !calm) drawConfetti(ctx, { x: 0, y: 0, width, height }, beat, 46);
      const places = staff.draw(ctx, { x: 0, y: l.top, width, height: l.band }, {
        timeline, time, results, next: run.next,
        player: { midi: run.blowing ? sounding.pitch : ready, blowing: run.blowing, right: run.right },
        loop: run.passage, fingeringsHiddenFrom: options.fingeringsHiddenFrom,
        fixed, playAt: options.playAt, writing: options.writing, hidden: options.hidden, listening: options.listening, chords: options.chords,
        breathKey: app.autoBreath ? actionLabel(app.settings.bindings, "souffle") : undefined,
        showNames: app.settings.showNames, showFingerings: app.settings.showFingerings, instrument: app.player, labels: app.labels,
      });

      page = { top: l.top, bottom: l.top + l.band, at: (x) => time + (x - places.playX) / places.pixelsPerSecond };

      if (bow) {
        drawBackdrop(ctx, { x: 0, y: 0, width, height }, scene);
        drawSpotlight(ctx, scene.song, heroX, feet, hero);
        if (level === 4 && !calm) drawConfetti(ctx, { x: 0, y: 0, width, height }, beat, 46);
      }

      const quack = run.couacs.reduce((age, at) => (time - at >= 0 && time - at < age ? time - at : age), Infinity);
      const upset = quack < QUACK_SECONDS;
      // Au calme, il garde la pose : changer à chaque note le ferait gigoter.
      const act = options.finale ?? (calm ? "joue" : upset ? "couac" : run.blowing ? "joue" : "attente");
      drawHero(ctx, heroX, feet, hero, { instrument, act, beat, blowing: run.blowing, calm, hat: dress(options.finale ? HAT_DELAY : 0), ...(upset && !calm && !options.finale ? { since: quack } : {}) });
      if (upset && !options.finale) drawQuack(ctx, bellOf(instrument, l.heroX, l.feet, l.hero), quack, l.hero * 0.13, run.couacs.length, calm);
      if (!bow) drawHits(ctx, results, time, (note) => ({ x: places.noteX(note), y: places.noteY(note) }), places.gap, [width * 0.87, l.top * 0.5], calm);

      const spots: Places = { haut: l.top, bande: l.band, jeu: places.playX, pavillon: rightOf(instrument, l.heroX, l.hero) };
      const now = `${width}|${height}|${places.playX}`;
      const root = view.canvas.parentElement;
      if (root && now !== placed) {
        placed = now;
        for (const [name, value] of Object.entries(spots)) root.style.setProperty(`--${name}`, `${Math.round(value)}px`);
      }
      // Une note à retrouver ne se trahit pas : ni touches à enfoncer, ni vert avant qu'elle sonne.
      const secret = !!options.hidden?.has(run.target);
      const expected = target && !options.hideExpected && !secret ? app.fingering(target.midi) : undefined;
      // La note d'avant se joue peut-être avec un autre doigté que celui du livre.
      const { leaving: before } = run;
      const leaving = before && (plays(hands.state, before.midi) ? hands.keys : app.fingering(before.midi));
      keys.draw({ pressed: hands.keys, expected, leaving, blowing: hands.state.breath > 0, right: right && !secret, judged: !options.listening });
      return spots;
    },
    destroy: () => view.destroy(),
  };
}
