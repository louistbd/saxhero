/** Le fond vivant des menus : le décor du morceau, le canard qui bat la mesure, et le public. */
import type { HeroAct } from "../render/heros-data";
import { drawBackdrop, drawConfetti, drawCrowd, drawHero, hatReady, type HatView } from "../render/scene";
import type { App } from "./app";
import { surface } from "./dom";

export interface LobbyView {
  readonly song: string;
  readonly bpm: number;
  /** Place du canard, en part de la largeur, et sa taille en part de la hauteur. */
  readonly at: number;
  readonly size: number;
  readonly act?: HeroAct;
  readonly level?: number;
}
export interface Lobby {
  readonly canvas: HTMLElement;
  draw(view: LobbyView): void;
  destroy(): void;
}

/** Suit le chapeau porté : quand il change, le canard en change devant nous. `delay` : secondes d'attente avant. */
export function createDresser(app: App): (delay?: number) => HatView {
  let worn = app.hat;
  let from = worn.id;
  let at = -Infinity;
  return (delay = 0) => {
    const now = performance.now() / 1000;
    if (app.hat !== worn && hatReady(app.hat.id)) {
      from = worn.id;
      worn = app.hat;
      if (from !== worn.id) at = now + delay;
    }
    return now - at < 2 ? { ...worn, change: { from, since: now - at } } : worn;
  };
}

export function createLobby(app: App): Lobby {
  const view = surface("decor", "Un canard joue du saxophone devant son public");
  const dress = createDresser(app);
  let beat = 0;
  let last = performance.now();
  return {
    canvas: view.canvas,
    draw({ song, bpm, at, size, act = "joue", level = 1 }) {
      const now = performance.now();
      beat += (Math.min(100, now - last) / 60000) * bpm;
      last = now;
      const { width, height } = view;
      if (width < 100 || height < 100) return;
      const { calm } = app;
      const ctx = view.begin();
      const scene = { song, beat, level, calm };
      drawBackdrop(ctx, { x: 0, y: 0, width, height }, scene);
      if (level >= 4 && !calm) drawConfetti(ctx, { x: 0, y: 0, width, height }, beat, 60);
      drawHero(ctx, width * at, height * 0.955, Math.min(height * size, width * 0.5), { act, beat, blowing: act === "joue", calm, hat: dress() });
      const crowd = Math.min(height * 0.17, width * 0.1);
      drawCrowd(ctx, { x: 0, y: height - crowd, width, height: crowd }, scene);
    },
    destroy: () => view.destroy(),
  };
}

/** Le nom du jeu, lettre par lettre : elles dansent. */
export function logo(tag: "h1" | "p" = "h1"): HTMLElement {
  const el = document.createElement(tag);
  el.className = "logo";
  el.setAttribute("aria-label", "Sax Hero");
  el.replaceChildren(...["Sax", "Hero"].map((word, w) => {
    const line = document.createElement("span");
    line.setAttribute("aria-hidden", "true");
    line.append(...[...word].map((letter, i) => {
      const b = document.createElement("b");
      b.textContent = letter;
      b.style.setProperty("--rang", String(w * 3 + i));
      return b;
    }));
    return line;
  }));
  return el;
}
