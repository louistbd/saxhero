/**
 * Jugement : compare ce que joue le musicien aux notes attendues.
 *
 * Le début d'une note est l'instant où le souffle ET le bon doigté sont là. On le voit de deux façons :
 * un nouveau souffle sur le bon doigté, ou l'arrivée du bon doigté pendant qu'on souffle (note liée).
 * Les doigts n'arrivent jamais tous ensemble : un bon doigté seulement traversé ne compte pas.
 */
import type { TimedNote } from "./notation";
import { nearestTo } from "./trumpet";

export type Grade = "parfait" | "bien" | "juste";

/** Fenêtres en secondes, de part et d'autre du début attendu. À régler en jouant. */
export interface Windows {
  readonly parfait: number;
  readonly bien: number;
  readonly juste: number;
}
/** Les fenêtres d'une note seule. `share` : la part de l'écart avec la note voisine qu'elles ne dépassent jamais. */
export interface Limits extends Windows {
  readonly share: number;
}
export const WINDOWS: Limits = { parfait: 0.055, bien: 0.11, juste: 0.17, share: 0.5 };
const SMALLEST = 0.08;

/** Part de la note à tenir pour avoir tous les points : on peut respirer avant la suivante. */
const HOLD_SHARE = 0.85;
const HOLD_GRACE = 0.06;
/** Les doigts doivent rester ce temps sur la note. L'heure jugée reste celle de leur arrivée. */
const SETTLE = 0.03;

/** Fenêtres d'une note, resserrées si ses voisines sont proches. */
export function windowsFor(notes: readonly TimedNote[], i: number, limits = WINDOWS): Windows {
  const at = notes[i]!.start;
  const gap = Math.min(at - (notes[i - 1]?.start ?? -Infinity), (notes[i + 1]?.start ?? Infinity) - at);
  const juste = Math.min(limits.juste, Math.max(SMALLEST, gap * limits.share));
  return { parfait: Math.min(limits.parfait, juste * 0.5), bien: Math.min(limits.bien, juste * 0.75), juste };
}

/** Ce que fait le joueur à un instant. */
export interface PlayerState {
  /** Numéro du souffle en cours, nouveau à chaque attaque ; 0 = pas de souffle. */
  readonly breath: number;
  /** Note écrite que donnent les doigts. */
  readonly pitch: number;
  /** Trompette, lèvres automatiques : toutes les notes de ces pistons. Le jeu choisit parmi elles, et `pitch` ne dit rien. */
  readonly pitches?: readonly number[];
  /** Sax, clavier plein : les notes que font peut-être les doigts, avec les touches qu'il ne peut plus dire (core/fullKeyboard.ts). */
  readonly beyond?: readonly number[];
  /** On le sait déjà : ce clavier s'arrête là. */
  readonly narrow?: boolean;
}
/** Ce que font les doigts, une fois les lèvres placées : un clavier plein laisse le bénéfice du doute. */
const gives = ({ pitch, beyond }: PlayerState, midi: number): boolean => pitch === midi || !!beyond?.includes(midi);
/** Ces doigts peuvent-ils donner cette note ? */
export const plays = (state: PlayerState, midi: number): boolean => state.pitches?.includes(midi) ?? gives(state, midi);

/** Et la font-ils sans aucun doute ? Un clavier plein en laisse un, tant qu'on ne sait pas s'il s'arrête là. */
export const surely = (state: PlayerState, midi: number): boolean => plays(state, midi) && (state.pitch === midi || !state.beyond || !!state.narrow);

/** fausse : mauvais doigté. liée : note répétée sans nouveau souffle. silence : rien joué. */
export type MissReason = "fausse" | "liée" | "silence";

export type JudgeEvent =
  | { readonly type: "hit"; readonly note: number; readonly grade: Grade; readonly delta: number; readonly time: number }
  | { readonly type: "miss"; readonly note: number; readonly reason: MissReason; readonly time: number }
  /** Fin d'une note réussie : part tenue, de 0 à 1. */
  | { readonly type: "held"; readonly note: number; readonly ratio: number; readonly time: number }
  | { readonly type: "couac"; readonly time: number; readonly pitch: number };

export interface JudgeOptions {
  readonly autoBreath: boolean;
  readonly windows?: Limits;
}

