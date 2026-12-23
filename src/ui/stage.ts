/** La scène d'une partie : la piste ou la partition, et le sax, dessinés d'après la partie en cours. */
import { primaryFingering } from "../core/fingerings";
import type { SaxKey } from "../core/keys";
import type { SongSource } from "../core/notation";
import { createHighwayRenderer } from "../render/highway";
import { visibleSeconds } from "../render/highway-layout";
import { createSaxRenderer } from "../render/sax";
import { createStaffRenderer } from "../render/staff";
import type { App } from "./app";
import { h, surface } from "./dom";
import { createKeyboard } from "./keyboard";
import type { Run } from "./run";
import { roadColors, themeOf } from "./themes";

/** Place minimale entre deux notes de la portée, pour lire leur nom et leur doigté. */
const MIN_NOTE_GAP = 46;

export interface StageOptions {
  /** À partir de cette note, les doigts ne sont plus montrés. */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Ne pas montrer les clés à enfoncer. */
  readonly hideExpected?: boolean;
  /** Papier en cours : l'encre suit. */
  readonly multiplier?: number;
}

export interface Stage {
  readonly board: HTMLElement;
  readonly sax: HTMLCanvasElement;
  /** À appeler quand une nouvelle partie commence. */
  reset(): void;
  draw(run: Run, options?: StageOptions): void;
  destroy(): void;
}

const NO_LABELS: ReadonlyMap<SaxKey, string> = new Map();

export function createStage(app: App, song: SongSource): Stage {
  const asScore = app.settings.showScore;
  const theme = themeOf(song);
  const sax = createSaxRenderer();
  const highway = createHighwayRenderer();
  let staff = createStaffRenderer();
  const view = surface(asScore ? "portee-canvas" : "piste-canvas", asScore ? `Partition de ${song.title}` : `Les notes de ${song.title} arrivent vers les touches`);
  const saxView = surface("sax-canvas", "Saxophone : tes doigts sur les clés");
  const keyboard = asScore ? createKeyboard(app) : undefined;
  let measured: Run | undefined;
  let pixels = 150;
  let seconds = 3;
  let edgeShown = "";
  const board = h("section", { class: asScore ? "scene partition" : "scene" }, h("div", { class: "plateau" }, view.canvas, keyboard?.el));

  function measure(run: Run): void {
    measured = run;
    const { notes, speed } = run.timeline;
    seconds = visibleSeconds(notes.map((n) => n.start), speed);
    const minGap = notes.reduce((g, n, i) => (i ? Math.min(g, (n.start - notes[i - 1]!.start) * speed) : g), 1);
    pixels = Math.min(340, Math.max(150, MIN_NOTE_GAP / minGap)) * speed;
  }

  return {
    board,
    sax: saxView.canvas,
    reset() { staff = createStaffRenderer(); },
    draw(run, options = {}) {
      if (measured !== run) measure(run);
      const { hands, timeline, time, results } = run;
      const target = timeline.notes[run.target];
      const box = { x: 0, y: 0, width: view.width, height: view.height };
      const colors = roadColors(theme, options.multiplier);
      const right = hands.state.pitch === target?.midi;
      const { fingeringsHiddenFrom } = options;
      if (asScore)
        staff.draw(view.begin(), box, {
          timeline, time, pixelsPerSecond: pixels, results, next: run.next, player: { midi: hands.state.pitch, blowing: run.blowing },
          couacs: run.couacs, loop: run.passage, fingeringsHiddenFrom,
          showNames: app.settings.showNames, showFingerings: app.settings.showFingerings, colors, calm: app.calm,
        });
      else
        highway.draw(view.begin(), box, {
          timeline, time, seconds, results, next: run.next, pressed: hands.keys, right, blowing: run.blowing,
          labels: app.labels, showNames: app.settings.showNames, fingeringsHiddenFrom, loop: run.passage,
          colors, clock: app.audio.clock(), waiting: run.options.mode === "apprendre", calm: app.calm,
        });
      if (!asScore) {
        const edge = `${Math.round(highway.rightEdge(0.16))}px`;
        if (edge !== edgeShown) board.style.setProperty("--droite", (edgeShown = edge));
      }
      const expected = target && !options.hideExpected ? primaryFingering(target.midi) : undefined;
      keyboard?.draw({ pressed: hands.keys, expected, blowing: hands.state.breath > 0, right });
      sax.draw(saxView.begin(), { x: 0, y: 0, width: saxView.width, height: saxView.height }, {
        pressed: hands.keys, expected, labels: NO_LABELS, blowing: run.blowing, clock: app.audio.clock(), calm: app.calm,
      });
    },
    destroy() {
      view.destroy();
      saxView.destroy();
    },
  };
}
