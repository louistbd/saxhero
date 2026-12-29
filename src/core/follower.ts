/**
 * L'orchestre qui attend. Personne ne bat la mesure : chaque note jouée dit où en est le joueur, et à quelle allure il va.
 * L'orchestre avance de cette note à la suivante, à cette allure, puis il attend.
 */

/** Secondes réelles pour une seconde du morceau : jamais plus vite que le vrai, et jamais au point de s'endormir. */
const [FASTEST, SLOWEST] = [1, 3];
/** Bien plus lent que d'habitude, d'un coup : le joueur cherche sa note, ce n'est pas son allure. */
const HESITATION = 1.5;
/** S'il hésite souvent, l'orchestre ralentit quand même un peu. À chaque note trouvée à temps, il revient vers l'allure du début. */
const [PATIENCE, RETURN] = [1.08, 0.2];
/** Voir arriver une note, puis la jouer, prend ce temps. Ralentir pour si peu, ce serait ralentir à chaque note, sans fin. */
const REACTION = 0.15;
/** Au-delà, l'orchestre a vraiment attendu : on l'entend tenir son accord. */
const WAIT = 0.5;

export class Follower {
  /** Secondes réelles pour une seconde du morceau. */
  pace: number;
  readonly #home: number;
  /** La dernière note jouée, et quand. */
  #last: { readonly now: number; readonly start: number } | undefined;
  /** L'instant du morceau où l'orchestre attend. */
  #next: number;
  /** Combien de fois il a attendu le joueur. */
  waits = 0;
  /** Le chemin fait par le joueur, en secondes du morceau, et le temps qu'il y a mis. Sans les pauses. */
  #written = 0;
  #spent = 0;

  /** `speed` : l'allure de départ. 1 = celle du morceau. `first` : où est écrite la première note. */
  constructor(speed: number, first: number) {
    this.pace = this.#home = this.#within(1 / speed);
    this.#next = first;
  }

  /** Heure à laquelle l'orchestre arrive à la note attendue. Avant, le joueur n'est pas en retard. */
  get due(): number {
    return this.#last ? this.#last.now + (this.#next - this.#last.start) * this.pace : -Infinity;
  }

  /** À quelle vitesse le joueur a joué jusqu'ici, hésitations comprises. 1 = celle du morceau. */
  get speed(): number | undefined {
    return this.#spent > 0 ? this.#written / this.#spent : undefined;
  }

  /** Le joueur vient de jouer, à l'heure `now`, la note écrite à l'instant `start` du morceau. La suivante est écrite à `next`. */
  play(now: number, start: number, next: number): void {
    if (this.#last && start > this.#last.start) {
      const [long, took] = [start - this.#last.start, now - this.#last.now];
      if (now - this.due > WAIT) this.waits++;
      this.#written += long;
      this.#spent += took;
      this.pace = this.#within(this.#after(now, long, took));
    }
    this.#last = { now, start };
    this.#next = next;
  }

  /** On s'arrête un moment. Il repartira avec la note attendue, à la même allure. */
  rest(): void {
    this.#last = undefined;
  }

  /** Où en est l'orchestre à cette heure, en secondes du morceau. */
  at(now: number): number {
    return this.#last ? Math.min(this.#next, this.#last.start + Math.max(0, now - this.#last.now) / this.pace) : this.#next;
  }

  /** L'allure après cette note, venue `took` secondes après la précédente, écrite `long` secondes plus tôt. */
  #after(now: number, long: number, took: number): number {
    const late = now - this.due;
    if (late >= 0 && late <= REACTION) return this.pace - Math.max(0, this.pace - this.#home) * RETURN;
    const pace = (took - Math.max(0, Math.min(late, REACTION))) / long;
    return pace > this.pace * HESITATION ? this.pace * PATIENCE : (this.pace + pace) / 2;
  }

  #within(pace: number): number {
    return Math.min(SLOWEST, Math.max(FASTEST, pace));
  }
}
