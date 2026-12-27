/** Une prise : ce que le joueur a fait de ses mains, ce qu'on a entendu et ce que le juge en a dit, à l'heure du morceau. De quoi tout rejouer. */
import type { JudgeEvent, PlayerState } from "./judge";
import type { Fingering } from "./keys";
import type { Sounding } from "./soloist";

/** Ce que l'instrument fait entendre à partir de cet instant. */
export interface TakeSound extends Sounding {
  readonly at: number;
}
export interface TakeHands {
  readonly at: number;
  readonly state: PlayerState;
  readonly keys: Fingering;
}
export interface Take {
  readonly sounds: readonly TakeSound[];
  readonly hands: readonly TakeHands[];
  readonly verdicts: readonly JudgeEvent[];
}

const unchanged = (a: Sounding, b: Sounding): boolean =>
  a.breath === b.breath && (b.breath === 0 || (a.pitch === b.pitch && (a.wrong ?? false) === (b.wrong ?? false)));

/** Enregistre une prise. Les pauses n'y laissent pas de trace. */
export class Tape {
  readonly #sounds: TakeSound[] = [];
  readonly #hands: TakeHands[] = [];
  readonly #verdicts: JudgeEvent[] = [];
  /** Endroit de la dernière pause : ce qu'on rejoue avant ne compte pas. */
  #from = -Infinity;

  get take(): Take {
    return { sounds: this.#sounds, hands: this.#hands, verdicts: this.#verdicts };
  }
  sound(at: number, sounding: Sounding): void {
    const last = this.#sounds.at(-1);
    if (last ? !unchanged(last, sounding) : sounding.breath !== 0) this.#add(this.#sounds, { ...sounding, at });
  }
  hands(at: number, { state, keys }: Omit<TakeHands, "at">): void {
    this.#add(this.#hands, { at, state, keys });
  }
  verdict(e: JudgeEvent): void {
    this.#verdicts.push(e);
  }
  pause(at: number, pitch: number): void {
    this.sound(at, { breath: 0, pitch });
    this.#from = Math.max(at, this.#sounds.at(-1)?.at ?? at);
  }

  #add<T extends { readonly at: number }>(list: T[], next: T): void {
    const last = list.at(-1);
    // Après une pause, seul compte le geste qu'on tient encore en arrivant à l'endroit de l'arrêt.
    if (next.at < this.#from && last?.at === this.#from) list.pop();
    list.push({ ...next, at: Math.max(next.at, this.#from, last?.at ?? -Infinity) });
  }
}

/** Un morceau de prise : il reprend la note déjà en cours à `from`, et coupe celle qui sonne encore à `to`. */
export function soundsBetween(sounds: readonly TakeSound[], from: number, to: number): TakeSound[] {
  const before = sounds.findLast((s) => s.at <= from);
  const part = sounds.filter((s) => s.at > from && s.at < to);
  if (before?.breath) part.unshift({ ...before, at: from });
  const last = part.at(-1);
  if (last?.breath) part.push({ at: to, breath: 0, pitch: last.pitch });
  return part;
}

/** Deux images d'écran, largement : une nouvelle partie voit avec ce retard la note qui sonnait déjà. */
const SEAM = 0.05;
/** Des morceaux de prise qui se suivent, mis bout à bout. Une note tenue de l'un à l'autre n'est pas reprise. */
export function joinSounds(parts: readonly (readonly TakeSound[])[]): TakeSound[] {
  const out: TakeSound[] = [];
  for (const [first, ...rest] of parts) {
    if (!first) continue;
    const cut = out.at(-1);
    const held = out.at(-2);
    const follows = cut?.breath === 0 && first.at - cut.at < SEAM;
    const same = follows && !!held && unchanged(held, first);
    if (same || (follows && first.at === cut.at)) out.pop();
    out.push(...(same ? [] : [first]), ...rest);
  }
  return out;
}

/**
 * Ce qu'il faut réécouter d'une improvisation : tout, ou la fin si elle dépasse `most` secondes.
 * `turn` : durée d'un tour de l'orchestre. On part alors du début d'un tour, pour que la grille s'entende.
 */
export function recentPart(sounds: readonly TakeSound[], most: number, turn?: number): { readonly from: number; readonly to: number } | undefined {
  const to = sounds.at(-1)?.at ?? 0;
  if (turn) {
    const first = Math.floor((sounds[0]?.at ?? 0) / turn);
    const last = Math.ceil((to - most) / turn);
    return sounds.length ? { from: Math.max(0, first, last) * turn, to } : undefined;
  }
  const start = sounds.find((s) => s.breath && s.at >= to - most);
  return start && { from: start.at, to };
}
