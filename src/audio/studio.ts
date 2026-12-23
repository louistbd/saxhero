/**
 * Le studio : charge les sons, tient le sax du joueur et joue l'orchestre dans un contexte audio donné.
 * Ne connaît que `BaseAudioContext`, pour pouvoir être rendu hors ligne et mesuré (tools/mesurer-son.mjs).
 */
import type { PlayerState } from "../core/judge";
import type { Timeline } from "../core/notation";
import { writtenToConcert } from "../core/pitch";
import type { BandEvent } from "./band";
import { PIANO_SOUNDS, type SaxSound, type Sound } from "./sounds";
import { banjoNote, bassNote, drum, DRUMS, roomImpulse, type Drum, type RoomShape } from "./synth";
import { brightness, nuance, SAX } from "./timbre";
import type { Volumes } from "./types";

/** Niveaux de mixage, réglés sur des mesures : le sax passe devant l'orchestre. */
const MIX = { sax: 1.25, model: 1.05, bass: 0.34, piano: 0.68, banjo: 0.56, horn: 0.75, drums: 0.54, click: 0.3 } as const;
const BAND_REVERB = 0.09;

const ATTACK = 0.003;
/** Petites différences d'une attaque à la suivante : début du son (s), niveau, hauteur (cents). */
const TAKES = [[0, 1, 0], [0.004, 0.93, 2], [0.001, 1.05, -2], [0.005, 0.97, -3], [0.002, 0.9, 1]] as const;

/** Repère d'attaque d'un son décodé, à comparer à `Sound.onset` pour trouver le décalage du décodeur. */
export function findOnset(a: Float32Array, rate: number): number {
  let peak = 0;
  for (const v of a) peak = Math.max(peak, Math.abs(v));
  const i = a.findIndex((v) => Math.abs(v) > peak * 0.1);
  return Math.max(0, i) / rate;
}

export function nearestSound<T extends Sound>(sounds: readonly T[], midi: number): T {
  return sounds.reduce((best, s) => (Math.abs(s.midi - midi) < Math.abs(best.midi - midi) ? s : best));
}

interface Loaded<T extends Sound> {
  readonly sound: T;
  readonly buffer: AudioBuffer;
  /** Décalage dû au décodage, en secondes. */
  readonly shift: number;
}

interface Voice {
  readonly gain: GainNode;
  readonly source: AudioBufferSourceNode;
  /** Ouverture en cours : sert à connaître le niveau sans lire `gain.value`, faux dans Firefox. */
  opened: { at: number; level: number; ramp: number };
}

/** Temps avant l'attaque gardé à la lecture : l'encodeur a laissé 20 ms de silence. */
const LEAD = 0.019;

export class Studio {
  readonly ctx: BaseAudioContext;
  readonly #master: GainNode;
  readonly #sax: GainNode;
  readonly #band: GainNode;
  readonly #clicks: GainNode;
  readonly #room: ConvolverNode;
  readonly #sway: AudioBufferSourceNode;
  readonly #saxSounds = new Map<number, Loaded<SaxSound>>();
  #taken = 0;
  /** Début de la phrase en cours, et fin de la dernière note : pour la nuance. */
  #phrase = 0;
  #quiet = -10;
  /** Dit si une note écrite est attendue à cette heure ; sans orchestre, tout est permis. */
  #expects: ((written: number, at: number) => boolean) | undefined;
  readonly #pianoSounds = new Map<number, Loaded<Sound>>();
  readonly #made = new Map<string, AudioBuffer>();
  #state: PlayerState = { breath: 0, pitch: 0 };
  #voice: Voice | undefined;

