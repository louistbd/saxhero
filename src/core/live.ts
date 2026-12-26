/**
 * L'oreille en direct : le vrai instrument du joueur, au micro. Quelle note, depuis quand, et la langue qui la répète.
 * Elle reçoit le son par petits bouts. Elle répond quelques centièmes de seconde plus tard, avec l'heure exacte du début de la note.
 *
 * La hauteur vient de la période : on compare le son à lui-même, décalé (McLeod et Wyvill, « A smarter way to find pitch », 2005).
 */
export interface Heard {
  /** Secondes depuis le premier échantillon reçu. */
  readonly at: number;
  /** Numéro du souffle, nouveau à chaque attaque ; 0 : silence. */
  readonly breath: number;
  /** Note réelle, en numéro MIDI. */
  readonly pitch: number;
}
/** Les notes réelles que l'instrument peut jouer. */
export interface Range {
  readonly lowest: number;
  readonly highest: number;
}

/** Le son est ramené vers cette finesse : assez pour l'aigu, et deux fois moins de calculs. */
const RATE = 22_000;
/** Échantillons entre deux images du son : un peu plus de cinq millisecondes. */
const HOP = 128;
/** Durée écoutée pour nommer une note, au moins. */
const WINDOW = 0.025;
/** Un décalage qui ressemble presque autant que le meilleur suffit : le premier donne la note, les suivants ses octaves graves. */
const NEARLY = 0.9;
/** À partir d'ici le son a une hauteur claire ; en dessous de `LOST`, il n'en a plus. */
const CLEAR = 0.8;
const LOST = 0.6;
/** Images d'accord entre elles avant de croire une note, et avant de croire un saut d'une octave ou plus dans le même souffle : c'est souvent une harmonique. */
const SURE = 3;
const SURE_OCTAVE = 7;
/** Silence plus long que ça : le souffle s'est arrêté. En images. */
const QUIET = 7;
/**
 * La langue : les aigus tombent d'au moins tant de décibels, puis remontent d'autant. Mesuré sur 389 coups de langue de vrais musiciens
 * et 720 notes tenues : on en rate 11, on en invente 12. Quand la note attendue est la même que celle d'avant, un petit creux suffit.
 */
const TONGUE = 5;
const TONGUE_AGAIN = 3;
/** En images : le creux est derrière nous depuis moins que ça, et on était plus fort peu avant. */
const RISE = 8;
const FALL = 24;
/** Le début d'une note : quand elle atteint son plus fort moins tant de décibels. */
const START = 12;
/** Décibels sous le plus fort du joueur : en dessous, c'est l'orchestre ou la salle. */
const UNDER = 22;
/** Décibels au-dessus du bruit de la pièce. */
const ABOVE = 10;
const FAINTEST = -64;
/** Un demi-ton ne change de nom qu'une fois passé ce seuil : le vibrato ne fait pas trembler la note. */
const STAY = 0.62;
/** Personne ne joue parfaitement juste : la note attendue garde son nom jusqu'ici. Plus large, un demi-ton faux passerait pour bon. */
const NEAR = 0.6;
/** Un grave commence souvent par son octave. Si le son se répète à peine mieux à la période de la note attendue, c'est elle. */
const LOWER = 0.02;

const decibels = (power: number): number => 10 * Math.log10(power + 1e-12);

/** Ce qu'on sait du son à un instant. */
interface Frame {
  readonly at: number;
  readonly level: number;
  /** Force des aigus : ils tombent les premiers quand la langue touche l'anche. */
  readonly edge: number;
}

export class LiveEar {
  /** Écart de l'instrument au diapason, en centièmes de demi-ton. */
  cents: number;
  /** Notes réelles que le morceau attend en ce moment ; deux fois la même : elle se répète. Elles départagent ce qui est douteux, rien de plus. */
  hopes: readonly number[] = [];
  readonly #every: number;
  readonly #rate: number;
  readonly #size: number;
  readonly #shortest: number;
  readonly #longest: number;
  readonly #likeness: Float64Array;
  /** Les dernières secondes de son, ramenées à `#rate`. */
  readonly #sound = new Float32Array(1 << 14);
  #filled = 0;
  /** Échantillons déjà sortis de `#sound`. */
  #gone = 0;
  #next: number;
  /** Filtre qui adoucit avant de garder un échantillon sur `#every`, et ce qu'il lui faut du bout d'avant. */
  readonly #soft: Float64Array;
  #tail = new Float32Array(0);
  #phase = 0;
  /** Coupe ce qui est plus grave que l'instrument : ronflement, pas, camion. */
  readonly #rumble: { b0: number; a1: number; a2: number; x1: number; x2: number; y1: number; y2: number };