export class Judge {
  readonly #notes: readonly TimedNote[];
  readonly #windows: readonly Windows[];
  readonly #auto: boolean;
  /** Première note pas encore jugée. */
  #next = 0;
  /** Dernière note où le souffle automatique a attaqué. */
  #autoTried = -1;
  #time = -Infinity;
  #state: PlayerState = { breath: 0, pitch: 0 };
  /** Instant où les doigts ont donné la note du moment. */
  #pitchSince = -Infinity;
  /** Bonne note à peine atteinte : elle comptera si les doigts y restent. */
  #reached: { readonly index: number; readonly at: number } | undefined;
  /** Une mauvaise note a sonné dans la fenêtre de la note attendue. */
  #heardWrong = false;
  #active: { index: number; note: TimedNote; from: number; breath: number; held: number } | undefined;
  /** Souffle qui a servi à la dernière note réussie. */
  #lastHit = { index: -1, breath: 0 };

  constructor(notes: readonly TimedNote[], options: JudgeOptions) {
    this.#notes = notes;
    this.#windows = notes.map((_, i) => windowsFor(notes, i, options.windows));
    this.#auto = options.autoBreath;
  }

  get done(): boolean {
    return this.#next >= this.#notes.length && !this.#active && !this.#reached;
  }

  /** Note du dernier geste : avec les lèvres automatiques, celle qu'elles sont allées chercher. */
  get pitch(): number {
    return this.#state.pitch;
  }

