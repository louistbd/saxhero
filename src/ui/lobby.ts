/** Le fond vivant des menus : le décor du morceau, et le canard qui joue. */
import type { HeroAct } from "../render/heros-data";
import { pictures } from "../render/pictures";
import { decorReady, drawBackdrop, drawConfetti, drawHero, hatReady, rightOf, type HatView } from "../render/scene";
import type { App } from "./app";
import { surface } from "./dom";

export interface LobbyView {
  readonly song: string;
  readonly bpm: number;
  /** Place du canard, en part de la largeur, et sa taille en part de la hauteur. */
  readonly at: number;
  readonly size: number;
  /** Où sont ses pieds, en part de la hauteur. */
  readonly floor?: number;
  /** Retourne le décor, quand ce qu'il montre serait caché. */
  readonly mirror?: boolean;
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
    return now - at < 2 && !app.reduced ? { ...worn, change: { from, since: now - at } } : worn;
  };
}

/** Une image immobile est redessinée quand même de temps en temps, au cas où le navigateur l'aurait perdue. En millisecondes. */
const REFRESH = 1000;

export function createLobby(app: App): Lobby {
  const view = surface("decor", app.instrument === "sax" ? "Un canard joue du saxophone" : "Un canard joue de la trompette");
  const dress = createDresser(app);
  let beat = 0;
  let last = performance.now();
  /** Le dernier décor prêt : il reste jusqu'à ce que le suivant le soit. */
  let backdrop: { readonly song: string; readonly mirror: boolean } | undefined;
  /** Ce qui est à l'écran, et depuis quand. */
  let shown = "";
  let drawnAt = -Infinity;
  return {
    canvas: view.canvas,
    draw({ song, bpm, at, size, floor = 0.955, mirror = false, act = "joue", level = 1 }) {
      const now = performance.now();
      beat += (Math.min(100, now - last) / 60000) * bpm;
      last = now;
      const { width, height } = view;
      if (width < 100 || height < 100) return;
      const { calm, instrument } = app;
      if (!backdrop || decorReady(song)) backdrop = { song, mirror };
      const hat = dress();
      // Au calme, rien ne bouge tout seul : on ne redessine que ce qui a changé. Le ventilateur de l'ordinateur se tait.
      const wanted = [backdrop.song, backdrop.mirror, instrument, act, level, at, size, floor, width, height, devicePixelRatio, hat.id, hat.shiny, pictures.arrivals].join("|");
      if (calm && !hat.change && wanted === shown && now - drawnAt < REFRESH) return;
      shown = wanted;
      drawnAt = now;
      const tall = Math.min(height * size, width * 0.5);
      // Le sax peut sortir un peu de l'image. La trompette s'y perdrait presque toute : le canard se décale.
      const x = instrument === "sax" ? width * at : Math.min(width * at, width * 0.985 - rightOf(instrument, 0, tall));
      const ctx = view.begin();
      const scene = { ...backdrop, beat, level, calm };
      drawBackdrop(ctx, { x: 0, y: 0, width, height }, scene);
      if (level >= 4 && !calm) drawConfetti(ctx, { x: 0, y: 0, width, height }, beat, 60);
      drawHero(ctx, x, height * floor, tall, { instrument, act, beat, blowing: act === "joue", calm, hat });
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
