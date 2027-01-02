/** Ce que tous les écrans partagent : son, doigts, réglages, navigation. */
import { createAudioEngine } from "../audio/engine";
import type { Microphone } from "../audio/micro";
import { VOICES, type SaxVoice } from "../audio/timbre";
import type { AudioEngine } from "../audio/types";
import type { Concert } from "../core/concert";
import { secondVoice } from "../core/duo";
import { FIRST_HAT, ownsHat, shines } from "../core/hats";
import { INSTRUMENTS, usualFingering, VALVES_ONLY, type Instrument, type InstrumentId } from "../core/instruments";
import { isLip, type Fingering, type Key } from "../core/keys";
import type { SongSource } from "../core/notation";
import { surely } from "../core/judge";
import { delayed, REALS, type Real } from "../core/real";
import { songFor } from "../core/transpose";
import { nearestTo } from "../core/trumpet";
import { chooseLayout, keyLabels, realLabels, type Action } from "../input/bindings";
import { Fingers } from "../input/fingers";
import { everyFrame } from "./dom";
import { findMusic } from "./musicFiles";
import { PARTNER } from "./partner";
import { RealHands } from "./realHands";
import type { Hands } from "./run";
import { hatRank, loadSettings, saveSettings, wayOf, type Settings, type Way } from "./store";

export interface Screen {
  readonly el: HTMLElement;
  /** Appelé quand on quitte l'écran. */
  destroy(): void;
}
/** D'où part un morceau, donc où l'on revient en le quittant. */
export interface Menu {
  readonly screen: (app: App) => Screen;
  /** Ce que dit le bouton qui y ramène. L'accueil propose un autre morceau. */
  readonly name?: string;
  /** La ville de la tournée où l'on joue : elle sert de scène, et son public parle au bilan. */
  readonly city?: string;
  /** Le concert en cours : le bilan y inscrit le morceau, et propose la suite. */
  readonly concert?: { now: Concert };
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
  labels: ReadonlyMap<Key, string>;
  /** Avancement du chargement des sons, de 0 à 1. */
  loaded = 0;
  /** Vrai quand tous les sons sont prêts, faux si le chargement a échoué. Rien n'est demandé avant le premier `loadSounds`. */
  loading = Promise.resolve(false);
  soundFailed = false;
  readonly held = new Set<string>();
  /** L'accueil ou la tournée, selon le dernier ouvert. */
  menu: Menu;
  /** Les notes écrites que l'écran attend en ce moment. Au micro, elles départagent ce qu'on entend mal. */
  awaits: () => readonly number[] = () => [];

  readonly #root: HTMLElement;
  #screen: Screen | undefined;
  readonly #hands = new Set<HandsListener>();
  readonly #keys: KeyListener[] = [];
  /** Le vrai instrument du joueur, au micro. Sans lui, on joue au clavier. */
  #real: { readonly hands: RealHands; readonly quiet: () => void; readonly lost: Menu["screen"] } | undefined;

