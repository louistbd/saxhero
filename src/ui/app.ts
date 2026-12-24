/** Ce que tous les écrans partagent : son, doigts, réglages, navigation. */
import { createAudioEngine } from "../audio/engine";
import { SAX_VOICES } from "../audio/timbre";
import type { AudioEngine } from "../audio/types";
import { FIRST_HAT, ownsHat, shines } from "../core/hats";
import type { SaxKey } from "../core/keys";
import { chooseLayout, saxLabels } from "../input/bindings";
import { Fingers } from "../input/fingers";
import type { Hands } from "./run";
import { loadSettings, rankOf, saveSettings, type Settings } from "./store";

export interface Screen {
  readonly el: HTMLElement;
  /** Appelé quand on quitte l'écran. */
  destroy(): void;
}
export type HandsListener = (performanceMs: number, hands: Hands) => void;
/** Renvoie vrai pour garder la touche pour soi. */
export type KeyListener = (e: KeyboardEvent, down: boolean) => boolean;

export class App {
  readonly audio: AudioEngine;
  readonly fingers: Fingers;
  /** L'ordinateur demande de réduire les animations : même les gestes brefs s'arrêtent. */
  readonly reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  settings: Settings;
  /** Le chapeau que porte le canard. */
  hat: { readonly id: string; readonly shiny: boolean };
  labels: ReadonlyMap<SaxKey, string>;
  /** Avancement du chargement des sons, de 0 à 1. */
  loaded = 0;
  /** Vrai quand tous les sons sont prêts, faux si le chargement a échoué. */
  loading: Promise<boolean>;
  soundFailed = false;
  readonly held = new Set<string>();

  readonly #root: HTMLElement;
  #screen: Screen | undefined;
  readonly #hands = new Set<HandsListener>();
  readonly #keys: KeyListener[] = [];

