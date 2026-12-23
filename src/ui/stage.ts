/** La scène d'une partie : la portée et le sax, dessinés d'après la partie en cours. */
import { primaryFingering } from "../core/fingerings";
import { createSaxRenderer } from "../render/sax";
import { createStaffRenderer } from "../render/staff";
import type { App } from "./app";
import { surface } from "./dom";
import type { Run } from "./run";

/** Place minimale entre deux notes, pour lire leur nom et leur doigté. */
const MIN_NOTE_GAP = 46;

export interface StageOptions {
  /** À partir de cette note, la portée ne montre plus les doigts. */
  readonly fingeringsHiddenFrom?: number | undefined;
  /** Ne pas entourer les clés sur le sax. */
  readonly hideExpected?: boolean;
}

export interface Stage {
  readonly staff: HTMLCanvasElement;
  readonly sax: HTMLCanvasElement;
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
  let measured: Run | undefined;
  let pixels = 150;

  return {
    staff: staffView.canvas,
    sax: saxView.canvas,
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
      sax.draw(saxView.begin(), { x: 0, y: 0, width: saxView.width, height: saxView.height }, {
        pressed: hands.keys, expected: target && !options.hideExpected ? primaryFingering(target.midi) : undefined,
        labels: app.labels, blowing: run.blowing, clock: app.audio.clock(), calm: app.calm,
      });
    },
    destroy() {
      staffView.destroy();
      saxView.destroy();
    },
  };
}