  constructor(ctx: BaseAudioContext, destination: AudioNode = ctx.destination) {
    this.ctx = ctx;
    this.#master = ctx.createGain();
    // Sécurité sans latence : droit jusqu'à 0,8, puis arrondi au lieu d'écrêter.
    const clip = ctx.createWaveShaper();
    clip.curve = softClip();
    this.#master.gain.value = 0.5;
    const back = ctx.createGain();
    back.gain.value = 1;
    this.#master.connect(clip).connect(back).connect(destination);

    this.#sax = ctx.createGain();
    this.#band = ctx.createGain();
    this.#clicks = ctx.createGain();
    this.#room = this.#makeRoom();
    const send = ctx.createGain();
    send.gain.value = BAND_REVERB;
    this.#band.connect(this.#master);
    this.#band.connect(send).connect(this.#room);
    this.#sax.connect(this.#master);
    this.#clicks.connect(this.#master);
    const saxRoom = this.#makeRoom(SAX.room);
    const saxSend = ctx.createGain();
    saxSend.gain.value = SAX.reverb;
    this.#sax.connect(saxSend).connect(saxRoom);

    this.#sway = ctx.createBufferSource();
    this.#sway.buffer = this.#make("sway", () => freeSway(ctx.sampleRate, SAX.vibrato.hertz));
    this.#sway.loop = true;
    this.#sway.start();
  }

  #makeRoom(shape?: RoomShape): ConvolverNode {
    const { ctx } = this;
    const room = ctx.createConvolver();
    room.normalize = false;
    const sides = [roomImpulse(ctx.sampleRate, 0, shape), roomImpulse(ctx.sampleRate, 1, shape)] as const;
    const ir = ctx.createBuffer(2, sides[0].length, ctx.sampleRate);
    ir.copyToChannel(sides[0], 0);
    ir.copyToChannel(sides[1], 1);
    room.buffer = ir;
    room.connect(this.#master);
    return room;
  }

  /** L'orchestre annonce les notes attendues : une autre note du joueur sonnera sourde. */
  expect(expects: (written: number, at: number) => boolean): void {
    this.#expects = expects;
  }
  /** Oublie ces attentes, sauf si une autre reprise les a déjà remplacées. */
  release(expects: (written: number, at: number) => boolean): void {
    if (this.#expects === expects) this.#expects = undefined;
  }

  async #fetch<T extends Sound>(sound: T, file: string, read: (file: string) => Promise<ArrayBuffer>, into: Map<number, Loaded<T>>): Promise<void> {
    if (into.has(sound.midi)) return;
    const buffer = await this.ctx.decodeAudioData(await read(file));
    into.set(sound.midi, { sound, buffer, shift: findOnset(buffer.getChannelData(0), buffer.sampleRate) - sound.onset });
  }

  setVolumes(v: Volumes): void {
    const t = this.ctx.currentTime;
    this.#sax.gain.setTargetAtTime(v.sax, t, 0.01);
    this.#band.gain.setTargetAtTime(v.band, t, 0.01);
    this.#clicks.gain.setTargetAtTime(v.clicks, t, 0.01);
  }