  readonly #frames: Frame[] = [];
  #floor = -50;
  #top = -Infinity;
  /** La note jouée, et depuis quand. */
  #breath = 0;
  #breaths = 0;
  #pitch = 0;
  #began = -Infinity;
  /** Dernier coup de langue, ou début de souffle, pas encore attribué à une note. */
  #tongue = -Infinity;
  /** Images de suite sur la même note. */
  #run = { pitch: -1, count: 0, since: 0 };
  #quiet = 0;
  #period = 0;
  readonly #recent: number[] = [];

  constructor(rate: number, { lowest, highest }: Range, { cents = 0 } = {}) {
    this.cents = cents;
    this.#every = Math.max(1, Math.floor(rate / RATE));
    this.#rate = rate / this.#every;
    const lag = (midi: number): number => this.#rate / (440 * 2 ** ((midi - 69) / 12));
    this.#shortest = Math.max(2, Math.floor(lag(highest + 3)));
    this.#longest = Math.ceil(lag(lowest - 3));
    this.#size = Math.max(Math.round(WINDOW * this.#rate), Math.round(this.#longest * 2.2));
    this.#next = this.#size;
    this.#likeness = new Float64Array(this.#longest + 2);
    const half = 4 * this.#every;
    this.#soft = Float64Array.from({ length: this.#every === 1 ? 1 : 2 * half + 1 }, (_, i) => {
      const x = (i - half) / this.#every;
      return (x === 0 ? 1 : Math.sin(Math.PI * x * 0.9) / (Math.PI * x * 0.9)) * (0.5 + 0.5 * Math.cos((Math.PI * (i - half)) / (half + 1)));
    });
    const sum = this.#soft.reduce((a, b) => a + b, 0);
    this.#soft.forEach((v, i) => { this.#soft[i] = this.#every === 1 ? 1 : v / sum; });
    const w = Math.tan((Math.PI * 440 * 2 ** ((lowest - 9 - 69) / 12)) / this.#rate), q = Math.SQRT2;
    const n = 1 / (1 + q * w + w * w);
    this.#rumble = { b0: n, a1: 2 * (w * w - 1) * n, a2: (1 - q * w + w * w) * n, x1: 0, x2: 0, y1: 0, y2: 0 };
  }

  /** Pour l'accordeur : la note réelle du moment avec ses centièmes, si elle est claire, et la force du son en décibels. */
  get now(): { readonly midi: number | undefined; readonly level: number } {
    const near = [...this.#recent].sort((a, b) => a - b);
    return { midi: near.length >= SURE ? near[near.length >> 1]! : undefined, level: this.#frames.at(-1)?.level ?? -100 };
  }

  /** La suite du son. Rend ce qui a changé, dans l'ordre. */
  hear(samples: Float32Array): Heard[] {
    const out: Heard[] = [];
    // Par petits bouts : la mémoire garde toujours de quoi écouter une fenêtre entière.
    const most = 4096;
    for (let at = 0; at < samples.length; at += most) {
      this.#take(samples.subarray(at, at + most));
      for (; this.#next <= this.#gone + this.#filled; this.#next += HOP) this.#frame(this.#next - this.#gone, out);
    }
    return out;
  }

  /** Adoucit, garde un échantillon sur `#every`, coupe les graves inutiles, et range. */
  #take(samples: Float32Array): void {
    if (this.#filled + samples.length / this.#every + 2 > this.#sound.length) {
      const drop = this.#filled - 2 * this.#size;
      this.#sound.copyWithin(0, drop, this.#filled);
      this.#filled -= drop;
      this.#gone += drop;
    }
    const taps = this.#soft.length;
    const line = new Float32Array(this.#tail.length + samples.length);
    line.set(this.#tail);
    line.set(samples, this.#tail.length);
    const r = this.#rumble;
    let i = this.#phase;
    for (; i + taps <= line.length; i += this.#every) {
      let x = 0;
      for (let k = 0; k < taps; k++) x += line[i + k]! * this.#soft[k]!;
      const y = r.b0 * (x - 2 * r.x1 + r.x2) - r.a1 * r.y1 - r.a2 * r.y2;
      r.x2 = r.x1; r.x1 = x; r.y2 = r.y1; r.y1 = y;
      this.#sound[this.#filled++] = y;
    }
    const keep = Math.min(line.length, i);
    this.#tail = line.slice(keep);
    this.#phase = i - keep;
  }

  /** Une image du son, dont le dernier échantillon est juste avant `end`. */
  #frame(end: number, out: Heard[]): void {
    const { midi, clear } = this.#listen(end);
    const { level, edge, span } = this.#force(end);
    const time = (samples: number): number => (this.#gone + samples) / this.#rate;
    const at = time(end - span / 2);
    const centre = time(end - this.#size / 2);
    const frames = this.#frames;
    frames.push({ at, level, edge });
    if (frames.length > 40) frames.shift();

    const gate = Math.max(this.#floor + ABOVE, this.#top - UNDER, FAINTEST);
    const loud = level > gate;
    const voiced = loud && midi !== undefined && clear > (this.#breath ? LOST : CLEAR);
    if (!voiced) this.#floor = level < this.#floor ? this.#floor + (level - this.#floor) * 0.2 : Math.min(level, this.#floor + 0.04);
    if (voiced && clear > CLEAR) this.#top = level > this.#top ? (this.#top === -Infinity ? level - 6 : this.#top + (level - this.#top) * 0.12) : this.#top - 0.005;
    if (voiced) this.#recent.push(midi);
    if (this.#recent.length > (voiced ? 9 : 0)) this.#recent.shift();

    if (loud && this.#dipped(this.hopes.filter((h) => h === this.#pitch).length > 1 ? TONGUE_AGAIN : TONGUE)) this.#tongue = at;

    if (!voiced) {
      this.#run = { pitch: -1, count: 0, since: 0 };
      if (this.#breath && ++this.#quiet >= QUIET) {
        out.push({ at: frames.at(-QUIET)!.at, breath: (this.#breath = 0), pitch: this.#pitch });
        this.#quiet = 0;
      }
      return;
    }
    this.#quiet = 0;
    const pitch = this.#name(midi - this.cents / 100);
    this.#run = this.#run.pitch === pitch ? { ...this.#run, count: this.#run.count + 1 } : { pitch, count: 1, since: centre };
    const { count, since } = this.#run;
    // Une octave ou plus au-dessus de la note attendue : au début d'un grave, l'octave parle souvent la première.
    if (count < (this.hopes.some((h) => pitch - h > 11) ? SURE_OCTAVE : SURE)) return;
    if (!this.#breath) return this.#attack(out, pitch, Math.max(this.#tongue, since - 0.15));
    // Un coup de langue compte une fois qu'on entend la note qui le suit.
    if (this.#tongue > this.#began && centre > this.#tongue) return this.#attack(out, pitch, this.#tongue);
    if (pitch === this.#pitch) return;
    if (Math.abs(pitch - this.#pitch) > 11 && count < SURE_OCTAVE) return;
    this.#pitch = pitch;
    out.push({ at: since, breath: this.#breath, pitch });
  }

  /** Le nom de cette hauteur : la note attendue si elle est tout près, sinon la note d'avant tant qu'on n'en sort pas. */
  #name(tuned: number): number {
    let best: number | undefined;
    for (const h of this.hopes) if (Math.abs(tuned - h) < NEAR && (best === undefined || Math.abs(tuned - h) < Math.abs(tuned - best))) best = h;
    return best ?? (this.#breath && Math.abs(tuned - this.#pitch) < STAY ? this.#pitch : Math.round(tuned));
  }

  /** Les aigus viennent-ils de tomber puis de remonter, depuis le dernier coup de langue ? */
  #dipped(depth: number): boolean {
    const f = this.#frames, last = f.length - 1, now = f[last]!.edge;
    let low = last;
    for (let i = Math.max(0, last - RISE); i < last; i++) if (f[i]!.at > this.#tongue && f[i]!.edge < f[low]!.edge) low = i;
    if (now - f[low]!.edge < depth) return false;
    for (let i = Math.max(0, low - FALL); i < low; i++) if (f[i]!.at > this.#tongue && f[i]!.edge - f[low]!.edge >= depth) return true;
    return false;
  }

  #attack(out: Heard[], pitch: number, near: number): void {
    // Le début exact : quand la note approche de sa force.
    const from = this.#frames.filter((f) => f.at >= near - 1e-6);
    const peak = Math.max(...from.map((f) => f.level));
    this.#began = from.find((f) => f.level >= peak - START)?.at ?? near;
    this.#breath = ++this.#breaths;
    this.#pitch = pitch;
    this.#tongue = Math.min(this.#tongue, this.#began);
    out.push({ at: this.#began, breath: this.#breath, pitch });
  }

  /** Force du son et de ses aigus, sur des périodes entières : sinon elle tremblerait avec la note. */
  #force(end: number): { level: number; edge: number; span: number } {
    const least = 0.008 * this.#rate;
    const span = Math.round(this.#period ? this.#period * Math.ceil(least / this.#period) : least * 1.25);
    const sound = this.#sound;
    let power = 0, bright = 0;
    for (let i = end - span; i < end; i++) {
      const v = sound[i]!, d = v - sound[i - 1]!;
      power += v * v;
      bright += d * d;
    }
    return { level: decibels(power / span), edge: decibels(bright / span), span };
  }

  /** La hauteur : le plus petit décalage qui fait retomber le son sur lui-même. */
  #listen(end: number): { midi: number | undefined; clear: number } {
    const sound = this.#sound, size = this.#size, start = end - size, like = this.#likeness;
    let power = 0;
    for (let i = start; i < end; i++) power += sound[i]! * sound[i]!;
    if (power < 1e-9) return { midi: undefined, clear: 0 };
    power *= 2;
    let best = 0;
    for (let lag = 1; lag <= this.#longest + 1; lag++) {
      power -= sound[start + lag - 1]! ** 2 + sound[end - lag]! ** 2;
      if (lag < this.#shortest - 1) continue;
      let same = 0;
      for (let i = start, to = end - lag; i < to; i++) same += sound[i]! * sound[i + lag]!;
      like[lag] = power > 0 ? (2 * same) / power : 0;
    }
    // Près de zéro, un son se ressemble toujours : on part du premier creux.
    let from = this.#shortest;
    while (from < this.#longest && like[from]! > 0 && like[from]! >= like[from + 1]!) from++;
    // Le vrai sommet tombe entre deux échantillons : une parabole le retrouve.
    const peaks: { lag: number; height: number }[] = [];
    for (let lag = from; lag <= this.#longest; lag++) {
      const a = like[lag - 1]!, b = like[lag]!, c = like[lag + 1]!;
      if (b <= a || b < c) continue;
      const off = (a - c) / (2 * (a - 2 * b + c));
      const height = b - ((a - c) * off) / 4;
      peaks.push({ lag: lag + off, height });
      best = Math.max(best, height);
    }
    const first = peaks.find((p) => p.height >= best * NEARLY);
    if (!first) return { midi: undefined, clear: 0 };
    let { lag, height } = first;
    for (const h of this.hopes) {
      const awaited = this.#rate / (440 * 2 ** ((h + this.cents / 100 - 69) / 12));
      if (awaited < first.lag * 1.8) continue;
      const lower = peaks.find((p) => Math.abs(p.lag - awaited) < awaited * 0.03);
      if (lower && lower.height > height + LOWER) ({ lag, height } = lower);
    }
    this.#period = lag;
    return { midi: 69 + 12 * Math.log2(this.#rate / lag / 440), clear: Math.min(1, height) };
  }
}
