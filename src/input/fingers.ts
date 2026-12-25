/** État des doigts et du souffle à partir des touches enfoncées. Sans navigateur, donc testable. */
import { soundingPitch } from "../core/fingerings";
import type { InstrumentId } from "../core/instruments";
import type { PlayerState } from "../core/judge";
import { isLip, type Fingering, type Key, type Lip } from "../core/keys";
import { trumpetNotes, trumpetPitch } from "../core/trumpet";
import { ACTIONS, BREATHS, type Action, type Bindings } from "./bindings";

/** Ce qu'on joue, et comment. */
export interface Playing {
  readonly instrument: InstrumentId;
  /** Trompette : le jeu choisit la note parmi celles des pistons. */
  readonly autoLips: boolean;
}

export class Fingers {
  /** Touches tenues, la dernière enfoncée à la fin. */
  readonly #held = new Set<string>();
  #bindings: Bindings;
  #playing: Playing;
  #actionOf = new Map<string, Action>();
  #breath = 0;
  #attacks = 0;
  /** Trompette : ce que faisaient les lèvres au dernier souffle. */
  #lip: Lip = "levreSol";
  keys: Fingering = new Set();
  pitch = 0;
  #pitches: readonly number[] | undefined;

  constructor(bindings: Bindings, playing: Playing = { instrument: "sax", autoLips: true }) {
    this.#bindings = bindings;
    this.#playing = playing;
    this.#listen();
  }

  setBindings(bindings: Bindings): void {
    this.#bindings = bindings;
    this.#listen();
  }
  get playing(): Playing {
    return this.#playing;
  }
  /** Prend un autre instrument, ou change de façon de jouer. Sans rien de nouveau, les touches tenues le restent. */
  play(playing: Playing): void {
    const { instrument, autoLips } = this.#playing;
    this.#playing = playing;
    if (playing.instrument !== instrument || (instrument === "trompette" && playing.autoLips !== autoLips)) this.#listen();
  }
  #listen(): void {
    this.#actionOf = new Map(ACTIONS[this.#playing.instrument].flatMap((a) => this.#bindings[a].map((code) => [code, a] as const)));
    this.releaseAll();
  }

  /** Numéro du souffle en cours, 0 si on ne souffle pas. */
  get breath(): number {
    return this.#breath;
  }

  get state(): PlayerState {
    return { breath: this.#breath, pitch: this.pitch, ...(this.#pitches && { pitches: this.#pitches }) };
  }

  isBound(code: string): boolean {
    return this.#actionOf.has(code);
  }

  /** La touche elle-même est enfoncée (celle du bis tient la première clé sans sa touche). */
  holds(action: Action): boolean {
    return this.#down().includes(action);
  }

  /** Renvoie vrai si quelque chose a changé pour l'instrument. */
  press(code: string): boolean {
    const action = this.#actionOf.get(code);
    if (!action || this.#held.has(code)) return false;
    this.#held.add(code);
    // Chaque appui sur une touche de souffle est une attaque, même si une autre est encore tenue.
    if (this.#blows(action)) this.#breath = ++this.#attacks;
    if (action !== "souffle") this.#update();
    return true;
  }

  release(code: string): boolean {
    if (!this.#held.delete(code)) return false;
    if (!this.#down().some((a) => this.#blows(a))) this.#breath = 0;
    if (this.#actionOf.get(code) !== "souffle") this.#update();
    return true;
  }

  releaseAll(): void {
    this.#held.clear();
    this.#breath = 0;
    this.#update();
  }

  #blows(action: Action): boolean {
    return BREATHS[this.#playing.instrument].includes(action);
  }
  #down(): Action[] {
    return [...this.#held].map((c) => this.#actionOf.get(c)!);
  }

  #update(): void {
    const down = this.#down().filter((a): a is Key => a !== "souffle");
    if (this.#playing.instrument === "sax") {
      // L'index gauche couvre les deux nacres.
      this.keys = new Set(down.flatMap((k) => (k === "bis" ? [k, "g1" as const] : [k])));
      this.pitch = soundingPitch(this.keys);
      this.#pitches = undefined;
      return;
    }
    const { autoLips } = this.#playing;
    const lip = down.findLast(isLip);
    if (lip) this.#lip = lip;
    this.keys = new Set([...down.filter((k) => !isLip(k)), ...(lip && !autoLips ? [lip] : [])]);
    this.pitch = trumpetPitch(this.keys, this.#lip);
    this.#pitches = autoLips ? trumpetNotes(this.keys) : undefined;
  }
}