  /** `read` rend le contenu d'un fichier de public/sons. */
  async load(read: (file: string) => Promise<ArrayBuffer>, onProgress?: (ratio: number) => void): Promise<void> {
    const total = SAX.sounds.length + PIANO_SOUNDS.length + 1;
    let done = 0;
    const step = (): void => onProgress?.(++done / total);
    await Promise.all([
      ...SAX.sounds.map((s) => this.#fetch(s, SAX.file(s.midi), read, this.#saxSounds).then(step)),
      ...PIANO_SOUNDS.map((s) => this.#fetch(s, `piano-${s.midi}.mp3`, read, this.#pianoSounds).then(step)),
    ]);
    // La synthèse se fait par petits paquets pour ne pas figer l'écran.
    for (const d of DRUMS) this.#drum(d);
    for (let midi = 26; midi <= 50; midi++) {
      this.#bass(midi);
      if (midi % 6 === 0) await Promise.resolve();
    }
    step();
  }

  get ready(): boolean {
    return this.#saxSounds.size === SAX.sounds.length;
  }

  #make(key: string, samples: () => Float32Array<ArrayBuffer>): AudioBuffer {
    let buffer = this.#made.get(key);
    if (!buffer) {
      const data = samples();
      buffer = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
      buffer.copyToChannel(data, 0);
      this.#made.set(key, buffer);
    }
    return buffer;
  }
  #drum(name: Drum): AudioBuffer {
    return this.#make(name, () => drum(name, this.ctx.sampleRate));
  }
  #bass(midi: number): AudioBuffer {
    return this.#make(`bass${midi}`, () => bassNote(midi, this.ctx.sampleRate));
  }

  /** Une voix de sax tenue par boucle, au niveau 0 : à ouvrir par l'appelant. `from` : note quittée par une liaison. */
  #saxVoice(concert: number, at: number, attack: boolean, out: AudioNode, o: { from?: number; dull?: boolean } = {}): Voice | undefined {
    const loaded = this.#saxSounds.get(nearestSound(SAX.sounds, concert).midi);
    if (!loaded) return undefined;
    const { ctx } = this;
    const { sound, buffer, shift } = loaded;
    const { vibrato } = SAX;
    const [skip, loud, off] = attack ? TAKES[this.#taken++ % TAKES.length]! : TAKES[0];
    const rate = 2 ** ((concert - sound.midi + off / 100) / 12);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    if (o.from !== undefined) {
      // Une liaison ne saute pas : la hauteur finit d'arriver pendant le passage.
      const start = Math.max(-0.6, Math.min(0.6, (o.from - concert) * 0.3));
      source.playbackRate.setValueAtTime(rate * 2 ** (start / 12), at);
      source.playbackRate.exponentialRampToValueAtTime(rate, at + SAX.glide);
    }
    source.loop = true;
    source.loopStart = sound.loopStart + shift;
    source.loopEnd = sound.loopEnd + shift;

    // Le timbre s'ouvre avec le souffle, et la note tenue enfle un peu.
    const colour = ctx.createBiquadFilter();
    colour.type = "lowpass";
    colour.Q.value = 0.4;
    const open = brightness(concert, o.dull ?? false);
    colour.frequency.setValueAtTime(open * (attack ? 0.45 : 0.75), at);
    colour.frequency.setTargetAtTime(open, at, attack ? 0.05 : 0.03);
    const life = ctx.createGain();
    life.gain.setValueAtTime(loud * 0.95, at);
    life.gain.setTargetAtTime(loud * 1.06, at + 0.2, 0.5);

    const swayed: GainNode[] = [];
    for (const [amount, param] of [[vibrato.depth * rate, source.playbackRate], [vibrato.level * loud, life.gain]] as const) {
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, at);
      depth.gain.setValueAtTime(0, at + vibrato.after);
      depth.gain.linearRampToValueAtTime(amount, at + vibrato.after + vibrato.enter);
      this.#sway.connect(depth).connect(param);
      swayed.push(depth);
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(colour).connect(life).connect(gain).connect(out);
    source.start(at, attack ? Math.max(0, LEAD + skip + shift) : SAX.slurFrom + shift);
    if (attack) this.#shot(this.#make("souffle", () => breathNoise(ctx.sampleRate)), at, SAX.breath * loud, gain);
    source.onended = () => {
      for (const depth of swayed) this.#sway.disconnect(depth);
      gain.disconnect();
    };
    return { gain, source, opened: { at, level: 0, ramp: ATTACK } };
  }

  #open(voice: Voice, at: number, level: number, attack: boolean): void {
    const ramp = attack ? ATTACK : SAX.slur;
    voice.opened = { at, level, ramp };
    voice.gain.gain.setValueAtTime(0, at);
    voice.gain.gain.linearRampToValueAtTime(level, at + ramp);
  }

  /** Ferme une voix ; `time` est la constante de temps de la chute, `hold` ce que la note tient encore avant. */
  #close(voice: Voice, at: number, time: number, hold = 0): void {
    const g = voice.gain.gain;
    if (at <= this.ctx.currentTime + 0.001) {
      const { at: from, level, ramp } = voice.opened;
      const now = level * Math.max(0, Math.min(1, (at - from) / ramp));
      g.cancelScheduledValues(at);
      g.setValueAtTime(now, at);
    }
    g.setTargetAtTime(0, at + hold, time);
    voice.source.stop(at + hold + time * 8);
  }

  play(next: PlayerState): void {
    const before = this.#state;
    if (next.breath === before.breath && (next.pitch === before.pitch || next.breath === 0)) {
      this.#state = next;
      return;
    }
    this.#state = next;
    const t = this.ctx.currentTime;
    const old = this.#voice;
    if (next.breath === 0) {
      if (old) this.#close(old, t, SAX.release);
      this.#voice = undefined;
      this.#quiet = t;
      return;
    }
    if (!old && t - this.#quiet > 0.3) this.#phrase = t;
    const attack = next.breath !== before.breath || !old;
    const concert = writtenToConcert(next.pitch);
    const dull = this.#expects ? !this.#expects(next.pitch, t) : false;
    const voice = this.#saxVoice(concert, t, attack, this.#sax, attack ? { dull } : { dull, from: writtenToConcert(before.pitch) });
    if (old) this.#close(old, t, attack ? SAX.tongue : SAX.slur * 0.6, attack ? 0 : SAX.slurHold);
    if (voice) this.#open(voice, t, MIX.sax * nuance(concert, t - this.#phrase) * (dull ? SAX.dull : 1), attack);
    this.#voice = voice;
  }

  /** Sortie d'une reprise d'orchestre : la couper n'arrête qu'elle. */
  openBand(): { readonly band: GainNode; readonly clicks: GainNode; readonly model: GainNode; close(): void } {
    const band = this.ctx.createGain();
    const clicks = this.ctx.createGain();
    const model = this.ctx.createGain();
    band.connect(this.#band);
    clicks.connect(this.#clicks);
    model.connect(this.#sax);
    return {
      band, clicks, model,
      close: () => {
        for (const g of [band, clicks, model]) {
          g.gain.setValueAtTime(1, this.ctx.currentTime);
          g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.012);
        }
      },
    };
  }

  /** Joue un événement de l'orchestre. Rend la source pour pouvoir l'arrêter. */
  playBand(e: BandEvent, at: number, seconds: number, out: AudioNode): AudioBufferSourceNode | undefined {
    if (e.part === "drums") return this.#shot(this.#drum(e.drum), at, e.gain * MIX.drums, out);
    if (e.part === "bass") return this.#shot(this.#bass(e.midi), at, e.gain * MIX.bass, out, { seconds, release: 0.03 });
    if (e.part === "banjo")
      return this.#shot(this.#make(`banjo${e.midi}`, () => banjoNote(e.midi, this.ctx.sampleRate)), at, e.gain * MIX.banjo, out, { seconds, release: 0.03 });
    if (e.part === "piano") {
      const p = this.#pianoSounds.get(nearestSound(PIANO_SOUNDS, e.midi).midi);
      if (!p) return undefined;
      return this.#shot(p.buffer, at, e.gain * MIX.piano, out, {
        seconds, release: 0.06, rate: 2 ** ((e.midi - p.sound.midi) / 12), offset: Math.max(0, LEAD + p.shift),
      });
    }
    return this.#wind(e.midi, at, seconds, true, e.gain * MIX.horn, out, 1500);
  }

  /** Mélodie modèle : une note de sax programmée. */
  playModel(written: number, at: number, seconds: number, attack: boolean, out: AudioNode): AudioBufferSourceNode | undefined {
    const concert = writtenToConcert(written);
    return this.#wind(concert, at, seconds, attack, MIX.model * nuance(concert, 1), out);
  }

  #wind(concert: number, at: number, seconds: number, attack: boolean, level: number, out: AudioNode, dark?: number): AudioBufferSourceNode | undefined {
    let into = out;
    if (dark !== undefined) {
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 0.5;
      f.frequency.value = dark;
      f.connect(out);
      into = f;
    }
    const voice = this.#saxVoice(concert, at, attack, into);
    if (!voice) return undefined;
    this.#open(voice, at, level, attack);
    this.#close(voice, at + Math.max(0.02, seconds), attack ? 0.012 : 0.008);
    return voice.source;
  }

  #shot(buffer: AudioBuffer, at: number, level: number, out: AudioNode, o: { seconds?: number; release?: number; rate?: number; offset?: number } = {}): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = o.rate ?? 1;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    source.connect(gain).connect(out);
    source.start(at, o.offset ?? 0);
    if (o.seconds !== undefined && o.release !== undefined) {
      gain.gain.setTargetAtTime(0, at + o.seconds, o.release);
      source.stop(at + o.seconds + o.release * 7);
    }
    source.onended = () => gain.disconnect();
    return source;
  }

  click(at: number, accent: boolean, out: AudioNode = this.#clicks): AudioBufferSourceNode {
    return this.#shot(this.#make(accent ? "tic" : "toc", () => clickSound(this.ctx.sampleRate, accent)), at, MIX.click, out);
  }
}

