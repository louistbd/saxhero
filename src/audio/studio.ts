/**
 * Le studio : charge les sons, tient le sax du joueur et joue l'orchestre dans un contexte audio donné.
 * Ne connaît que `BaseAudioContext`, pour pouvoir être rendu hors ligne et mesuré (tools/mesurer-son.mjs).
 */
import type { Timeline } from "../core/notation";
import { instrumentOf, INSTRUMENTS as PLAYED, type InstrumentId } from "../core/instruments";
import type { BandEvent, Part } from "./band";
import { PIANO_SOUNDS, type SaxSound, type Sound } from "./sounds";
import { INSTRUMENTS, KIT, type Drum } from "./orchestra";
import { roomImpulse, type RoomShape } from "./synth";
import { brightness, drawing, nuance, VOICES, type SaxVoice } from "./timbre";
import { duckPitch, effect, quack } from "./effects";
import { EFFECTS, type EffectName, type SaxGesture, type Volumes } from "./types";

/** Niveaux de mixage, réglés sur des mesures : le sax passe devant l'orchestre. En duo, l'autre musicien reste un peu derrière lui. */
const MIX = { sax: 1.25, model: 1.05, partner: 0.85, horn: 0.75, click: 0.3, quack: 0.55 } as const;
/** Chaque instrument : niveau, place de gauche (−1) à droite (1), montée et chute en secondes. */
const PLAYERS = {
  bass: { level: 0.72, pan: 0, rise: 0, fall: 0.05 },
  ebass: { level: 0.7, pan: 0, rise: 0, fall: 0.04 },
  piano: { level: 0.95, pan: -0.25, rise: 0, fall: 0.07 },
  keys: { level: 0.6, pan: 0.15, rise: 0, fall: 0.16 },
  guitar: { level: 0.75, pan: -0.45, rise: 0, fall: 0.03 },
  banjo: { level: 1, pan: 0.4, rise: 0, fall: 0.05 },
  strings: { level: 0.5, pan: 0.3, rise: 0.12, fall: 0.3 },
  horn: { level: 1, pan: -0.3, rise: 0, fall: 0 },
} as const satisfies Record<Part, { level: number; pan: number; rise: number; fall: number }>;
const DRUM_LEVEL = 0.92;
const PANS: Partial<Record<Drum, number>> = { hat: 0.3, open: 0.3, foot: 0.3, ride: -0.35, bell: -0.35, crash: -0.2, shaker: 0.5, sweep: 0.5, wood: 0.35, tom: -0.2, rim: 0.05 };
const BAND_REVERB = 0.09;
/** La sortie de tout le jeu. */
const MASTER = 0.5;

/** Petites différences d'une attaque à la suivante : début du son (s), niveau, hauteur (cents). */
const TAKES = [[0, 1, 0], [0.004, 0.93, 2], [0.001, 1.05, -2], [0.005, 0.97, -3], [0.002, 0.9, 1]] as const;

/** Repère d'attaque d'un son décodé, à comparer à `Sound.onset` pour trouver le décalage du décodeur. */
export function findOnset(a: Float32Array, rate: number): number {
  // Des boucles simples : il y a des millions de points à lire au démarrage, et elles vont huit fois plus vite.
  let peak = 0;
  for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]!));
  if (peak === 0) return 0;
  let first = 0;
  while (Math.abs(a[first]!) <= peak * 0.1) first++;
  return first / rate;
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

/** Un instrument à vent tenu par quelqu'un : une note à la fois, et ce qu'il faut savoir pour jouer la suivante. */
export interface WindLine {
  state: SaxGesture;
  voice: Voice | undefined;
  /** Début de la phrase en cours, et fin de la dernière note : pour la nuance. */
  phrase: number;
  quiet: number;
  /** Où va le son ; sans rien, au sax du joueur. */
  readonly out?: AudioNode | undefined;
  /** L'instrument ; sans rien, celui du joueur. */
  readonly timbre?: SaxVoice | undefined;
}
const newLine = (out?: AudioNode, timbre?: SaxVoice): WindLine => ({ state: { breath: 0, pitch: 0 }, voice: undefined, phrase: 0, quiet: -10, out, timbre });

