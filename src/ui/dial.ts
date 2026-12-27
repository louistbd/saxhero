/** Ce que le joueur a sous les yeux quand il joue librement : le clavier dessiné, ou l'accordeur s'il a pris son vrai instrument. */
import { frenchNameOfMidi } from "../core/pitch";
import { drawMeter, REST } from "../render/meter";
import type { App } from "./app";
import { surface } from "./dom";
import { createKeyboard, type KeyboardState, type KeyboardView } from "./keyboard";
import { createStill } from "./still";

export interface Dial {
  readonly el: HTMLCanvasElement;
  /** `midi` : la note réelle avec ses centièmes, ou rien s'il fait silence. `right` : c'est la note qu'on attendait. */
  show(midi: number | undefined, name: string, right: boolean): void;
  destroy(): void;
}
/** Vitesse de l'aiguille, en fractions de son chemin par seconde : elle a du poids. */
const PACE = 16;

export function createDial(): Dial {
  const view = surface("cadran", "Accordeur : la note entendue, trop basse ou trop haute");
  let needle = REST;
  let before = performance.now();
  const changed = createStill();
  return {
    el: view.canvas,
    show(midi, name, right) {
      const now = performance.now();
      const target = midi === undefined ? REST : (midi - Math.round(midi)) * 2;
      needle += (target - needle) * (1 - Math.exp((-PACE * Math.min(100, now - before)) / 1000));
      before = now;
      // Caché, ou pas encore mis en page ; ou l'aiguille est arrêtée.
      if (view.width > 50 && changed(needle.toFixed(3), midi === undefined ? "" : name, right, view.width, view.height, devicePixelRatio)) drawMeter(view.begin(), { x: 0, y: 0, width: view.width, height: view.height }, { needle, name: midi === undefined ? "" : name, right });
    },
    destroy: view.destroy,
  };
}

export interface StationView extends Omit<KeyboardView, "draw"> {
  /** `replay` : la note écrite d'une réécoute, à montrer à la place de celle du joueur. */
  draw(state: KeyboardState, replay?: number): void;
  destroy(): void;
}
export function createStation(app: App): StationView {
  if (!app.real) return { ...createKeyboard(app), destroy() {} };
  const dial = createDial();
  const { transposition } = app.player;
  return {
    el: dial.el,
    draw({ blowing, expected, right = false }, replay) {
      const midi = replay === undefined ? app.tuning : blowing ? replay + transposition : undefined;
      dial.show(midi, midi === undefined ? "" : frenchNameOfMidi(Math.round(midi) - transposition), !expected || right);
    },
    destroy: dial.destroy,
  };
}
