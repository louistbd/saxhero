/** État des doigts et du souffle à partir des touches enfoncées. Sans navigateur, donc testable. */
import { soundingPitch } from "../core/fingerings";
import type { PlayerState } from "../core/judge";
import type { Fingering, SaxKey } from "../core/keys";
import { ACTIONS, type Action, type Bindings } from "./bindings";

export class Fingers {
  readonly #held = new Set<string>();
  #actionOf = new Map<string, Action>();
  #breath = 0;
  #attacks = 0;
  keys: Fingering = new Set();
  pitch = soundingPitch(new Set());

  constructor(bindings: Bindings) {
    this.setBindings(bindings);
  }

  setBindings(bindings: Bindings): void {
    this.#actionOf = new Map(ACTIONS.flatMap((a) => bindings[a].map((code) => [code, a] as const)));
    this.releaseAll();
  }

  /** Numéro du souffle en cours, 0 si on ne souffle pas. */
  get breath(): number {
    return this.#breath;
  }

  get state(): PlayerState {
    return { breath: this.#breath, pitch: this.pitch };
  }

  isBound(code: string): boolean {
    return this.#actionOf.has(code);
  }

  /** La touche elle-même est enfoncée (celle du bis tient la première clé sans sa touche). */
  holds(action: Action): boolean {
    return [...this.#held].some((c) => this.#actionOf.get(c) === action);
  }

  /** Renvoie vrai si quelque chose a changé pour le sax. */
  press(code: string): boolean {
    const action = this.#actionOf.get(code);
    if (!action || this.#held.has(code)) return false;
    this.#held.add(code);
    // Chaque appui sur une touche de souffle est une attaque, même si une autre est encore tenue.
    if (action === "souffle") this.#breath = ++this.#attacks;
    else this.#update();
    return true;
  }

  release(code: string): boolean {
    if (!this.#held.delete(code)) return false;
    if (this.#actionOf.get(code) === "souffle") {
      if (![...this.#held].some((c) => this.#actionOf.get(c) === "souffle")) this.#breath = 0;
    } else this.#update();
    return true;
  }

  releaseAll(): void {
    this.#held.clear();
    this.#breath = 0;
    this.#update();
  }

  #update(): void {
    const keys = new Set<SaxKey>();
    for (const code of this.#held) {
      const action = this.#actionOf.get(code);
      if (!action || action === "souffle") continue;
      keys.add(action);
      if (action === "bis") keys.add("g1"); // l'index gauche couvre les deux nacres
    }
    this.keys = keys;
    this.pitch = soundingPitch(keys);
  }
}