  constructor(root: HTMLElement, home: Menu["screen"]) {
    this.#root = root;
    this.menu = { screen: home };
    this.settings = loadSettings();
    this.hat = this.#wornHat();
    chooseLayout(this.settings.layout);
    this.audio = createAudioEngine();
    this.audio.setVolumes(this.settings.volumes);
    this.#setVoice();
    this.fingers = new Fingers(this.settings.bindings, this.settings);
    this.fingers.room = this.settings.room;
    if (this.settings.narrow) this.fingers.learn("étroit");
    // Un clavier étroit le reste. Qu'il soit large ne se garde pas : la prochaine fois, ce sera peut-être un autre.
    this.fingers.onLearn = (kind) => this.update({ narrow: kind === "étroit" });
    this.labels = keyLabels(this.settings.bindings, this.settings.instrument);
    addEventListener("keydown", (e) => this.#onKey(e, true));
    addEventListener("keyup", (e) => this.#onKey(e, false));
    addEventListener("blur", () => this.#releaseAll());
    addEventListener("pointerdown", () => void this.audio.unlock());
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.#releaseAll(); });
  }

  /** Charge les sons, une fois `first` fini ; à rappeler pour réessayer après un échec. */
  loadSounds(first: Promise<unknown> = Promise.resolve()): Promise<boolean> {
    this.soundFailed = false;
    document.documentElement.dataset["sons"] = "arrivent";
    this.loading = first.then(() => this.audio.load((r) => { this.loaded = r; })).then(
      () => { this.loaded = 1; document.documentElement.dataset["sons"] = "prets"; return true; },
      (error: unknown) => { console.error(error); this.soundFailed = true; document.documentElement.dataset["sons"] = "absents"; return false; });
    return this.loading;
  }

  #opening: { readonly id: string; readonly done: Promise<boolean> } | undefined;
  /** Ouvre la musique d'un morceau posé dessus. Faux si ce navigateur n'a pas, ou plus, le fichier. Les autres morceaux n'attendent rien. */
  openMusic({ recording }: Pick<SongSource, "recording">): Promise<boolean> {
    if (!recording || this.audio.music === recording.id) return Promise.resolve(true);
    const { id } = recording;
    if (this.#opening?.id !== id) {
      const done = findMusic(id).then(async (bytes) => {
        if (!bytes) return false;
        await this.audio.openMusic(id, bytes);
        return true;
      }).catch((error: unknown) => { console.warn(error); return false; }).finally(() => { if (this.#opening?.id === id) this.#opening = undefined; });
      this.#opening = { id, done };
    }
    return this.#opening!.done;
  }

  /** Fait venir l'autre musicien, s'il en faut un : charge sa voix. Faux si ses sons manquent. */
  async callPartner(voice: string | undefined): Promise<boolean> {
    if (voice === undefined) return true;
    return this.audio.loadVoice(voice).then(() => true, (error: unknown) => { console.warn(error); return false; });
  }

  /** Rien ne bouge tout seul, sauf si le joueur le demande dans les réglages. */
  get calm(): boolean {
    return this.reduced || !this.settings.motion;
  }

  get hands(): Hands {
    return this.#real ? this.#real.hands.hands : { state: this.fingers.state, keys: this.fingers.keys };
  }

  /** Le vrai instrument dont le joueur joue en ce moment. */
  get real(): Real | undefined {
    return this.#real?.hands.real;
  }
  /** La note réelle que joue le vrai instrument, avec ses centièmes. */
  get tuning(): number | undefined {
    return this.#real?.hands.tuning;
  }
  /** Le joueur prend son vrai instrument, déjà réglé. `lost` : l'écran à montrer si le micro se débranche. */
  playReal(microphone: Microphone, real: Real, lost: Menu["screen"]): void {
    this.playKeys();
    this.fingers.releaseAll();
    const hands = new RealHands(this.audio, microphone, real, (at) => this.#emit(at), () => { this.playKeys(); this.show(lost); });
    hands.awaits = () => this.awaits();
    this.#real = { hands, lost, quiet: everyFrame(() => hands.listen(performance.now())) };
    this.audio.setReal(REALS[real.id].player.transposition);
    this.refreshLabels();
    this.update({ real: { ...this.settings.real, [this.instrument]: real } });
  }
  /** Retour au clavier. */
  playKeys(): void {
    this.releaseMicrophone()?.close();
  }
  /** Retour au clavier, mais le micro reste ouvert pour qui le demande : le navigateur n'aura pas à redemander son accord. */
  releaseMicrophone(): Microphone | undefined {
    if (!this.#real) return undefined;
    const { hands, quiet } = this.#real;
    quiet();
    this.#real = undefined;
    this.audio.setReal(undefined);
    this.refreshLabels();
    return hands.stop();
  }
  /** Les notes du vrai instrument arrivent en retard de `seconds` : on les attendra d'autant plus. */
  delayReal(seconds: number): void {
    if (!this.#real) return;
    const { lost, hands: { real } } = this.#real;
    this.playReal(this.releaseMicrophone()!, delayed(real, seconds), lost);
  }
  /** Retard des oreilles sur les doigts, à retirer. Au micro, il est déjà dans le réglage. */
  get latency(): number {
    return this.#real ? 0 : this.settings.latency;
  }
  /** Pour une partie au micro : de combien les notes arrivent après avoir été jouées. */
  get live(): { readonly lag: number } | undefined {
    return this.real && { lag: this.real.lag };
  }
  /** Sa façon de jouer, qui a ses propres records. */
  get way(): Way {
    return wayOf(this.settings, !!this.#real);
  }

  /** Le décor où l'on joue : la ville de la tournée, sinon celui du morceau. */
  sceneOf(song: Pick<SongSource, "id">): string {
    return this.menu.city ?? song.id;
  }

  /** L'instrument que le joueur a choisi. */
  get instrument(): InstrumentId {
    return this.settings.instrument;
  }
  /** Le même, avec les doigtés à montrer : sans les lèvres quand le jeu s'en occupe. */
  get player(): Instrument {
    if (this.real) return REALS[this.real.id].player;
    return this.instrument === "trompette" && this.fingers.playing.autoLips ? VALVES_ONLY : INSTRUMENTS[this.instrument];
  }
  /** Ce morceau, écrit pour l'instrument du joueur, avec l'orchestre dans son ton. */
  fit(song: SongSource): SongSource {
    return songFor(song, this.instrument, this.player.transposition);
  }
  /** Le même, en duo : l'autre musicien joue l'air, et le joueur la deuxième voix. */
  duet(song: SongSource): SongSource {
    return secondVoice(this.fit(song), PARTNER[this.instrument].voice);
  }
  fingering(midi: number): Fingering {
    return usualFingering(this.player, midi);
  }
  /** Les premiers pas de cet instrument ont été vus. */
  get welcomed(): boolean {
    return this.instrument === "sax" ? this.settings.welcomed : this.settings.trumpetWelcomed;
  }
  welcome(): void {
    this.update(this.instrument === "sax" ? { welcomed: true } : { trumpetWelcomed: true });
  }
  /** Au sax, le jeu peut souffler à la place du joueur. À la trompette, souffler fait partie du jeu. */
  get autoBreath(): boolean {
    return !this.#real && this.instrument === "sax" && this.settings.autoBreath;
  }
  /** Ce qui fait sonner cette note, une fois les doigts posés. */
  breathFor(midi: number): Action {
    return this.instrument === "sax" ? "souffle" : [...this.fingering(midi)].find(isLip) ?? "levreDoGrave";
  }
  /** Jusqu'au prochain écran, aucune note n'est attendue : le joueur choisit lui-même ses lèvres, et les doigts disent tout. */
  playFreely(): void {
    this.fingers.play({ instrument: this.instrument, autoLips: false, free: true });
  }

  show(screen: (app: App) => Screen): void {
    this.#screen?.destroy();
    this.#hands.clear();
    this.#keys.length = 0;
    this.awaits = () => [];
    this.audio.play({ breath: 0, pitch: this.fingers.pitch });
    this.fingers.play(this.settings);
    document.documentElement.classList.toggle("calme", this.calm);
    this.#screen = screen(this);
    this.#root.replaceChildren(this.#screen.el);
    // Fermeture à l'iris, comme dans un vieux dessin animé.
    if (!this.calm) this.#screen.el.animate([{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }], { duration: 380, easing: "cubic-bezier(.3,.1,.3,1)" });
    scrollTo(0, 0);
  }

  update(patch: Partial<Settings>): void {
    if (patch.instrument && patch.instrument !== this.instrument) this.playKeys();
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    if (patch.instrument || patch.voice !== undefined || patch.trumpetVoice !== undefined) this.#setVoice();
    if (patch.instrument || patch.autoLips !== undefined) this.fingers.play(this.settings);
    if (patch.hat !== undefined) this.hat = this.#wornHat();
    if (patch.volumes) this.audio.setVolumes(patch.volumes);
    if (patch.bindings) this.fingers.setBindings(patch.bindings);
    if ("room" in patch) this.fingers.room = patch.room;
    if (patch.layout) chooseLayout(patch.layout);
    if (patch.bindings || patch.layout || patch.instrument) this.refreshLabels();
  }

  /** Les sons de l'instrument, et celui qui est choisi : le premier si le choix n'existe plus. */
  get voices(): readonly SaxVoice[] {
    return VOICES[this.instrument];
  }
  get voice(): SaxVoice {
    const id = this.instrument === "sax" ? this.settings.voice : this.settings.trumpetVoice;
    return this.voices.find((v) => v.id === id) ?? this.voices[0]!;
  }
  chooseVoice(id: string): void {
    this.update(this.instrument === "sax" ? { voice: id } : { trumpetVoice: id });
  }
  #setVoice(): void {
    this.audio.setVoice(this.voice.id).catch((e: unknown) => console.warn("Ce son n'a pas pu être chargé", e));
  }

  /** Le chapeau choisi, ou celui de départ s'il n'est pas encore gagné. */
  #wornHat(): App["hat"] {
    const rank = hatRank(this.settings.hat);
    return ownsHat(this.settings.hat, rank) ? { id: this.settings.hat, shiny: shines(rank) } : { id: FIRST_HAT, shiny: false };
  }

  refreshLabels(): void {
    this.labels = this.#real ? realLabels(this.instrument) : keyLabels(this.settings.bindings, this.instrument);
  }

  /** Écoute les mains jusqu'au changement d'écran, ou jusqu'à l'appel de la fonction renvoyée. */
  onHands(listener: HandsListener): () => void {
    this.#hands.add(listener);
    return () => this.#hands.delete(listener);
  }

  /** Écoute les touches brutes, avant l'instrument. La dernière inscrite passe en premier. */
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
    if (this.#real || !this.fingers.isBound(e.code)) return;
    // Les doigts sont revenus sur l'instrument. Au clavier, une liste s'ouvre avec Alt + flèche.
    if (down && e.target instanceof HTMLSelectElement) e.target.blur();
    e.preventDefault();
    if (down ? this.fingers.press(e.code, e.timeStamp) : this.fingers.release(e.code, e.timeStamp)) this.#emit(e.timeStamp);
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

/** Temps laissé aux doigts pour finir de bouger, en secondes. Au micro, on n'entend que des notes finies. */
const LIFT = 0.045;

export interface FreePlayOptions {
  /** Reçoit chaque geste à son heure exacte. `breath` : 0 pour le silence, un nouveau numéro à chaque souffle. */
  readonly gesture?: (performanceMs: number, breath: number, pitch: number) => void;
  /** Reçoit ce qu'on entend, à chaque image et à chaque geste, avec son heure exacte. */
  readonly sound?: (performanceMs: number, heard: { readonly breath: number; readonly pitch: number }) => void;
  /** La note demandée : les lèvres automatiques de la trompette la visent, et un clavier de sax plein peut la faire. */
  readonly aim?: () => number;
  /** Faux : l'instrument se tait, quoi que fassent les mains. */
  readonly on?: () => boolean;
}

/** Jeu libre : on entend ce qu'on joue, sans morceau. À appeler à chaque image ; rend la note qui sonne, ou rien. */
export function freePlay(app: App, { gesture, sound, aim = () => 67, on = () => true }: FreePlayOptions = {}): () => number | undefined {
  const trumpet = app.instrument === "trompette";
  let last = app.hands;
  let breath = 0;
  let count = 1_000_000;
  /** La note que demandent les doigts, et celle qu'on entend. */
  let wanted = 0;
  let pitch = 0;
  let movedAt = -Infinity;
  /** Le dernier souffle annoncé à `gesture`. */
  let told = 0;
  const update = (at: number): number | undefined => {
    const { hands } = app;
    const { state, keys } = hands;
    const now = app.audio.clock();
    const blown = breath;
    if (!on()) breath = 0;
    else if (!app.autoBreath || state.breath) breath = state.breath;
    else if (keys.size === 0) breath = 0;
    else if (breath === 0) breath = ++count;
    const same = breath !== 0 && breath === blown;
    // Les lèvres automatiques ne bougent qu'avec un geste : une note tenue ne change pas toute seule.
    const next = !state.pitches ? (surely(state, aim()) ? aim() : state.pitch) : same && state.pitches === last.state.pitches ? wanted : nearestTo(state.pitches, aim());
    // Les doigts se lèvent l'un après l'autre : on ne fait pas entendre les notes de passage. Une clé de sax qui se pose
    // s'entend tout de suite ; les pistons, eux, bougent ensemble dans un même souffle.
    if (trumpet ? same && next !== wanted : breath && keys.size < last.keys.size) movedAt = now;
    else if (trumpet ? !same : keys.size > last.keys.size || !breath) movedAt = -Infinity;
    last = hands;
    wanted = next;
    if (breath && (app.real || now - movedAt >= LIFT)) pitch = wanted;
    const heard = { breath, pitch: breath ? pitch : wanted };
    app.audio.play(heard);
    sound?.(at, heard);
    return breath ? pitch : undefined;
  };
  const tell = (at: number): void => { told = breath; gesture?.(at, breath, wanted); };
  app.onHands((at) => {
    update(at);
    tell(at);
  });
  return () => {
    const now = performance.now();
    const heard = update(now);
    // L'instrument vient de se rallumer, et les doigts y étaient déjà.
    if (breath !== told) tell(now);
    return heard;
  };
}
