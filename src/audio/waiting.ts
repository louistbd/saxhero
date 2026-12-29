/**
 * L'orchestre qui attend. Il joue ce qui va d'une note du joueur à la suivante, puis tient ses dernières notes, sans battre la mesure,
 * jusqu'à ce que le joueur reparte. Les instants sont en secondes du morceau ; les heures, en secondes du contexte audio.
 */

/** Une note d'un musicien, de l'instant `start` à l'instant `end`. */
export interface Touch {
  readonly start: number;
  readonly end: number;
  /** Petit retard de la main, en secondes réelles. */
  readonly delay: number;
  /** Le musicien qui la joue. En attendant le joueur, il tient sa dernière note. Sans nom, elle s'arrête quand elle est finie. */
  readonly who?: string | undefined;
  /** Où va le son. */
  readonly into: AudioNode;
  /** La lance à cette heure. Elle sonne aussi longtemps qu'elle peut : c'est l'orchestre qui la lâche. */
  play(at: number, out: AudioNode): AudioScheduledSourceNode | undefined;
}
interface Ringing { readonly touch: Touch; readonly at: number; readonly door: GainNode; readonly source: AudioScheduledSourceNode }

/** On programme les sons avec cette avance, en secondes : une page occupée ne fait pas de trou. Ce qui n'a pas encore sonné peut s'annuler. */
const AHEAD = 1.2;
/** Une note lâchée s'éteint en ce temps ; plus doucement à la fin d'une phrase ; presque net si l'on quitte. */
const [FALL, LAST_FALL, CUT] = [0.06, 0.35, 0.01];
/** Un accord entamé ne se rejoue pas pour si peu. */
const WORTH = 0.1;
const TINY = 1e-4;

export class WaitingBand {
  readonly #ctx: BaseAudioContext;
  readonly #touches: readonly Touch[];
  #queue: { readonly touch: Touch; readonly at: number }[] = [];
  readonly #ringing = new Map<Touch, Ringing>();
  /** Ce qu'il est en train de jouer : parti de `from` à l'heure `at`, il s'arrêtera à `to`. */
  #stretch = { at: 0, from: 0, to: 0, pace: 1 };

  constructor(ctx: BaseAudioContext, touches: readonly Touch[]) {
    this.#ctx = ctx;
    this.#touches = touches;
  }

  /** Le joueur vient de jouer la note écrite à `from` : on joue avec lui jusqu'à `to`. `pace` : secondes réelles pour une seconde du morceau. */
  go(from: number, to: number, pace: number): void {
    const now = this.#ctx.currentTime;
    // Programmé, mais pas encore entendu : le joueur est déjà plus loin.
    for (const r of this.#ringing.values()) if (r.at > now) this.#forget(r, now);
    this.#stretch = { at: now, from, to, pace };
    for (const r of this.#ringing.values()) this.#plan(r);
    this.#queue = this.#touches
      // Ce qui devrait déjà sonner sous cette note, et qu'on n'entend pas, ou plus, se joue avec elle.
      .filter((t) => (t.start > from - TINY ? t.start < to - TINY : t.end > from + WORTH && !this.#ringing.has(t)))
      .map((touch) => ({ touch, at: Math.max(now, this.#when(touch.start)) + touch.delay }))
      .sort((a, b) => a.at - b.at);
    this.feed();
  }

  /** À appeler souvent : programme ce qui vient. */
  feed(): void {
    const now = this.#ctx.currentTime;
    while (this.#queue.length > 0 && this.#queue[0]!.at < now + AHEAD) {
      const { touch, at: planned } = this.#queue.shift()!;
      const at = Math.max(now, planned);
      const door = this.#ctx.createGain();
      door.connect(touch.into);
      const source = touch.play(at, door);
      if (!source) continue;
      const r: Ringing = { touch, at, door, source };
      this.#ringing.set(touch, r);
      source.addEventListener("ended", () => {
        door.disconnect();
        if (this.#ringing.get(touch) === r) this.#ringing.delete(touch);
      });
      this.#plan(r);
    }
  }

  /** `ringing` : on laisse la dernière note s'éteindre. */
  stop(ringing = false): void {
    const now = this.#ctx.currentTime;
    this.#queue = [];
    for (const r of this.#ringing.values()) {
      if (r.at > now) this.#forget(r, now);
      else this.#release(r, now, ringing ? LAST_FALL : CUT);
    }
    this.#ringing.clear();
  }

  #when(t: number): number {
    const { at, from, pace } = this.#stretch;
    return at + (t - from) * pace;
  }
  /** Une note qui finit en route s'arrête à son heure, sauf la dernière de chaque musicien. Les autres sonnent pendant qu'on attend. */
  #plan(r: Ringing): void {
    const { from, to } = this.#stretch;
    const { start, end, who } = r.touch;
    if (end > to - TINY) return;
    const last = who !== undefined && !this.#touches.some((t) => t.who === who && t.start > start + TINY && t.start < to - TINY);
    if (end < from + TINY || !last) this.#release(r, Math.max(this.#ctx.currentTime, r.at, this.#when(end)), FALL);
  }
  #release({ door, source }: Ringing, at: number, fall: number): void {
    door.gain.cancelScheduledValues(this.#ctx.currentTime);
    door.gain.setTargetAtTime(0, at, fall);
    source.stop(at + 8 * fall);
  }
  #forget(r: Ringing, now: number): void {
    r.source.stop(now);
    r.door.disconnect();
    this.#ringing.delete(r.touch);
  }
}