  constructor(root: HTMLElement) {
    this.#root = root;
    this.settings = loadSettings();
    this.hat = this.#wornHat();
    chooseLayout(this.settings.layout);
    this.audio = createAudioEngine();
    this.audio.setVolumes(this.settings.volumes);
    this.#setVoice();
    this.fingers = new Fingers(this.settings.bindings);
    this.labels = saxLabels(this.settings.bindings);
    this.loading = this.loadSounds();
    addEventListener("keydown", (e) => this.#onKey(e, true));
    addEventListener("keyup", (e) => this.#onKey(e, false));
    addEventListener("blur", () => this.#releaseAll());
    addEventListener("pointerdown", () => void this.audio.unlock());
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.#releaseAll(); });
  }

  /** Charge les sons ; à rappeler pour réessayer après un échec. */
  loadSounds(): Promise<boolean> {
    this.soundFailed = false;
    document.documentElement.dataset["sons"] = "arrivent";
    this.loading = this.audio.load((r) => { this.loaded = r; }).then(
      () => { this.loaded = 1; document.documentElement.dataset["sons"] = "prets"; return true; },
      (error: unknown) => { console.error(error); this.soundFailed = true; document.documentElement.dataset["sons"] = "absents"; return false; });
    return this.loading;
  }

  /** Rien ne bouge tout seul, sauf si le joueur le demande dans les réglages. */
  get calm(): boolean {
    return this.reduced || !this.settings.motion;
  }

  get hands(): Hands {
    return { state: this.fingers.state, keys: this.fingers.keys };
  }

  show(screen: (app: App) => Screen): void {
    this.#screen?.destroy();
    this.#hands.clear();
    this.#keys.length = 0;
    this.audio.play({ breath: 0, pitch: this.fingers.pitch });
    document.documentElement.classList.toggle("calme", this.calm);
    this.#screen = screen(this);
    this.#root.replaceChildren(this.#screen.el);
    // Fermeture à l'iris, comme dans un vieux dessin animé.
    if (!this.calm) this.#screen.el.animate([{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }], { duration: 380, easing: "cubic-bezier(.3,.1,.3,1)" });
    scrollTo(0, 0);
  }

  update(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    if (patch.voice !== undefined) this.#setVoice();
    if (patch.hat !== undefined) this.hat = this.#wornHat();
    if (patch.volumes) this.audio.setVolumes(patch.volumes);
    if (patch.bindings) this.fingers.setBindings(patch.bindings);
    if (patch.layout) chooseLayout(patch.layout);
    if (patch.bindings || patch.layout) this.refreshLabels();
  }

  /** Le sax choisi, ou le premier si le choix n'existe plus. */
  get voice(): (typeof SAX_VOICES)[number] {
    return SAX_VOICES.find((v) => v.id === this.settings.voice) ?? SAX_VOICES[0]!;
  }
  #setVoice(): void {
    this.audio.setVoice(this.voice.id).catch((e: unknown) => console.warn("Ce sax n'a pas pu être chargé", e));
  }

  /** Le chapeau choisi, ou celui de départ s'il n'est pas encore gagné. */
  #wornHat(): App["hat"] {
    const rank = rankOf(this.settings.hat);
    return ownsHat(this.settings.hat, rank) ? { id: this.settings.hat, shiny: shines(rank) } : { id: FIRST_HAT, shiny: false };
  }

  refreshLabels(): void {
    this.labels = saxLabels(this.settings.bindings);
  }

  /** Écoute les mains jusqu'au changement d'écran, ou jusqu'à l'appel de la fonction renvoyée. */
  onHands(listener: HandsListener): () => void {
    this.#hands.add(listener);
    return () => this.#hands.delete(listener);
  }

  /** Écoute les touches brutes, avant le sax. La dernière inscrite passe en premier. */
  onKey(listener: KeyListener): () => void {
    this.#keys.push(listener);
    return () => {
      const i = this.#keys.indexOf(listener);
      if (i >= 0) this.#keys.splice(i, 1);
    };
  }

  #onKey(e: KeyboardEvent, down: boolean): void {
    if (down) {
      if (!e.repeat) this.held.add(e.code);
      void this.audio.unlock();
      // Dans un champ de texte, toutes les touches servent à écrire.
      if (e.target instanceof HTMLInputElement && ["text", "search"].includes(e.target.type)) return;
    } else this.held.delete(e.code);
    // Un Mac n'annonce pas les touches relâchées pendant qu'on tient Cmd : sans ça, elles resteraient enfoncées.
    if (!down && (e.code === "MetaLeft" || e.code === "MetaRight")) this.#releaseAll();
    const kept = [...this.#keys].reverse().some((listener) => listener(e, down));
    if (kept) e.preventDefault();
    // Une touche lâchée l'est toujours, même si un écran la garde pour lui.
    if (kept && down) return;
    // Les raccourcis du navigateur et les champs de saisie restent libres.
    if (down && (e.ctrlKey || e.metaKey || e.altKey)) return;
    if (!this.fingers.isBound(e.code)) return;
    // Les doigts sont revenus sur le sax. Au clavier, une liste s'ouvre avec Alt + flèche.
    if (down && e.target instanceof HTMLSelectElement) e.target.blur();
    e.preventDefault();
    if (down ? this.fingers.press(e.code) : this.fingers.release(e.code)) this.#emit(e.timeStamp);
  }

  #releaseAll(): void {
    this.held.clear();
    this.fingers.releaseAll();
    this.#emit(performance.now());
  }

  #emit(at: number): void {
    for (const listener of this.#hands) listener(at, this.hands);
  }
}

/** Temps laissé aux doigts pour finir de se lever, en secondes. */
const LIFT = 0.045;

/**
 * Jeu libre : on entend ce qu'on joue, sans morceau. À appeler à chaque image ; dit si le sax sonne.
 * `gesture` reçoit chaque geste à son heure exacte : 0 pour le silence, un nouveau numéro à chaque souffle.
 */
export function freePlay(app: App, gesture?: (performanceMs: number, breath: number, pitch: number) => void): () => boolean {
  let breath = 0;
  let count = 1_000_000;
  let pitch = 0;
  let fingers = 0;
  let liftedAt = -Infinity;
  const update = (): void => {
    const { state, keys } = app.hands;
    const now = app.audio.clock();
    if (!app.settings.autoBreath || state.breath) breath = state.breath;
    else if (keys.size === 0) breath = 0;
    else if (breath === 0) breath = ++count;
    if (keys.size < fingers && breath) liftedAt = now;
    else if (keys.size > fingers || !breath) liftedAt = -Infinity;
    fingers = keys.size;
    // Les doigts se lèvent l'un après l'autre : on ne fait pas entendre les notes de passage.
    if (breath && now - liftedAt >= LIFT) pitch = state.pitch;
    app.audio.play({ breath, pitch: breath ? pitch : state.pitch });
  };
  app.onHands((at, { state }) => {
    update();
    gesture?.(at, breath, state.pitch);
  });
  return () => {
    update();
    return breath > 0;
  };
}
