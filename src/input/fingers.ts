/** État des doigts et du souffle à partir des touches enfoncées. Sans navigateur, donc testable. */
import { soundingPitch } from "../core/fingerings";
import { crowd, USUAL_ROOM } from "../core/fullKeyboard";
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
  /** Aucune note n'est attendue : si le clavier est plein, il faut deviner celle que font les doigts. */
  readonly free?: boolean;
}

/** `large` : le clavier laisse passer toutes les touches. `étroit` : il s'arrête à six. */
export type KeyboardKind = "large" | "étroit";

/** Ces touches ont leur propre place : elles passent même quand le clavier est plein. */
const APART = /^(Shift|Control|Alt|Meta)/;
/** Sept touches vues ensemble aussi longtemps, en millisecondes : le clavier les laisse vraiment passer. */
const PROOF = 30;
/** Deux nouvelles du clavier plus proches que ça, en millisecondes, sont arrivées d'un seul coup. */
const TOGETHER = 2;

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
  /**
   * Combien de touches à la fois ce clavier peut dire, d'après son test. Sans test, on croit d'abord qu'il s'arrête
   * à six, comme beaucoup, et on apprend en jouant.
   */
  room: number | undefined;
  #learnt: KeyboardKind | undefined;
  /** Prévenu quand le jeu apprend du clavier quelque chose de nouveau. */
  onLearn: ((kind: KeyboardKind) => void) | undefined;
  #beyond: readonly number[] | undefined;
  /** Depuis quand on voit sept touches ou plus, et quand la sixième est partie. */
  #manySince = NaN;
  #sixthLeft = NaN;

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
    else this.#update();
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
    return {
      breath: this.#breath, pitch: this.pitch, ...(this.#pitches && { pitches: this.#pitches }),
      ...(this.#beyond && { beyond: this.#beyond, ...(this.narrow && { narrow: true }) }),
    };
  }

  /** On sait que ce clavier ne dit pas toutes les touches à la fois. */
  get narrow(): boolean {
    return this.room !== undefined || this.#learnt === "étroit";
  }
  /** On sait maintenant ce que vaut le clavier : par son test, en jouant, ou depuis la dernière fois. */
  learn(kind: KeyboardKind): void {
    if (kind === this.#learnt) return;
    this.#learnt = kind;
    this.#fill();
    this.onLearn?.(kind);
  }

  isBound(code: string): boolean {
    return this.#actionOf.has(code);
  }

  /** La touche elle-même est enfoncée (celle du bis tient la première clé sans sa touche). */
  holds(action: Action): boolean {
    return this.#down().includes(action);
  }

  /** `at` : l'heure du geste, en millisecondes. Renvoie vrai si quelque chose a changé pour l'instrument. */
  press(code: string, at = NaN): boolean {
    const action = this.#actionOf.get(code);
    if (!action || this.#held.has(code)) return false;
    const before = this.#crowding;
    this.#held.add(code);
    this.#observe(at, before);
    // Chaque appui sur une touche de souffle est une attaque, même si une autre est encore tenue.
    if (this.#blows(action)) this.#breath = ++this.#attacks;
    if (action !== "souffle") this.#update();
    else this.#fill();
    return true;
  }

  release(code: string, at = NaN): boolean {
    const before = this.#crowding;
    if (!this.#held.delete(code)) return false;
    this.#observe(at, before);
    if (!this.#down().some((a) => this.#blows(a))) this.#breath = 0;
    if (this.#actionOf.get(code) !== "souffle") this.#update();
    else this.#fill();
    return true;
  }

  releaseAll(): void {
    this.#held.clear();
    this.#manySince = this.#sixthLeft = NaN;
    this.#breath = 0;
    this.#update();
  }

  /** Les touches tenues qui prennent une place sur le clavier. */
  get #crowding(): number {
    return [...this.#held].filter((code) => !APART.test(code)).length;
  }
  /** Apprend du clavier à chaque geste. `before` : les touches tenues juste avant. */
  #observe(at: number, before: number): void {
    const now = this.#crowding;
    // Sept touches ensemble un vrai moment : il laisse tout passer.
    if (before > USUAL_ROOM && at - this.#manySince >= PROOF) this.learn("large");
    if (now > USUAL_ROOM && before <= USUAL_ROOM) this.#manySince = at;
    // Quand un doigt se lève d'un clavier plein, la touche qu'il cachait paraît au même instant.
    const swapped = before < now ? now === USUAL_ROOM && at - this.#sixthLeft <= TOGETHER : before === USUAL_ROOM + 1 && at - this.#manySince <= TOGETHER;
    if (swapped && !this.#learnt) this.learn("étroit");
    this.#sixthLeft = before === USUAL_ROOM && now < before ? at : NaN;
  }
  /** Le clavier ne peut plus rien dire de plus : d'autres touches sont peut-être tenues. */
  get #full(): boolean {
    const held = this.#crowding;
    return this.#playing.instrument === "sax" && held <= USUAL_ROOM && held >= (this.room ?? (this.#learnt === "large" ? Infinity : USUAL_ROOM));
  }
  #fill(): void {
    const found = this.#full ? crowd(this.keys) : undefined;
    this.#beyond = found?.beyond;
    if (found?.guess && this.#playing.free) ({ midi: this.pitch, keys: this.keys } = found.guess);
  }

  #blows(action: Action): boolean {
    return BREATHS[this.#playing.instrument].includes(action);
  }
  #down(): Action[] {
    return [...this.#held].map((c) => this.#actionOf.get(c)!);
  }

  #update(): void {
    const { instrument, free } = this.#playing;
    // Maj toute seule, quand rien n'est attendu : le joueur remonte d'un bouton à l'autre, il ne joue pas.
    const idle = free && this.#held.size > 0 && this.#crowding === 0;
    const down = idle ? [] : this.#down().filter((a): a is Key => a !== "souffle");
    if (instrument === "sax") {
      // L'index gauche couvre les deux nacres.
      this.keys = new Set(down.flatMap((k) => (k === "bis" ? [k, "g1" as const] : [k])));
      this.pitch = soundingPitch(this.keys);
      this.#pitches = undefined;
      return this.#fill();
    }
    this.#beyond = undefined;
    const { autoLips } = this.#playing;
    const lip = down.findLast(isLip);
    if (lip) this.#lip = lip;
    this.keys = new Set([...down.filter((k) => !isLip(k)), ...(lip && !autoLips ? [lip] : [])]);
    this.pitch = trumpetPitch(this.keys, this.#lip);
    this.#pitches = autoLips ? trumpetNotes(this.keys) : undefined;
  }
}
