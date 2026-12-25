/**
 * Ralentit un son sans le rendre plus grave : on le lit par petits grains qui se chevauchent.
 * Chaque grain se cale sur la suite du précédent, à quelques millisecondes près, pour que les ondes se prolongent.
 */
export interface Reading {
  /** Où l'on commence, en secondes du fichier. */
  readonly from: number;
  /** Secondes de fichier par seconde entendue. */
  readonly pace: number;
  /** Vitesse de lecture dans un grain : c'est elle qui fait la hauteur. */
  readonly pitch: number;
}

/** Un demi-grain, en secondes ; et jusqu'où un grain peut se déplacer pour se caler. Une onde grave, à 42 Hz, y tient tout entière. */
const HOP = 0.02;
const SLIDE = 0.012;

export class Stretcher {
  readonly #sides: readonly Float32Array[];
  readonly #start: number;
  readonly #pace: number;
  readonly #pitch: number;
  readonly #hop: number;
  readonly #slide: number;
  /** On cherche d'abord sur un son dégrossi, un point sur tant. */
  readonly #coarse: number;
  readonly #window: Float32Array;
  /** Où commence chaque grain déjà posé, en échantillons du fichier. */
  readonly #places = new Map<number, number>();

  constructor(sides: readonly Float32Array[], rate: number, { from, pace, pitch }: Reading) {
    this.#sides = sides;
    this.#start = from * rate;
    this.#pace = pace;
    this.#pitch = pitch;
    this.#coarse = Math.max(1, Math.round(rate / 11025));
    this.#hop = Math.round((HOP * rate) / this.#coarse) * this.#coarse;
    this.#slide = Math.round((SLIDE * rate) / this.#coarse) * this.#coarse;
    this.#window = Float32Array.from({ length: 2 * this.#hop }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / this.#hop));
  }

  /** `count` échantillons ralentis, à partir du `from`-ième. Lus à la suite, ils se raccordent. */
  read(from: number, count: number): Float32Array<ArrayBuffer>[] {
    const hop = this.#hop, pitch = this.#pitch, window = this.#window;
    const out = this.#sides.map(() => new Float32Array(count));
    for (let grain = Math.floor(from / hop) - 1; grain * hop < from + count; grain++) {
      const place = this.#placeOf(grain);
      const [first, last] = [Math.max(0, from - grain * hop), Math.min(2 * hop, from + count - grain * hop)];
      this.#sides.forEach((side, k) => {
        const into = out[k]!, shift = grain * hop - from;
        for (let j = first; j < last; j++) {
          const at = place + j * pitch, i = Math.floor(at), part = at - i;
          const here = side[i] ?? 0;
          into[shift + j]! += window[j]! * (part === 0 ? here : here + part * ((side[i + 1] ?? 0) - here));
        }
      });
    }
    return out;
  }

  #placeOf(grain: number): number {
    const known = this.#places.get(grain);
    if (known !== undefined) return known;
    // C'est le milieu du grain, là où il est le plus fort, qui tombe à l'heure.
    const wanted = Math.round(this.#start + (grain + 1) * this.#hop * this.#pace - this.#hop * this.#pitch);
    const before = this.#places.get(grain - 1);
    const place = before === undefined ? wanted : this.#settle(wanted, Math.round(before + this.#hop * this.#pitch));
    this.#places.set(grain, place);
    return place;
  }

  /** L'endroit le plus ressemblant à la suite du grain d'avant (`next`), près de celui qu'on veut. */
  #settle(wanted: number, next: number): number {
    const step = this.#coarse;
    const rough = this.#closest(wanted, next, this.#slide, step);
    return step === 1 ? rough : this.#closest(rough, next, step, 1);
  }

  #closest(center: number, next: number, reach: number, step: number): number {
    const size = this.#hop / step, tries = (2 * reach) / step + 1;
    const model = this.#mono(next, size, step), around = this.#mono(center - reach, size + tries, step);
    let energy = 1e-9;
    for (let i = 0; i < size; i++) energy += around[i]! ** 2;
    let best = 0, top = -Infinity;
    for (let k = 0; k < tries; k++) {
      let same = 0;
      for (let i = 0; i < size; i++) same += model[i]! * around[k + i]!;
      // À ressemblance égale, on bouge le moins possible.
      const score = same / Math.sqrt(energy) - 1e-6 * Math.abs(k * step - reach);
      if (score > top) { top = score; best = k; }
      energy = Math.max(1e-9, energy + around[k + size]! ** 2 - around[k]! ** 2);
    }
    return center - reach + best * step;
  }

  /** Le son des deux côtés réunis, un point tous les `step` échantillons. */
  #mono(from: number, count: number, step: number): Float32Array {
    const out = new Float32Array(count);
    for (const side of this.#sides) for (let i = 0; i < count; i++) for (let j = 0; j < step; j++) out[i]! += side[from + i * step + j] ?? 0;
    return out;
  }
}
