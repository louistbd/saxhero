/** La scène d'une partie : la portée, le sax et le clavier, dessinés d'après la partie en cours. */
import { primaryFingering } from "../core/fingerings";
import { createSaxRenderer } from "../render/sax";
import { createStaffRenderer } from "../render/staff";
import type { App } from "./app";
import { surface } from "./dom";
import { createKeyboard } from "./keyboard";
import type { Run } from "./run";

/** Place minimale entre deux notes, pour lire leur nom et leur doigté. */
const MIN_NOTE_GAP = 46;

export interface StageOptions {
  /** À partir de cette note, la portée ne montre plus les doigts. */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Ne pas montrer les clés à enfoncer. */
  readonly hideExpected?: boolean;
}

export interface Stage {
  readonly staff: HTMLCanvasElement;
  readonly sax: HTMLCanvasElement;
  readonly keyboard: HTMLElement;
  /** À appeler quand une nouvelle partie commence. */
  reset(): void;
  draw(run: Run, options?: StageOptions): void;
  destroy(): void;
}

export function createStage(app: App, title: string): Stage {
  const sax = createSaxRenderer();
  let staff = createStaffRenderer();
  const staffView = surface("portee-canvas", `Partition de ${title}`);
  const saxView = surface("sax-canvas", "Saxophone : les clés à enfoncer sont entourées");
  const keyboard = createKeyboard(app);
  let measured: Run | undefined;
  let pixels = 150;

  return {
    staff: staffView.canvas,
    sax: saxView.canvas,
    keyboard: keyboard.el,
    reset() { staff = createStaffRenderer(); },
    draw(run, options = {}) {
      if (measured !== run) {
        measured = run;
        const { notes, speed } = run.timeline;
        // Même espacement quelle que soit la vitesse.
        const minGap = notes.reduce((g, n, i) => (i ? Math.min(g, (n.start - notes[i - 1]!.start) * speed) : g), 1);
        pixels = Math.min(340, Math.max(150, MIN_NOTE_GAP / minGap)) * speed;
      }
      const { hands } = run;
      const target = run.timeline.notes[run.target];
      staff.draw(staffView.begin(), { x: 0, y: 0, width: staffView.width, height: staffView.height }, {
        timeline: run.timeline, time: run.time, pixelsPerSecond: pixels,
        results: run.results, next: run.next, player: { midi: hands.state.pitch, blowing: run.blowing },
        couacs: run.couacs, loop: run.passage, fingeringsHiddenFrom: options.fingeringsHiddenFrom,
        showNames: app.settings.showNames, showFingerings: app.settings.showFingerings, calm: app.calm,
      });
      const expected = target && !options.hideExpected ? primaryFingering(target.midi) : undefined;
      keyboard.draw({ pressed: hands.keys, expected, blowing: hands.state.breath > 0, right: hands.state.pitch === target?.midi });
      sax.draw(saxView.begin(), { x: 0, y: 0, width: saxView.width, height: saxView.height }, {
        pressed: hands.keys, expected,
        labels: app.labels, blowing: run.blowing, clock: app.audio.clock(), calm: app.calm,
      });
    },
    destroy() {
      staffView.destroy();
      saxView.destroy();
    },
  };
}