interface Player {
  readonly voice: SaxVoice;
  readonly input: GainNode;
  readonly sway: AudioBufferSourceNode;
  readonly sounds: Map<number, Loaded<SaxSound>>;
}

/** Temps avant l'attaque gardé à la lecture : l'encodeur a laissé 20 ms de silence. */
const LEAD = 0.019;

export class Studio {
  readonly ctx: BaseAudioContext;
  readonly #master: GainNode;
  readonly #sax: GainNode;
  /** Même volume que le sax, pour ce qui revient de ses salles. */
  readonly #saxWet: GainNode;
  readonly #band: GainNode;
  /** La musique du joueur : au volume de l'orchestre, mais sans rien y changer. */
  readonly #music: GainNode;
  readonly #clicks: GainNode;
  readonly #room: ConvolverNode;
  readonly #effects: GainNode;
  /** Les sons de chaque voix chargée. */
  #loaded = new Map<string, Map<number, Loaded<SaxSound>>>();
  /** Voix du joueur ; ses sons, son balancement et sa salle sont prêts dans `#players`. */
  #timbre: SaxVoice = VOICES.sax[0]!;
  /** De la note écrite à la note entendue, pour l'instrument du joueur dans le jeu. */
  #transposition = PLAYED.sax.transposition;
  /** La même chose pour son vrai instrument, s'il en joue : celui du jeu n'a alors plus qu'à se taire. */
  #real: number | undefined;
  readonly #players = new Map<string, Player>();
  #taken = 0;
  /** Ce que joue le joueur en ce moment. */
  readonly #live = newLine();
  readonly #notes = new Map<string, Map<number, Loaded<Sound>>>();
  readonly #kit = new Map<Drum, Loaded<Sound>[]>();
  #volumes: Volumes = { sax: 1, band: 1, clicks: 1 };
  readonly #places = new WeakMap<AudioNode, Map<number, AudioNode>>();
  readonly #made = new Map<string, AudioBuffer>();
  /** La musique du joueur, décodée. Une seule à la fois : quelques minutes pèsent cent fois plus que tous les sons du jeu. */
  music: { readonly id: string; readonly sound: AudioBuffer } | undefined;

