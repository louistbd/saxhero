/** La scène d'une partie : décor, canard et partition, dessinés d'après la partie en cours. */
import { primaryFingering } from "../core/fingerings";
import type { SongSource } from "../core/notation";
import { HERO } from "../render/heros-data";
import { bellOf, drawBackdrop, drawConfetti, drawHero, drawHits, drawQuack } from "../render/scene";
import { createStaffRenderer } from "../render/staff";
import type { App } from "./app";
import { surface } from "./dom";
import { createConsole } from "./keyboard";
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
  /** Partition qu'on écrit en jouant. */
  readonly writing?: boolean;
  /** Place de la barre, de 0 à 1. Le canard reste alors sous la page : à gauche de la barre, il cacherait des notes à relire. */
  readonly playAt?: number;
}

/** Ce que la scène montre d'une partie. */
export type Shown = Pick<Run, "timeline" | "time" | "beat" | "hands" | "sounding" | "blowing" | "results" | "couacs" | "next" | "target" | "passage"> & { readonly options: Pick<Run["options"], "mode" | "autoBreath" | "demo"> };

export interface Stage {
  /** Le dessin, sur toute la fenêtre. */
  readonly canvas: HTMLElement;
  /** Les touches à enfoncer, en grand. */
  readonly keys: HTMLElement;
  /** À appeler quand une nouvelle partie commence. */
  reset(): void;
  draw(run: Shown, options?: StageOptions): void;
  /** L'instant du morceau sous un point de la fenêtre, s'il est sur la page. Les notes défilent. */
  timeAt(x: number, y: number): number | undefined;
  destroy(): void;
}

const QUACK_SECONDS = 0.7;
/** Au bilan, le chapeau gagné tombe après la lettre et le score. */
export const HAT_DELAY = 1.3;

/** Partage de la fenêtre : la bande de papier, et le canard qui déborde dessus, sauf s'il cacherait des notes. */
export function stageLayout(width: number, height: number, clear: boolean): { top: number; band: number; hero: number; heroX: number; feet: number } {
  const top = Math.max(64, height * 0.118);
  const band = Math.min(height * 0.52, width * 0.34);
  const under = height - top - band;
  const hero = Math.min(clear ? under * 0.94 : under + band * 0.4, width * 0.33);
  return { top, band, hero, heroX: Math.max(hero * 0.46, width * 0.13), feet: height * 0.975 };
}

export function createStage(app: App, song: SongSource): Stage {
  let staff = createStaffRenderer();
  const view = surface("decor", `Partition de ${song.title} : les notes arrivent vers la ligne de jeu`);
  const keys = createConsole(app);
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
      if (width < 100 || height < 100) return;
      const { calm } = app;
      const { hands, timeline, time, results, sounding } = run;
      const level = options.multiplier ?? 1;
      const target = timeline.notes[run.target];
      const free = options.playAt !== undefined;
      const fixed = app.settings.stillPage && !free;
      const l = stageLayout(width, height, fixed || free);
      const beat = run.beat;
      const right = hands.state.pitch === target?.midi;
      const clean = run.options.mode !== "apprendre" && run.options.autoBreath ? !sounding.wrong : right;
      const scene = { song: timeline.score.song.id, beat, level, calm };
      const ctx = view.begin();

      drawBackdrop(ctx, { x: 0, y: 0, width, height }, scene);
      if (level === 4 && !calm) drawConfetti(ctx, { x: 0, y: 0, width, height }, beat, 46);
      const places = staff.draw(ctx, { x: 0, y: l.top, width, height: l.band }, {
        timeline, time, results, next: run.next,
        player: { midi: run.blowing ? sounding.pitch : hands.state.pitch, blowing: run.blowing, right: run.options.demo || clean },
        loop: run.passage, fingeringsHiddenFrom: options.fingeringsHiddenFrom,
        fixed, playAt: options.playAt, writing: options.writing, showNames: app.settings.showNames, showFingerings: app.settings.showFingerings, labels: app.labels,
      });

      page = { top: l.top, bottom: l.top + l.band, at: (x) => time + (x - places.playX) / places.pixelsPerSecond };

      const quack = run.couacs.reduce((age, at) => (time - at >= 0 && time - at < age ? time - at : age), Infinity);
      const upset = quack < QUACK_SECONDS;
      // Au calme, il garde la pose : changer à chaque note le ferait gigoter.
      const act = options.finale ?? (calm ? "joue" : upset ? "couac" : run.blowing ? "joue" : "attente");
      drawHero(ctx, l.heroX, l.feet, l.hero, { act, beat, blowing: run.blowing, calm, hat: dress(options.finale ? HAT_DELAY : 0), ...(upset && !calm && !options.finale ? { since: quack } : {}) });
      if (upset && !options.finale) drawQuack(ctx, bellOf(l.heroX, l.feet, l.hero), quack, l.hero * 0.13, run.couacs.length, calm);
      drawHits(ctx, results, time, (note) => ({ x: places.noteX(note), y: places.noteY(note) }), places.gap, [width * 0.87, l.top * 0.5], calm);

      const now = `${width}|${height}|${places.playX}`;
      if (now !== placed) {
        placed = now;
        const root = view.canvas.parentElement!;
        for (const [name, value] of Object.entries({ haut: l.top, bande: l.band, jeu: places.playX, pavillon: l.heroX + ((HERO.right - HERO.footX) / HERO.tall) * l.hero })) root.style.setProperty(`--${name}`, `${Math.round(value)}px`);
      }
      const expected = target && !options.hideExpected ? primaryFingering(target.midi) : undefined;
      keys.draw({ pressed: hands.keys, expected, blowing: hands.state.breath > 0, right });
    },
    destroy: () => view.destroy(),
  };
}
