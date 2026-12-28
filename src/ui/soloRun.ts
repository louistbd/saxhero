/**
 * « Improviser », sans l'écran : l'orchestre joue le morceau une fois, de l'introduction à la fin, et ce que fait le joueur
 * s'écrit à la place de la mélodie. Rien n'est attendu de lui, donc rien n'est jugé. Le temps vient toujours du moteur audio.
 */
import type { AudioEngine, BandHandle, BandRequest, TakeRequest } from "../audio/types";
import { chordsOf, harmonyAt, inChord, octaveOf, soloSong, type Harmony } from "../core/chorus";
import { instrumentOf, type Instrument } from "../core/instruments";
import { compileScore, makeTimeline, TICKS, type SongSource, type Timeline } from "../core/notation";
import type { Sounding } from "../core/soloist";
import { soundsBetween, Tape, type Take } from "../core/take";
import { Recorder, writeDown, type TuneNote } from "../core/transcribe";
import type { NoteResult } from "../render/types";
import type { Hands, Phase } from "./run";
import type { Shown } from "./stage";

export interface SoloOptions {
  /** Le morceau, écrit pour l'instrument du joueur. */
  readonly song: SongSource;
  /** Retard du clavier et des mains mesuré au réglage, en secondes. */
  readonly latency: number;
  /** Réécoute : un solo fini, qui se rejoue tel quel. */
  readonly replay?: SoloRun;
}

/** Temps pour programmer les premiers sons. */
const LEAD = 0.15;
/** À la réécoute, sans décompte : la place d'une première note jouée en avance. */
const EARLY = 0.2;
/** Après la dernière mesure, le temps que tout s'éteigne : à l'écran, puis dans un fichier. */
const TAIL = 1.2;
const FADE = 2.5;
/** Notes relues à chaque instant : bien plus que ce que la page en montre. */
const SEEN = 48;
/** La page se récrit toutes les trois images : l'œil n'y voit rien, et le dessin garde son temps. */
const REWRITE = 3;

export class SoloRun {
  phase: Phase = "pret";
  /** Instant du morceau sous la barre de jeu, en secondes. */
  time: number;
  /** Ce qui est écrit : les dernières notes pendant qu'on joue, toutes à la fin. */
  page: Timeline;
  notes: readonly TuneNote[] = [];
  /** Les notes de la page qui vont avec leur accord. */
  results = new Map<number, NoteResult>();
  /** De combien monter les notes à montrer, en demi-tons, pour qu'elles soient là où joue le joueur. Ne change qu'avec l'accord : rien ne saute sous ses yeux. */
  up: 0 | 12 = 0;
  readonly chords: readonly Harmony[];
  onFinish: (() => void) | undefined;

  readonly options: SoloOptions;
  readonly #audio: AudioEngine;
  readonly #instrument: Instrument;
  /** Le morceau d'origine : c'est lui que lit l'orchestre. */
  readonly #band: Timeline;
  readonly #recorder = new Recorder();
  readonly #tape = new Tape();
  #handles: BandHandle[] = [];
  #zero = 0;
  /** D'où l'orchestre est parti, en secondes du morceau. */
  #from = 0;
  /** Où le solo s'arrête, en tics. */
  #to: number;
  #held: Hands;
  #heard: Sounding;
  /** Le dernier geste, même celui qu'on n'écrit pas. */
  #gesture = { breath: 0, pitch: 0 };
  /** Après une pause, on n'écrit qu'à partir d'ici ; `stale` : on n'y est pas encore. */
  #listenFrom = -Infinity;
  #stale = false;
  #frames = 0;
  /** Depuis le début de l'accord, il a plutôt joué en haut (positif) ou en bas (négatif). */
  #lean = 0;
  #chord: Harmony | undefined;
  readonly #replayed = { hands: 0, sounds: 0 };

  constructor(audio: AudioEngine, options: SoloOptions) {
    this.#audio = audio;
    this.options = options;
    const { song, replay } = options;
    this.#instrument = instrumentOf(song);
    this.#band = makeTimeline(compileScore(song), 1);
    this.chords = chordsOf(song);
    this.#held = { state: { breath: 0, pitch: this.#instrument.lowest }, keys: new Set() };
    this.#heard = { breath: 0, pitch: this.#instrument.lowest };
    this.#to = replay ? replay.#to : this.#band.score.ticks;
    this.time = replay ? 0 : -this.#countIn(0);
    this.notes = replay?.notes ?? [];
    this.page = replay?.page ?? this.#engraved();
    this.results = replay?.results ?? this.results;
  }