/** Balancement d'un souffle : autour de `hertz`, jamais tout à fait régulier. Boucle de 8 s sans couture. */
function freeSway(rate: number, hertz: number): Float32Array<ArrayBuffer> {
  const seconds = 8;
  const turns = Math.round(hertz * seconds);
  const a = new Float32Array(rate * seconds);
  for (let i = 0; i < a.length; i++) {
    const x = (2 * Math.PI * i) / a.length;
    const phase = turns * x + 0.9 * Math.sin(3 * x + 1) + 0.6 * Math.sin(7 * x);
    a[i] = Math.sin(phase) * (0.82 + 0.18 * Math.sin(5 * x + 2));
  }
  return a;
}

/** Un peu d'air au début d'une note : bruit entre 700 Hz et 3 kHz environ, qui s'efface en 0,1 s. */
function breathNoise(rate: number): Float32Array<ArrayBuffer> {
  const a = new Float32Array(Math.round(rate * 0.16));
  const low = 1 - Math.exp((-2 * Math.PI * 2200) / rate), high = 1 - Math.exp((-2 * Math.PI * 700) / rate);
  let seed = 7, soft = 0, base = 0;
  for (let i = 0; i < a.length; i++) {
    seed = (seed * 48271) % 2147483647;
    soft += low * ((seed / 2147483647) * 2 - 1 - soft);
    base += high * (soft - base);
    const t = i / rate;
    a[i] = (soft - base) * Math.min(1, t / 0.012) * Math.exp(-t / 0.035);
  }
  return a;
}