  /** Avance le temps sans nouveau geste : fins de tenue, notes manquées, souffle automatique. */
  advance(t: number): JudgeEvent[] {
    const out: JudgeEvent[] = [];
    if (t <= this.#time) return out;
    // On traite dans l'ordre les échéances tombées depuis la dernière fois.
    for (;;) {
      const settleAt = this.#reached ? this.#pitchSince + SETTLE : Infinity;
      // Tant qu'une note est à peine atteinte, celle qu'on attend n'est pas encore manquée.
      const note = this.#reached ? undefined : this.#notes[this.#next];
      const autoAt = this.#auto && note && this.#autoTried < this.#next ? note.start : Infinity;
      const expiry = note ? note.start + this.#windows[this.#next]!.juste : Infinity;
      const holdEnd = this.#active?.note.end ?? Infinity;
      const at = Math.min(settleAt, autoAt, expiry, holdEnd);
      if (at > t || at === Infinity) break;
      this.#hold(at);
      if (at === holdEnd) this.#release(out, at);
      else if (at === settleAt) this.#settle(out);
      else if (at === autoAt) {
        this.#autoTried = this.#next;
        if (gives(this.#state, note!.midi)) this.#reach(out, this.#next, at);
      } else {
        this.#listen();
        this.#miss(out, at);
      }
    }
    this.#hold(t);
    return out;
  }

  /** Nouveau geste : souffle ou doigts. Appeler `advance(t)` se fait tout seul. */
  input(t: number, state: PlayerState): JudgeEvent[] {
    const out = this.advance(t);
    const now = Math.max(t, this.#time);
    const before = this.#state;
    // Un clavier plein se remplit aussi avec le souffle : là, aucun doigt n'a bougé.
    const filled = state.beyond !== before.beyond && state.breath === before.breath;
    const moved = state.pitches !== before.pitches || (!state.pitches && (state.pitch !== before.pitch || filled));
    // Couper le souffle garde la note, même très courte ; bouger les doigts l'annule.
    if (!moved) this.#settle(out);
    else {
      this.#reached = undefined;
      this.#pitchSince = now;
    }
    this.#listen();
    this.#state = state.pitches ? { ...state, pitch: before.pitch } : state;
    const blowing = this.#auto || state.breath !== 0;
    const attack = !this.#auto && state.breath !== 0 && state.breath !== before.breath;
    if (!blowing || (!attack && !moved)) return out;

    const target = this.#candidate(now, state);
    if (state.pitches) this.#state = { ...state, pitch: this.#lips(now, state.pitches, state.breath, target) };
    const { pitch } = this.#state;
    if (target !== undefined) {
      this.#reach(out, target, now);
    } else if (attack && !this.#excused(now)) {
      out.push({ type: "couac", time: now, pitch });
    }
    return out;
  }

  /** Lèvres automatiques : parmi les notes de ces pistons, celle que ce geste joue, sinon la plus proche de ce qu'on attend. */
  #lips(t: number, pitches: readonly number[], breath: number, target: number | undefined): number {
    const last = this.#notes[this.#lastHit.index];
    // Dans le même souffle, avec les mêmes pistons, les lèvres n'ont pas bougé.
    if (target === undefined && last && this.#lastHit.breath === breath && pitches.includes(last.midi)) return last.midi;
    const expected = this.#notes[target ?? Math.max(0, this.#notes.findLastIndex((n, i) => t >= n.start - this.#windows[i]!.juste))];
    return expected ? nearestTo(pitches, expected.midi) : pitches[0]!;
  }

  /** Première note attendue, dans sa fenêtre, que ce geste joue. */
  #candidate(t: number, state: PlayerState): number | undefined {
    for (let i = this.#next; i < this.#notes.length; i++) {
      const note = this.#notes[i]!;
      // Souffle automatique : la note ne peut pas partir avant son heure.
      if (t < note.start - (this.#auto ? 0 : this.#windows[i]!.juste)) return undefined;
      if (!plays(state, note.midi) || this.#needsNewBreath(i, state)) continue;
      return i;
    }
    return undefined;
  }

  /** Les mêmes doigts ont déjà joué la note d'avant, dans ce souffle : rien ne dit qu'on en joue une autre. */
  #needsNewBreath(i: number, state: PlayerState): boolean {
    const before = this.#notes[i - 1];
    return !this.#auto && !!before && this.#lastHit.index === i - 1 && this.#lastHit.breath === state.breath && plays(state, before.midi);
  }

  /** Une attaque sans note réussie n'est pas toujours un couac. */
  #excused(t: number): boolean {
    // Souffle prêt pour une note attendue, doigts pas encore là : ce sera jugé comme une fausse note.
    const next = this.#notes[this.#next];
    if (next && t >= next.start - this.#windows[this.#next]!.juste) return true;
    // Reprise de souffle, ou entrée en retard, sur la note du moment.
    return this.#notes.slice(Math.max(0, this.#next - 2), this.#next).some((n) => gives(this.#state, n.midi) && t <= n.end);
  }

  #sounding(): boolean {
    return this.#auto || this.#state.breath !== 0;
  }

  /** Retient qu'une mauvaise note a sonné pendant la fenêtre en cours. */
  #listen(): void {
    const note = this.#notes[this.#next];
    if (note && this.#sounding() && !plays(this.#state, note.midi) && this.#time >= note.start - this.#windows[this.#next]!.juste)
      this.#heardWrong = true;
  }

  #hold(t: number): void {
    const a = this.#active;
    if (a && this.#sounding() && gives(this.#state, a.note.midi)) {
      const from = Math.max(this.#time, a.from);
      a.held += Math.max(0, Math.min(t, a.note.end) - from);
    }
    this.#time = Math.max(this.#time, t);
  }

  /** Le bon doigté est là : compté tout de suite s'il était déjà posé, sinon une fois les doigts arrêtés. */
  #reach(out: JudgeEvent[], index: number, at: number): void {
    this.#reached = { index, at };
    if (at - this.#pitchSince >= SETTLE) this.#settle(out);
  }

  #settle(out: JudgeEvent[]): void {
    const r = this.#reached;
    if (!r) return;
    this.#reached = undefined;
    while (this.#next < r.index) this.#miss(out, r.at);
    this.#hit(out, r.index, r.at);
    const a = this.#active!;
    a.held = Math.max(0, Math.min(this.#time, a.note.end) - a.from);
  }

  #hit(out: JudgeEvent[], index: number, t: number): void {
    this.#release(out, t);
    const note = this.#notes[index]!;
    const delta = t - note.start;
    const w = this.#windows[index]!;
    const off = Math.abs(delta) - 1e-9;
    out.push({
      type: "hit", note: index, delta, time: t,
      grade: off <= w.parfait ? "parfait" : off <= w.bien ? "bien" : "juste",
    });
    this.#active = { index, note, from: Math.max(t, note.start), breath: this.#state.breath, held: 0 };
    this.#lastHit = { index, breath: this.#state.breath };
    this.#next = index + 1;
    this.#heardWrong = false;
  }

  #release(out: JudgeEvent[], t: number): void {
    const a = this.#active;
    if (!a) return;
    this.#active = undefined;
    const required = Math.max(0.02, (a.note.end - a.from) * HOLD_SHARE - HOLD_GRACE);
    out.push({ type: "held", note: a.index, ratio: Math.min(1, a.held / required), time: t });
  }

  #miss(out: JudgeEvent[], t: number): void {
    const i = this.#next;
    const slurred = this.#sounding() && plays(this.#state, this.#notes[i]!.midi) && this.#needsNewBreath(i, this.#state);
    out.push({ type: "miss", note: i, reason: slurred ? "liée" : this.#heardWrong ? "fausse" : "silence", time: t });
    this.#next = i + 1;
    this.#heardWrong = false;
  }
}