  get duration(): number {
    return this.#band.duration;
  }
  /** Temps restants du décompte ; 0 : l'orchestre joue. */
  get countdown(): number {
    if (this.phase !== "joue" || this.options.replay || this.time >= this.#from) return 0;
    return Math.min(this.#countInBeats, Math.ceil(this.#band.beat(this.#from) - this.#band.beat(this.time) - 1e-3));
  }
  /** La mesure en cours, à partir de 1. */
  get measure(): number {
    return Math.max(1, this.#band.score.measures.findLastIndex((m) => this.#band.seconds(m.tick) <= this.time + 1e-6) + 1);
  }
  /** L'accord qu'on entend. */
  get harmony(): Harmony {
    return harmonyAt(this.chords, this.#band.beat(this.time) * TICKS);
  }
  /** Ce qu'on entend du joueur, et où sont ses mains : à la réécoute, ce sont celles de la prise. */
  get sounding(): Sounding {
    return this.phase === "joue" ? this.#heard : { breath: 0, pitch: this.#heard.pitch };
  }
  get held(): Hands {
    return this.#held;
  }
  /** La note du moment va avec l'accord du moment. Sinon, ce n'est pas une faute : on improvise. */
  get right(): boolean {
    return this.harmony.tones.has(this.sounding.pitch % 12);
  }
  get take(): Take {
    return this.options.replay?.take ?? this.#tape.take;
  }
  /** Combien de notes sur la page, et combien vont avec leur accord. */
  get summary(): { readonly notes: number; readonly inside: number } {
    return { notes: this.page.notes.length, inside: this.results.size };
  }
  get shown(): Shown {
    const { page: timeline, time, sounding, results, right } = this;
    const none = timeline.notes.length;
    /** À la réécoute, la note qui arrive se lit d'abord. */
    const next = this.options.replay ? timeline.notes.find((n) => n.start > time)?.index ?? none : none;
    return {
      timeline, time, results, right, sounding, blowing: sounding.breath > 0, beat: this.#band.beat(time), hands: this.#held,
      couacs: [], passage: undefined, next, target: none, options: { mode: "jouer" },
    };
  }

  start(): void {
    if (this.phase === "pret") this.#launch(0);
  }
  pause(): void {
    if (this.phase !== "joue") return;
    this.phase = "pause";
    this.#close();
    this.#silence();
  }
  /** On repart au début de la mesure, après un décompte. */
  resume(): void {
    if (this.phase !== "pause") return;
    const at = Math.max(0, this.time);
    this.#listenFrom = at;
    this.#stale = true;
    this.#launch(this.#band.score.measures.findLast((m) => this.#band.seconds(m.tick) <= at + 1e-6)!.tick);
  }
  stop(): void {
    this.#silence();
    this.phase = "fini";
  }
  /** Le solo est fini : tout est écrit. Avant la fin du morceau, il s'arrête au bout de la mesure en cours. */
  finish(): void {
    if (this.phase === "fini") return;
    if (!this.options.replay) {
      if (this.phase === "joue") this.#close();
      const { measures } = this.#band.score;
      const last = measures[this.measure - 1]!;
      this.#to = last.tick + last.ticks;
      this.#write(this.#recorder.notes(this.time));
    }
    this.stop();
    this.onFinish?.();
  }

  // ── Ce que fait le joueur ───────────────────────────────────────────────────────────────────────────────────

  /** Un geste, à son heure exacte (`event.timeStamp`) : c'est lui qu'on écrit. `breath` : 0 pour le silence, un nouveau numéro à chaque souffle. */
  gesture(performanceMs: number, breath: number, pitch: number): void {
    this.#gesture = { breath, pitch };
    if (this.phase !== "joue" || this.options.replay) return;
    const t = this.#at(performanceMs);
    if (t < this.#listenFrom) return;
    this.#stale = false;
    this.#recorder.input(t, breath, pitch);
  }
  /** Ses mains, pour les revoir à la réécoute. */
  hands(performanceMs: number, hands: Hands): void {
    if (this.options.replay) return;
    this.#held = hands;
    if (this.phase === "joue") this.#tape.hands(this.#at(performanceMs), hands);
  }
  /** Ce qu'on entend de lui, à chaque image et à chaque geste. */
  sound(performanceMs: number, heard: Sounding): void {
    if (this.options.replay) return;
    this.#heard = heard;
    if (this.phase === "joue") this.#tape.sound(this.#at(performanceMs), heard);
  }

  /** À appeler à chaque image, avec son heure. */
  frame(frameMs: number): void {
    if (this.phase !== "joue") return;
    this.time = this.#audio.shownAt(frameMs) - this.#zero;
    if (this.options.replay) this.#replay(this.#audio.heard() - this.#zero);
    else {
      const now = this.#audio.heard() - this.#zero - this.options.latency;
      // Une note tenue pendant qu'on reprenait commence à l'endroit de la pause.
      if (this.#stale && now >= this.#listenFrom) {
        this.#stale = false;
        this.#recorder.input(this.#listenFrom, this.#gesture.breath, this.#gesture.pitch);
      }
      if (this.#heard.breath) this.#lean += octaveOf(this.#instrument, this.#heard.pitch) ? 1 : -1;
      if (this.harmony !== this.#chord) {
        this.#chord = this.harmony;
        if (this.#lean) this.up = this.#lean > 0 ? 12 : 0;
        this.#lean = 0;
      }
      if (++this.#frames % REWRITE === 0) this.#write(this.#recorder.notes(now).slice(-SEEN));
    }
    if (this.time > this.#band.seconds(this.#to) + TAIL) this.finish();
  }

  /** Le solo et son orchestre, pour en faire un fichier. `startAt` : l'heure du premier temps dans ce fichier. */
  recording(startAt: number): { readonly bands: readonly BandRequest[]; readonly takes: readonly TakeRequest[]; readonly seconds: number } {
    const end = this.#band.seconds(this.#to);
    return {
      bands: [this.#music(0, startAt, 0)], takes: [{ sounds: soundsBetween(this.take.sounds, -startAt, end + 1), zero: startAt }], seconds: startAt + end + FADE,
    };
  }

  /** L'instant du morceau où le joueur a voulu ce geste. */
  #at(performanceMs: number): number {
    return this.#audio.heardAt(performanceMs) - this.#zero - this.options.latency;
  }
  get #countInBeats(): number {
    const { beats } = this.options.song;
    return beats <= 2 ? beats * 2 : beats;
  }
  #countIn(tick: number): number {
    return this.#band.seconds(tick) - this.#band.seconds(tick - this.#countInBeats * TICKS);
  }
  #music(fromTick: number, startAt: number, countInBeats: number): BandRequest {
    return { timeline: this.#band, fromTick, toTick: this.#to, startAt, countInBeats, melody: false, metronome: false };
  }
  #launch(tick: number): void {
    this.phase = "joue";
    const { replay } = this.options;
    this.#from = this.#band.seconds(tick);
    const startAt = this.#audio.clock() + LEAD + (replay ? EARLY : this.#countIn(tick));
    this.#zero = startAt - this.#from;
    this.time = this.#audio.heard() - this.#zero;
    this.#handles = [this.#audio.startBand(this.#music(tick, startAt, replay ? 0 : this.#countInBeats))];
    if (replay) this.#handles.push(this.#audio.startTake({ sounds: soundsBetween(replay.take.sounds, this.#from - EARLY, this.#band.seconds(this.#to) + TAIL), zero: this.#zero }));
  }
  #silence(): void {
    for (const handle of this.#handles) handle.stop();
    this.#handles = [];
  }
  /** La note qui sonne s'arrête ici. */
  #close(): void {
    const at = Math.max(0, this.time);
    this.#recorder.input(at, 0, this.#gesture.pitch);
    this.#tape.pause(at, this.#heard.pitch);
  }
  #replay(t: number): void {
    const { hands, sounds } = this.take;
    const at = this.#replayed;
    while (at.hands < hands.length && hands[at.hands]!.at <= t) this.#held = hands[at.hands++]!;
    while (at.sounds < sounds.length && sounds[at.sounds]!.at <= t) this.#heard = sounds[at.sounds++]!;
  }

  /** Récrit la page si une note a changé : la graver coûte cher. */
  #write(played: Parameters<typeof writeDown>[0]): void {
    const { song } = this.options;
    // Sur la musique du joueur, les temps ne durent pas tous autant : on compte en temps, pas en secondes.
    const even = (t: number): number => (this.#band.beat(t) * 240) / (song.beatUnit * song.bpm);
    const notes = writeDown(played.map((n) => ({ ...n, start: even(n.start), end: even(n.end) })), song);
    if (notes.length === this.notes.length && notes.every((n, i) => { const old = this.notes[i]!; return n.midi === old.midi && n.tick === old.tick && n.ticks === old.ticks; })) return;
    this.notes = notes;
    this.page = this.#engraved();
    // Vertes, sans rien à animer. Une note finie avant le premier temps n'est pas sur la page : on relit donc la page.
    this.results = new Map(this.page.score.notes.flatMap((n) => (inChord(this.chords, n) ? [[n.index, { outcome: "juste", at: -Infinity }] as const] : [])));
  }
  #engraved(): Timeline {
    return makeTimeline(compileScore(soloSong(this.options.song, this.notes)), 1);
  }
}