  constructor(ctx: BaseAudioContext, destination: AudioNode = ctx.destination) {
    this.ctx = ctx;
    this.#master = ctx.createGain();
    // Sécurité sans latence : droit jusqu'à 0,8, puis arrondi au lieu d'écrêter.
    const clip = ctx.createWaveShaper();
    clip.curve = softClip();
    this.#master.gain.value = MASTER;
    const back = ctx.createGain();
    back.gain.value = 1;
    this.#master.connect(clip).connect(back).connect(destination);

    this.#sax = ctx.createGain();
    this.#saxWet = ctx.createGain();
    this.#saxWet.connect(this.#master);
    this.#band = ctx.createGain();
    this.#music = ctx.createGain();
    this.#music.gain.value = 1 / MASTER;
    this.#music.connect(this.#master);
    this.#clicks = ctx.createGain();
    this.#room = this.#makeRoom(this.#master);
    const send = ctx.createGain();
    send.gain.value = BAND_REVERB;
    // L'orchestre passe dans une compression douce et perd un peu d'extrême aigu. Son retard est de quelques millisecondes.
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -24;
    glue.knee.value = 18;
    glue.ratio.value = 2.2;
    glue.attack.value = 0.02;
    glue.release.value = 0.22;
    const warm = ctx.createBiquadFilter();
    warm.type = "highshelf";
    warm.frequency.value = 6000;
    warm.gain.value = -3;
    // Le compresseur du navigateur remonte tout seul le niveau : on le redescend sous le sax.
    const under = ctx.createGain();
    under.gain.value = 0.5;
    this.#band.connect(glue).connect(warm).connect(under).connect(this.#master);
    under.connect(send).connect(this.#room);
    this.#sax.connect(this.#master);
    this.#clicks.connect(this.#master);
    this.#effects = ctx.createGain();
    this.#effects.connect(this.#master);
  }

  /** Le même studio dans un autre contexte, sans rien recharger : mêmes sons, même voix, mêmes volumes. */
  twin(ctx: BaseAudioContext, destination: AudioNode): Studio {
    const twin = new Studio(ctx, destination);
    for (const [name, sounds] of this.#notes) twin.#notes.set(name, sounds);
    for (const [name, takes] of this.#kit) twin.#kit.set(name, takes);
    for (const [name, buffer] of this.#made) twin.#made.set(name, buffer);
    twin.#timbre = this.#timbre;
    twin.#transposition = this.#transposition;
    twin.#real = this.#real;
    twin.music = this.music;
    twin.#loaded = this.#loaded;
    const { sax, band, clicks } = (twin.#volumes = this.#volumes);
    twin.#sax.gain.value = twin.#saxWet.gain.value = sax;
    twin.#band.gain.value = band;
    twin.#music.gain.value = band / MASTER;
    twin.#clicks.gain.value = clicks;
    return twin;
  }

  /** Ce qu'il faut à une voix pour jouer : une entrée (vers le sax et sa salle), un balancement et ses sons. */
  #player(voice: SaxVoice): Player {
    const known = this.#players.get(voice.id);
    if (known) return known;
    const { ctx } = this;
    const input = ctx.createGain();
    const send = ctx.createGain();
    send.gain.value = voice.reverb;
    input.connect(this.#sax);
    input.connect(send).connect(this.#makeRoom(this.#saxWet, voice.room));
    const sway = ctx.createBufferSource();
    sway.buffer = this.#make(`sway${voice.vibrato.hertz}`, () => freeSway(ctx.sampleRate, voice.vibrato.hertz));
    sway.loop = true;
    sway.start();
    const sounds = this.#loaded.get(voice.id) ?? new Map<number, Loaded<SaxSound>>();
    this.#loaded.set(voice.id, sounds);
    const player: Player = { voice, input, sway, sounds };
    this.#players.set(voice.id, player);
    return player;
  }

  /** Prend un autre instrument, sans attendre que sa voix soit chargée : les notes écrites sonnent déjà à la bonne hauteur. */
  useInstrument(id: InstrumentId): void {
    const { transposition } = PLAYED[id];
    if (transposition === this.#transposition) return;
    this.play({ breath: 0, pitch: this.#live.state.pitch });
    this.#transposition = transposition;
  }
  useReal(transposition: number | undefined): void {
    this.play({ breath: 0, pitch: this.#live.state.pitch });
    this.#real = transposition;
  }
  /** Met une voix en place ; une note en cours est reprise avec elle. */
  useVoice(voice: SaxVoice): void {
    if (voice === this.#timbre) return;
    this.useInstrument(voice.instrument);
    const { breath, pitch, seconds } = this.#live.state;
    const sounding = this.#live.voice !== undefined;
    if (sounding) this.play({ breath: 0, pitch });
    this.#timbre = voice;
    if (sounding) this.play({ breath, pitch, ...(seconds === undefined ? {} : { seconds }) });
  }
  async loadVoice(voice: SaxVoice, read: (file: string) => Promise<ArrayBuffer>, step?: () => void): Promise<void> {
    const { sounds } = this.#player(voice);
    await Promise.all(voice.sounds.map((s) => this.#fetch(s, `${voice.file}-${s.midi}.mp3`, read, sounds).then(step)));
  }

  #makeRoom(out: AudioNode, shape?: RoomShape): ConvolverNode {
    const { ctx } = this;
    const room = ctx.createConvolver();
    room.normalize = false;
    const sides = [roomImpulse(ctx.sampleRate, 0, shape), roomImpulse(ctx.sampleRate, 1, shape)] as const;
    const ir = ctx.createBuffer(2, sides[0].length, ctx.sampleRate);
    ir.copyToChannel(sides[0], 0);
    ir.copyToChannel(sides[1], 1);
    room.buffer = ir;
    room.connect(out);
    return room;
  }

  async #fetch<T extends Sound>(sound: T, file: string, read: (file: string) => Promise<ArrayBuffer>, into: Map<number, Loaded<T>>): Promise<void> {
    if (into.has(sound.midi)) return;
    const buffer = await this.ctx.decodeAudioData(await read(file));
    into.set(sound.midi, { sound, buffer, shift: findOnset(buffer.getChannelData(0), buffer.sampleRate) - sound.onset });
  }

  setVolumes(v: Volumes): void {
    const t = this.ctx.currentTime;
    this.#volumes = v;
    this.#sax.gain.setTargetAtTime(v.sax, t, 0.01);
    this.#saxWet.gain.setTargetAtTime(v.sax, t, 0.01);
    this.#band.gain.setTargetAtTime(v.band, t, 0.01);
    this.#music.gain.setTargetAtTime(v.band / MASTER, t, 0.01);
    this.#clicks.gain.setTargetAtTime(v.clicks, t, 0.01);
  }

  /** `read` rend le contenu d'un fichier de public/sons. */
  async load(read: (file: string) => Promise<ArrayBuffer>, onProgress?: (ratio: number) => void): Promise<void> {
    const instruments = { piano: PIANO_SOUNDS, ...INSTRUMENTS };
    const voice = this.#timbre;
    const { sounds: player } = this.#player(voice);
    const jobs: Promise<void>[] = voice.sounds.map((s) => this.#fetch(s, `${voice.file}-${s.midi}.mp3`, read, player));
    for (const [name, sounds] of Object.entries(instruments)) {
      const into = this.#notes.get(name) ?? new Map<number, Loaded<Sound>>();
      this.#notes.set(name, into);
      for (const s of sounds) jobs.push(this.#fetch(s, `${name}-${s.midi}.mp3`, read, into));
    }
    for (const [name, onsets] of Object.entries(KIT) as [Drum, readonly number[]][]) {
      const takes = new Map<number, Loaded<Sound>>();
      jobs.push(Promise.all(onsets.map((onset, i) => this.#fetch({ midi: i + 1, onset }, `kit-${name}-${i + 1}.mp3`, read, takes)))
        .then(() => void this.#kit.set(name, onsets.map((_, i) => takes.get(i + 1)!))));
    }
    // Effets et couacs se calculent ici : rien à calculer pendant le jeu. Un seul après chaque fichier reçu, pour que la page ne se fige pas.
    const sums = [...EFFECTS.map((name) => () => this.#effect(name)), ...Array.from({ length: 12 }, (_, i) => () => this.#quack(56 + i))];
    let done = 0;
    await Promise.all(jobs.map((job) => job.then(() => {
      sums.shift()?.();
      onProgress?.(++done / jobs.length);
    })));
    for (const sum of sums) sum();
  }

  get ready(): boolean {
    return this.#player(this.#timbre).sounds.size === this.#timbre.sounds.length;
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
  /** Une note tenue par boucle, au niveau 0 : à ouvrir par l'appelant. `from` : note quittée par une liaison. */
  #saxVoice(timbre: SaxVoice, concert: number, at: number, attack: boolean, out: AudioNode, o: { from?: number; seconds?: number | undefined } = {}): Voice | undefined {
    const { sway, sounds } = this.#player(timbre);
    const loaded = sounds.get(nearestSound(timbre.sounds, concert).midi);
    if (!loaded) return undefined;
    const { ctx } = this;
    const { sound, buffer, shift } = loaded;
    const { vibrato } = timbre;
    const shape = drawing(timbre, o.seconds);
    const [skip, loud, off] = attack ? TAKES[this.#taken++ % TAKES.length]! : TAKES[0];
    const rate = 2 ** ((concert - sound.midi + off / 100) / 12);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    if (o.from !== undefined) {
      // Une liaison ne saute pas : la hauteur finit d'arriver pendant le passage.
      const start = Math.max(-0.6, Math.min(0.6, (o.from - concert) * 0.3));
      source.playbackRate.setValueAtTime(rate * 2 ** (start / 12), at);
      source.playbackRate.exponentialRampToValueAtTime(rate, at + timbre.glide);
    }
    source.loop = true;
    source.loopStart = sound.loopStart + shift;
    source.loopEnd = sound.loopEnd + shift;

    // Le timbre s'ouvre avec le souffle, et la note tenue enfle un peu.
    const colour = ctx.createBiquadFilter();
    colour.type = "lowpass";
    colour.Q.value = 0.4;
    const open = brightness(timbre, concert);
    colour.frequency.setValueAtTime(open * (attack ? 0.45 : 0.75), at);
    colour.frequency.setTargetAtTime(open, at, attack ? 0.05 : 0.03);
    const life = ctx.createGain();
    life.gain.setValueAtTime(loud * 0.95, at);
    life.gain.setTargetAtTime(loud * 1.06, at + 0.4 * shape.rise, shape.rise);
    if (shape.fall !== undefined) {
      // La note prévue longue se pose avant sa fin, sans se couper : c'est le joueur qui la relâche.
      life.gain.setTargetAtTime(loud * 0.72, at + shape.fall, o.seconds! * 0.12);
      colour.frequency.setTargetAtTime(open * 0.7, at + shape.fall, o.seconds! * 0.12);
    }

    const swayed: GainNode[] = [];
    if (shape.vibrato < Infinity) for (const [amount, param] of [[vibrato.depth * rate, source.playbackRate], [vibrato.level * loud, life.gain]] as const) {
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(0, at);
      depth.gain.setValueAtTime(0, at + shape.vibrato);
      depth.gain.linearRampToValueAtTime(amount, at + shape.vibrato + shape.enter);
      sway.connect(depth).connect(param);
      swayed.push(depth);
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(colour).connect(life).connect(gain).connect(out);
    source.start(at, attack ? Math.max(0, LEAD + skip + shift) : timbre.slurFrom + shift);
    if (attack) this.#shot(this.#make("souffle", () => breathNoise(ctx.sampleRate)), at, timbre.breath * loud, gain);
    source.onended = () => {
      for (const depth of swayed) sway.disconnect(depth);
      gain.disconnect();
    };
    return { gain, source, opened: { at, level: 0, ramp: attack ? timbre.attack : timbre.slur } };
  }

  #open(voice: Voice, at: number, level: number): void {
    const { ramp } = voice.opened;
    voice.opened = { at, level, ramp };
    voice.gain.gain.setValueAtTime(0, at);
    voice.gain.gain.linearRampToValueAtTime(level, at + ramp);
  }

  /** Ferme une voix ; `time` est la constante de temps de la chute, `hold` ce que la note tient encore avant. */
  #close(voice: Voice, at: number, time: number, hold = 0): void {
    const g = voice.gain.gain;
    const { at: from, level, ramp } = voice.opened;
    const reached = level * Math.max(0, Math.min(1, (at - from) / ramp));
    if (at <= this.ctx.currentTime + 0.001) {
      g.cancelScheduledValues(at);
      g.setValueAtTime(reached, at);
    } else if (at < from + ramp) {
      // Fermée d'avance, avant même d'être ouverte en grand : elle monte jusque-là, et pas plus.
      g.cancelScheduledValues(at);
      g.linearRampToValueAtTime(reached, at);
    }
    g.setTargetAtTime(0, at + hold, time);
    voice.source.stop(at + hold + time * 8);
  }

  play(next: SaxGesture): void {
    this.perform(this.#live, this.#real === undefined ? next : { ...next, breath: 0 }, this.ctx.currentTime);
  }
  /** Quelqu'un d'autre que le joueur, avec sa voix ou la sienne propre. Le son sort par `out`. */
  openLine(out: AudioNode, voice?: SaxVoice): WindLine {
    return newLine(out, voice);
  }

  /** Fait jouer un geste, maintenant ou plus tard, mais dans l'ordre. Rend la source pour pouvoir l'arrêter. */
  perform(line: WindLine, next: SaxGesture, at: number): AudioBufferSourceNode | undefined {
    const { state: before, voice: old } = line;
    const wrong = (next.wrong ?? false) !== (before.wrong ?? false);
    // La durée prévue peut changer pendant la note : elle sert à la suivante.
    line.state = next;
    if (next.breath === before.breath && ((next.pitch === before.pitch && !wrong) || next.breath === 0)) return undefined;
    const timbre = line.timbre ?? this.#timbre;
    const { tongue, slur, slurHold, release, level } = timbre;
    const out = line.out ?? this.#player(timbre).input;
    line.voice = undefined;
    if (next.breath === 0) {
      if (old) this.#close(old, at, release);
      line.quiet = at;
      return undefined;
    }
    const sounds = this.#real ?? this.#transposition;
    const concert = next.pitch + sounds;
    if (next.wrong) {
      if (old) this.#close(old, at, tongue);
      return this.#shot(this.#quack(duckPitch(concert)), at, MIX.quack, out);
    }
    if (!old && at - line.quiet > 0.3) line.phrase = at;
    const attack = next.breath !== before.breath || !old;
    const voice = this.#saxVoice(timbre, concert, at, attack, out,
      attack ? { seconds: next.seconds } : { seconds: next.seconds, from: before.pitch + sounds });
    if (old) this.#close(old, at, attack ? tongue : slur * 0.6, attack ? 0 : slurHold);
    if (voice) this.#open(voice, at, MIX.sax * level * nuance(concert, at - line.phrase));
    line.voice = voice;
    return voice?.source;
  }

  #quack(midi: number): AudioBuffer {
    return this.#make(`couac${midi}`, () => quack(midi, this.ctx.sampleRate));
  }
  #effect(name: EffectName): AudioBuffer {
    return this.#make(`effet-${name}`, () => effect(name, this.ctx.sampleRate));
  }
  effect(name: EffectName, at = this.ctx.currentTime): AudioBufferSourceNode {
    return this.#shot(this.#effect(name), at, 1, this.#effects);
  }

  /** Sortie d'une reprise d'orchestre : la couper n'arrête qu'elle. `voice` : qui joue la mélodie, le joueur sinon. */
  openBand(): { readonly band: GainNode; readonly music: GainNode; readonly clicks: GainNode; wind(voice?: SaxVoice, pan?: number, level?: number): GainNode; close(): void } {
    const open: GainNode[] = [];
    const to = (place: AudioNode, level = 1): GainNode => {
      const gain = this.ctx.createGain();
      gain.gain.value = level;
      gain.connect(place);
      open.push(gain);
      return gain;
    };
    return {
      band: to(this.#band), music: to(this.#music), clicks: to(this.#clicks),
      // Un instrument à vent : celui du joueur, ou celui d'un autre musicien.
      wind: (voice = this.#timbre, pan = 0, level = 1) => to(this.#place(this.#player(voice).input, pan), level),
      close: () => {
        for (const g of open) {
          g.gain.setValueAtTime(g.gain.value, this.ctx.currentTime);
          g.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.012);
        }
      },
    };
  }

  /** Joue un événement de l'orchestre. Rend la source pour pouvoir l'arrêter. */
  playBand(e: BandEvent, at: number, seconds: number, out: AudioNode): AudioBufferSourceNode | undefined {
    if (e.part === "drums") {
      const takes = this.#kit.get(e.drum);
      if (!takes) return undefined;
      // Les prises tournent selon la place dans la mesure : jamais deux coups voisins identiques.
      const take = takes[Math.floor(e.tick / 12) * 7 % takes.length]!;
      return this.#shot(take.buffer, at, e.gain * DRUM_LEVEL, this.#place(out, PANS[e.drum] ?? 0), { offset: Math.max(0, LEAD + take.shift) });
    }
    const { level, pan, rise, fall } = PLAYERS[e.part];
    const place = this.#place(out, pan);
    if (e.part !== "horn") {
      const sounds = this.#notes.get(e.part);
      const found = sounds?.size ? nearestSound([...sounds.values()].map((x) => x.sound), e.midi) : undefined;
      if (!found) return undefined;
      const { buffer, shift } = sounds!.get(found.midi)!;
      return this.#shot(buffer, at, e.gain * level, place, { seconds, rise, release: fall, rate: 2 ** ((e.midi - found.midi) / 12), offset: Math.max(0, LEAD + shift) });
    }
    return this.#wind(this.#timbre, e.midi, at, seconds, true, e.gain * MIX.horn, place, 1500);
  }

  /** Joue un son tel quel, de l'instant `from` jusqu'à l'heure `end`. */
  playSound(sound: AudioBuffer, at: number, out: AudioNode, { from = 0, rate = 1, end = Infinity } = {}): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = sound;
    source.playbackRate.value = rate;
    source.connect(out);
    source.start(at, from);
    if (end < Infinity) source.stop(end);
    return source;
  }

  /** Une place fixe entre la gauche et la droite, sous la sortie donnée. */
  #place(out: AudioNode, pan: number): AudioNode {
    if (pan === 0) return out;
    const places = this.#places.get(out) ?? new Map<number, AudioNode>();
    this.#places.set(out, places);
    let place = places.get(pan);
    if (!place) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      // Au centre, le panoramique enlève 3 dB : on les rend pour garder les niveaux des autres.
      const back = this.ctx.createGain();
      back.gain.value = Math.SQRT2;
      p.connect(back).connect(out);
      places.set(pan, (place = p));
    }
    return place;
  }

  /** Mélodie modèle : une note programmée, jouée par la voix du joueur. */
  /** `partner` : un autre musicien, avec sa voix. Sans lui, celle du joueur. */
  playModel(concert: number, at: number, seconds: number, attack: boolean, out: AudioNode, partner?: SaxVoice): AudioBufferSourceNode | undefined {
    const timbre = partner ?? this.#timbre;
    return this.#wind(timbre, concert, at, seconds, attack, (partner ? MIX.partner : MIX.model) * timbre.level * nuance(concert, 1), out);
  }

  #wind(timbre: SaxVoice, concert: number, at: number, seconds: number, attack: boolean, level: number, out: AudioNode, dark?: number): AudioBufferSourceNode | undefined {
    let into = out;
    if (dark !== undefined) {
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 0.5;
      f.frequency.value = dark;
      f.connect(out);
      into = f;
    }
    const voice = this.#saxVoice(timbre, concert, at, attack, into, { seconds });
    if (!voice) return undefined;
    this.#open(voice, at, level);
    this.#close(voice, at + Math.max(0.02, seconds), attack ? 0.012 : 0.008);
    return voice.source;
  }

  #shot(buffer: AudioBuffer, at: number, level: number, out: AudioNode, o: { seconds?: number; rise?: number; release?: number; rate?: number; offset?: number } = {}): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = o.rate ?? 1;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    if (o.rise) {
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(level, at + o.rise);
    }
    source.connect(gain).connect(out);
    source.start(at, o.offset ?? 0);
    if (o.seconds !== undefined && o.release !== undefined) {
      gain.gain.setTargetAtTime(0, at + Math.max(o.seconds, o.rise ?? 0), o.release);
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

/** Une note de la mélodie modèle est attaquée, sauf si elle s'enchaîne dans un même élan. `midi` : la note entendue. */
export function modelNotes(timeline: Timeline): { midi: number; start: number; end: number; tick: number; attack: boolean }[] {
  const { score, notes } = timeline;
  const { transposition } = instrumentOf(score.song);
  return score.notes.map((n, i) => {
    const before = score.notes[i - 1];
    const next = score.notes[i + 1];
    const joined = (a: typeof n | undefined, b: typeof n | undefined): boolean =>
      a !== undefined && b !== undefined && a.tick + a.ticks === b.tick && a.midi !== b.midi && a.ticks < 48;
    const { start, end } = notes[i]!;
    // Avant une nouvelle attaque, une petite place pour la langue.
    const gap = next && !joined(n, next) ? Math.min(0.035, (end - start) * 0.15) : 0;
    return { midi: n.midi + transposition, start, end: end - gap, tick: n.tick, attack: !joined(before, n) };
  });
}
