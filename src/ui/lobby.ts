/** Le fond vivant des menus : le décor du morceau, et le canard qui joue. */
import type { HeroAct } from "../render/heros-data";
import { pictures } from "../render/pictures";
import { decorReady, drawBackdrop, drawConfetti, drawHero, drawSpotlight, hatReady, rightOf, type HatView } from "../render/scene";
import type { App } from "./app";
import { h, surface } from "./dom";
import { createStill } from "./still";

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
  /** Le canard seul, à poser devant autre chose. Tant que ce canevas n'est pas sur la page, le canard est sur le décor. */
  readonly front: HTMLElement;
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

export function createLobby(app: App): Lobby {
  const view = surface("decor", app.instrument === "sax" ? "Un canard joue du saxophone" : "Un canard joue de la trompette");
  const ahead = surface("devant", "");
  ahead.canvas.ariaHidden = "true";
  const dress = createDresser(app);
  let beat = 0;
  let last = performance.now();
  /** Le dernier décor prêt : il reste jusqu'à ce que le suivant le soit. */
  let backdrop: { readonly song: string; readonly mirror: boolean } | undefined;
  const changed = createStill();
  return {
    canvas: view.canvas,
    front: ahead.canvas,
    draw({ song, bpm, at, size, floor = 0.955, mirror = false, act = "joue", level = 1 }) {
      const now = performance.now();
      beat += (Math.min(100, now - last) / 60000) * bpm;
      last = now;
      const apart = ahead.canvas.isConnected;
      const { width, height } = apart ? ahead : view;
      if (width < 100 || height < 100 || view.width < 100) return;
      const { calm, instrument } = app;
      if (!backdrop || decorReady(song)) backdrop = { song, mirror };
      const hat = dress();
      // Au calme, rien ne bouge tout seul : on ne redessine que ce qui a changé. Le ventilateur de l'ordinateur se tait.
      const fresh = changed(backdrop.song, backdrop.mirror, instrument, act, level, at, size, floor, width, height, view.width, view.height, devicePixelRatio, hat.id, hat.shiny, pictures.arrivals);
      if (calm && !hat.change && !fresh) return;
      const tall = Math.min(height * size, width * (apart ? 0.8 : 0.5));
      // Le sax peut sortir un peu de l'image. La trompette s'y perdrait presque toute : le canard se décale.
      const x = instrument === "sax" ? width * at : Math.min(width * at, width * 0.985 - rightOf(instrument, 0, tall));
      const ctx = view.begin();
      const scene = { ...backdrop, beat, level, calm };
      const room = { x: 0, y: 0, width: view.width, height: view.height };
      drawBackdrop(ctx, room, scene);
      if (level >= 4 && !calm) drawConfetti(ctx, room, beat, 60);
      if (!apart) drawSpotlight(ctx, backdrop.song, x, height * floor, tall);
      drawHero(apart ? ahead.begin() : ctx, x, height * floor, tall, { instrument, act, beat, blowing: act === "joue", calm, hat });
    },
    destroy: () => { view.destroy(); ahead.destroy(); },
  };
}

/** Le nom du jeu, comme sur une affiche : deux lignes de même largeur, et un disque à la place du O. */
export function logo(tag: "h1" | "p" = "h1"): HTMLElement {
  return h(tag, { class: "logo", aria: { label: "Sax Hero" } },
    h("span", { aria: { hidden: "true" } }, "SAX"), h("span", { aria: { hidden: "true" } }, "HER", h("i", { class: "vinyle" })));
}