/** Clic de métronome : bref, avec un début franc pour être précis. */
function clickSound(rate: number, accent: boolean): Float32Array<ArrayBuffer> {
  const a = new Float32Array(Math.round(rate * 0.05));
  const f = accent ? 1760 : 1175;
  for (let i = 0; i < a.length; i++) a[i] = Math.sin((2 * Math.PI * f * i) / rate) * Math.exp(-i / rate / 0.009) * Math.min(1, i / rate / 0.0005);
  return a;
}

/** Entrée divisée par 2 avant (gain du maître) : la courbe couvre des crêtes jusqu'à 2. */
function softClip(): Float32Array<ArrayBuffer> {
  const n = 4097;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * 2;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a <= 0.8 ? a : 0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18));
  }
  return curve;
}

/** Une note de la mélodie modèle est attaquée, sauf si elle s'enchaîne dans un même élan. */
export function modelNotes(timeline: Timeline): { midi: number; start: number; end: number; tick: number; attack: boolean }[] {
  const { score, notes } = timeline;
  return score.notes.map((n, i) => {
    const before = score.notes[i - 1];
    const next = score.notes[i + 1];
    const joined = (a: typeof n | undefined, b: typeof n | undefined): boolean =>
      a !== undefined && b !== undefined && a.tick + a.ticks === b.tick && a.midi !== b.midi && a.ticks < 48;
    const { start, end } = notes[i]!;
    // Avant une nouvelle attaque, une petite place pour la langue.
    const gap = next && !joined(n, next) ? Math.min(0.035, (end - start) * 0.15) : 0;
    return { midi: n.midi, start, end: end - gap, tick: n.tick, attack: !joined(before, n) };
  });
}
