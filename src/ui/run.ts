/**
 * Une partie en cours : relie l'horloge audio, l'accompagnement, les gestes et le jugement.
 * Ne touche ni au DOM ni au Canvas. Le temps vient toujours du moteur audio.
 */
import type { AudioEngine, BandHandle, Recording, WaitingHandle } from "../audio/types";
import { Follower } from "../core/follower";
import { instrumentOf, usualFingering, type Instrument } from "../core/instruments";
import { around } from "../core/fullKeyboard";
import { Judge, plays, surely, WINDOWS, type JudgeEvent, type Limits, type PlayerState } from "../core/judge";
import type { Fingering } from "../core/keys";
import { makeTimeline, TICKS, type Score, type TimedNote, type Timeline } from "../core/notation";
import { WaitingGuide } from "../core/practice";
import { ScoreKeeper, type Summary } from "../core/score";
import { SETTLE, Soloist, type Sounding } from "../core/soloist";
import { soundsBetween, Tape, type Take } from "../core/take";
import { nearestTo } from "../core/trumpet";
import type { NoteResult } from "../render/types";

export type Mode = "apprendre" | "entrainer" | "jouer";
export type Phase = "pret" | "joue" | "pause" | "fini";

export interface RunOptions {
  readonly mode: Mode;
  /** 1 = vitesse du morceau. */
  readonly speed: number;
  readonly autoBreath: boolean;
  /** Mesures jouées, à partir de 1, incluses. */
  readonly fromMeasure: number;
  readonly toMeasure: number;
  readonly loop: boolean;
  readonly metronome: boolean;
  /** Le jeu joue tout seul, pour écouter et regarder les doigts. */
  readonly demo: boolean;
  /** Une partie déjà jouée, à réécouter telle quelle. */
  readonly replay?: Take;
  /** Retard du clavier et des mains mesuré au réglage, en secondes. */
  readonly latency: number;
  /** Apprendre : première et dernière note de la phrase, incluses. Sinon, toutes celles des mesures. */
  readonly notes?: { readonly from: number; readonly to: number } | undefined;
  /** Apprendre : le piano et la basse jouent avec le joueur, et l'attendent. `speed` est leur allure de départ : ensuite, c'est la sienne. */
  readonly follow?: boolean;
  /** Un clavier plein ne dit pas tout : on complète ses touches sans rien demander, au lieu de faire vérifier ses doigts au joueur. */
  readonly trust?: boolean;
  /** Les doigtés à montrer. Sans lui, ceux de l'instrument du morceau. */
  readonly instrument?: Instrument;
  /** Au micro. `lag` : les secondes que met le son à faire le tour, en plus de ce que l'horloge sait déjà. */
  readonly live?: { readonly lag: number } | undefined;
  /** Des fenêtres plus larges que celles du jeu. On laisse alors aux doigts en retard le même temps, sans rien jouer de faux. */
  readonly windows?: Limits;
}

export interface Hands {
  readonly state: PlayerState;
  readonly keys: Fingering;
}

/** Marge pour laisser arriver un geste avant de déclarer une note manquée. */
const EVENT_GRACE = 0.03;
/** Au micro, l'oreille a besoin de temps pour être sûre d'une note : presque toujours moins que ça. */
const LISTENING = 0.13;
/** Avance avec laquelle on montre les doigts de la note suivante, au plus. */
const PREPARE = 0.45;
/** La même avance dans Apprendre, quand l'orchestre y joue : il faut trouver ses doigts. */
const ANNOUNCE = 1.2;
/** Si près de la barre, une note que le jeu attend y est. */
const ARRIVED = 0.02;
/** Temps pour programmer les premiers sons. */
const LEAD = 0.15;
/** À la réécoute, sans décompte : la place d'une première note jouée en avance. */
const EARLY = 0.2;
/** Après la dernière mesure, le temps que tout s'éteigne : à l'écran, puis dans un fichier. */
export const TAIL = 1.2;
export const RING = 2.5;
/** Apprendre : après la dernière note d'une phrase, on laisse jouer l'orchestre au plus ce temps. */
const LAST = 1.2;
/** Trompette : les pistons ne bougent jamais tous ensemble. On attend ce temps avant de faire entendre une note qui n'est pas la bonne. */
const VALVES_SETTLE = 0.04;

export class Run {
  readonly timeline: Timeline;
  readonly options: RunOptions;
  phase: Phase = "pret";
  /** Instant du morceau sous la barre de jeu, en secondes. */
  time: number;
  results = new Map<number, NoteResult>();
  couacs: number[] = [];
  score: ScoreKeeper;
  /** Tours de boucle terminés. */
  laps = 0;
  onEvent: ((e: JudgeEvent) => void) | undefined;
  onFinish: (() => void) | undefined;
  /** Fin d'un tour de boucle, avant le suivant. `stop` empêche de repartir. */
  onLap: ((lap: Summary) => void) | undefined;
  /** Apprendre : le clavier plein ne disait pas si la note était juste, et on a cru le joueur. */
  onTrust: (() => void) | undefined;

  readonly #audio: AudioEngine;
  readonly #instrument: Instrument;
  readonly #notes: readonly TimedNote[];
  readonly #fromTick: number;
  readonly #toTick: number;
  readonly #from: number;
  readonly #to: number;
  /** Temps laissé à un geste pour arriver jusqu'ici. */
  readonly #grace: number;
  #hands: Hands;
  #judge: Judge;
  #guide: WaitingGuide;
  #soloist: Soloist;
  /** Apprendre : dernière hauteur des doigts, et quand elle a changé. */
  #moved = { pitch: -1, at: 0 };
  #heard: Sounding = { breath: 0, pitch: -1 };
  /** Trompette : la note que les lèvres sont allées chercher au dernier geste, et quand. Entre deux gestes, elles ne bougent pas. */
  #lips = { pitch: -1, at: 0 };
  #band: BandHandle | undefined;
  /** Apprendre avec l'orchestre : où il en est, et son allure ; et lui-même, quand il joue. */
  readonly follower: Follower | undefined;
  #waiting: WaitingHandle | undefined;
  /** Apprendre : ce qui manque à l'écran pour rejoindre l'endroit où l'on en est. */
  #gap = 0;
  /** Apprendre : quand la dernière note a été jouée. */
  #playedAt = 0;
  /** À la réécoute, l'instrument du joueur. */
  #again: BandHandle | undefined;
  #tape = new Tape();
  /** Réécoute : ce qui est déjà passé. */
  readonly #replayed = { hands: 0, sounds: 0, verdicts: 0 };
  /** Heure du contexte audio qui correspond à l'instant 0 du morceau. */
  #zero = 0;
  /** Après une pause, on n'écoute les gestes qu'à partir d'ici. */
  #listenFrom = -Infinity;
  /** Les mains ont pu bouger sans que le juge le voie (pause, nouveau tour). */
  #stale = false;
  /** Heure de l'image d'avant ; après un arrêt, la première image ne fait rien avancer. */
  #lastFrame = Infinity;

  constructor(score: Score, audio: AudioEngine, options: RunOptions) {
    this.#audio = audio;
    this.options = options;
    this.#grace = options.live ? Math.max(EVENT_GRACE, options.live.lag + LISTENING) : EVENT_GRACE;
    this.#instrument = options.instrument ?? instrumentOf(score.song);
    this.#hands = { state: { breath: 0, pitch: this.#instrument.lowest }, keys: new Set() };
    this.timeline = makeTimeline(score, options.mode === "apprendre" ? 1 : options.speed);
    const first = score.measures[options.fromMeasure - 1]!;
    const last = score.measures[options.toMeasure - 1]!;
    this.#fromTick = first.tick;
    this.#toTick = last.tick + last.ticks;
    const { notes: phrase } = options;
    this.#notes = this.timeline.notes.filter((_, i) => {
      if (phrase) return i >= phrase.from && i <= phrase.to;
      const tick = score.notes[i]!.tick;
      return tick >= this.#fromTick && tick < this.#toTick;
    });
    this.#from = phrase ? this.#notes[0]!.start : this.timeline.seconds(this.#fromTick);
    this.#to = phrase ? this.#notes.at(-1)!.end : this.timeline.seconds(this.#toTick);
    this.score = new ScoreKeeper(this.#notes.length);
    this.#judge = this.#newJudge();
    this.#guide = this.#newGuide();
    this.#soloist = this.#newSoloist();
    if (options.mode === "apprendre" && options.follow) this.follower = new Follower(options.speed, this.#notes[0]!.start);
    this.time = options.mode === "apprendre" ? (this.#notes[0]?.start ?? 0) : this.#from - this.#countInSeconds(this.#fromTick);
  }

  /** Tout ce que le joueur a fait depuis le début, ou depuis le début du tour. À la réécoute, c'est ce qu'on réécoute. */
  get take(): Take {
    return this.options.replay ?? this.#tape.take;
  }

  /** La partie et son orchestre, pour en faire un fichier. `startAt` : l'heure du premier temps dans ce fichier. */
  recording(startAt: number): Recording {
    const { timeline, take } = this;
    return {
      bands: [{ timeline, fromTick: 0, toTick: timeline.score.ticks, startAt, countInBeats: 0, melody: false, metronome: false }],
      takes: [{ sounds: soundsBetween(take.sounds, -startAt, timeline.duration + 1), zero: startAt }], seconds: startAt + timeline.duration + RING,
    };
  }

  get noteCount(): number {
    return this.#notes.length;
  }

  /** Bornes du passage, en secondes, s'il ne couvre pas tout le morceau. */
  get passage(): { from: number; to: number } | undefined {
    return this.#from > 0 || this.#to < this.timeline.duration - 1e-6 ? { from: this.#from, to: this.#to } : undefined;
  }

  /** Indice, dans le morceau, de la prochaine note à jouer. */
  get next(): number {
    if (this.options.mode === "apprendre") return this.#notes[this.#guide.index]?.index ?? this.timeline.notes.length;
    // On montre les doigts de la note du moment jusqu'à ce qu'elle soit jugée ou presque finie.
    for (const n of this.#notes) {
      if (this.options.demo ? this.time < n.end : !this.results.has(n.index)) return n.index;
    }
    return this.timeline.notes.length;
  }

  /**
   * Note dont il faut montrer les doigts. Une note réussie reste affichée tant qu'il faut la tenir ;
   * la suivante s'annonce juste avant, le temps de préparer les doigts.
   */
  get target(): number {
    const next = this.next;
    if (this.options.mode === "apprendre") {
      const held = this.#held;
      const coming = this.timeline.notes[next];
      const notice = ANNOUNCE / (this.follower?.pace ?? 1);
      return held && (!coming || this.time < coming.start - notice) ? held.index : next;
    }
    if (this.options.demo) return next;
    const held = this.timeline.notes[next - 1];
    const outcome = held && this.results.get(held.index)?.outcome;
    if (!held || !outcome || outcome === "raté") return next;
    const ahead = Math.min(PREPARE, (held.end - held.start) / 2);
    return this.time < held.end - ahead ? held.index : next;
  }

  /** Apprendre avec l'orchestre : la note qui vient d'être jouée, et qu'il faut tenir. Sans lui, on passe tout de suite à la suivante. */
  get #held(): TimedNote | undefined {
    return this.follower && this.#notes[this.#guide.index - 1];
  }

  /** Au micro : les notes qui peuvent sonner dans le son qu'on reçoit maintenant. Une note répétée y est deux fois. */
  get awaited(): readonly number[] {
    if (this.options.mode === "apprendre") return this.#notes.slice(Math.max(0, this.#guide.index - 1), this.#guide.index + 1).map((n) => n.midi);
    if (this.phase !== "joue") return [];
    const t = this.#audio.heard() - this.#zero - (this.options.live?.lag ?? 0);
    const { juste } = this.options.windows ?? WINDOWS;
    return this.#notes.filter((n) => t > n.start - juste && t < n.end + EVENT_GRACE).map((n) => n.midi);
  }

  /** Temps restant du décompte, en temps entiers ; 0 = le morceau est parti. */
  get countdown(): number {
    if (this.phase !== "joue" || this.options.mode === "apprendre" || this.options.replay || this.time >= this.#listenStart()) return 0;
    // Avant le premier clic, le temps de programmer les sons ne se compte pas.
    return Math.min(this.#countInBeats(), Math.ceil(this.timeline.beat(this.#listenStart()) - this.timeline.beat(this.time) - 1e-3));
  }

  /** Apprendre avec l'orchestre : heure à laquelle la note attendue arrive sous la barre. Avant, personne n'hésite. */
  get due(): number {
    return this.follower?.due ?? -Infinity;
  }

  /** Temps musical, pour tout ce qui bouge avec le morceau. Le morceau qui attend bat quand même la mesure. */
  get beat(): number {
    return this.options.mode === "apprendre" ? this.#audio.clock() / this.timeline.seconds(this.#beatTicks) : this.timeline.beat(this.time);
  }

  /** Doigts à dessiner : ceux du joueur, ou ceux du modèle en écoute. */
  get hands(): Hands {
    if (!this.options.demo) return this.#whole;
    const note = this.#notes.find((n) => this.time < n.end);
    if (!note) return this.#hands;
    const keys = usualFingering(this.#instrument, note.midi);
    return { keys, state: { breath: this.time >= note.start ? note.index + 1 : 0, pitch: note.midi } };
  }

  /** Les doigts du joueur. Quand le clavier est plein, avec les touches qu'il ne dit pas, si elles font la note qu'on montre. */
  get #whole(): Hands {
    const { state, keys } = this.#hands;
    const note = state.beyond && this.options.mode !== "apprendre" ? this.timeline.notes[this.target] : undefined;
    return note && state.beyond!.includes(note.midi) ? { keys: around(keys, note.midi), state: { ...state, pitch: note.midi } } : this.#hands;
  }

  /** Souffle qu'on entend vraiment, automatique ou non. */
  get blowing(): boolean {
    return this.sounding.breath > 0;
  }

  /** Ce que joue le sax du joueur en ce moment. */
  get sounding(): Sounding {
    if (this.options.demo) return this.hands.state;
    return this.phase === "joue" ? this.#heard : { breath: 0, pitch: this.#pitchOf(this.#hands.state) };
  }

  /**
   * La note d'avant, tant que les doigts ont le droit d'y être encore : celle qu'on attend s'annonce, ou commence à peine.
   * Quand c'est le jeu qui attend, ils ne l'ont plus dès qu'elle est sous la barre.
   */
  get leaving(): TimedNote | undefined {
    const { live, mode, windows = WINDOWS } = this.options;
    const { target } = this;
    const late = mode === "apprendre" || this.follower ? -ARRIVED : windows.bien + (live ? live.lag + LISTENING : 0);
    return this.time < (this.timeline.notes[target]?.start ?? -Infinity) + late ? this.timeline.notes[target - 1] : undefined;
  }

  /** Le joueur est-il sur la bonne note ? Celle qu'il tient reste bonne quand la suivante s'annonce déjà. */
  get right(): boolean {
    const { mode, autoBreath, demo } = this.options;
    if (demo) return true;
    if (autoBreath && mode !== "apprendre") return !this.sounding.wrong;
    const target = this.timeline.notes[this.target];
    // Au micro, il n'y a pas de doigts à voir sans le son.
    if (this.options.live && !this.#hands.state.breath) return false;
    const held = this.#held;
    if (held && this.time < held.end && plays(this.#hands.state, held.midi)) return true;
    if (!this.blowing || mode === "apprendre") return !!target && surely(this.hands.state, target.midi);
    return this.#expects(this.#heard.pitch);
  }

  /** `zero` : un orchestre joue déjà, et son premier temps est tombé à cette heure du contexte audio. On le rejoint, sans en lancer un autre. */
  start(zero?: number): void {
    if (this.phase !== "pret") return;
    this.phase = "joue";
    this.#lastFrame = Infinity;
    if (zero !== undefined) {
      this.#zero = zero;
      this.time = this.#audio.heard() - zero;
    } else if (this.options.mode === "apprendre") this.#accompany();
    else this.#launch(this.#fromTick);
  }

  pause(): void {
    if (this.phase !== "joue") return;
    this.phase = "pause";
    this.#tape.pause(this.#known, this.#pitchOf(this.#hands.state));
    this.#silence();
  }

  resume(): void {
    if (this.phase !== "pause") return;
    this.phase = "joue";
    this.#lastFrame = Infinity;
    if (this.options.mode === "apprendre") return this.#accompany();
    // On repart au début de la mesure, après un décompte.
    const paused = Math.max(this.#known, this.#from);
    const measure = this.timeline.score.measures.findLast(
      (m) => m.tick >= this.#fromTick && this.timeline.seconds(m.tick) <= paused + 1e-6,
    );
    this.#listenFrom = paused;
    this.#stale = true;
    this.#launch(measure?.tick ?? this.#fromTick);
  }

  stop(): void {
    this.#silence();
    this.phase = "fini";
  }

  /** On n'attend plus rien : les notes pas encore jugées sont manquées. */
  settle(): void {
    this.#report(this.#judge.advance(Infinity));
  }

  /** Une autre partie prend la suite, dans le même élan : la note qu'on tient n'est pas coupée. */
  leave(): void {
    this.phase = "fini";
  }

  /** Les mains ont bougé. `performanceMs` : `event.timeStamp`. */
  input(performanceMs: number, hands: Hands): void {
    if (this.options.replay) return;
    const before = this.#hands.state;
    this.#hands = this.options.trust && hands.state.beyond ? { ...hands, state: { ...hands.state, narrow: true } } : hands;
    if (this.phase !== "joue" || this.options.demo) return;
    const learning = this.options.mode === "apprendre";
    // La note attendue avant ce geste : c'est elle que les lèvres automatiques vont chercher.
    const expected = learning ? this.#notes[this.#guide.index] : this.timeline.notes[this.next];
    let judged = false;
    const t = this.#audio.heardAt(performanceMs) - this.#zero - this.options.latency;
    if (learning) this.#learn();
    else {
      this.#tape.hands(t, hands);
      if (t >= this.#listenFrom) {
        this.#stale = false;
        judged = true;
        this.#report(this.#judge.input(t, hands.state));
      }
    }
    const { state } = hands;
    if (state.breath !== before.breath || state.pitch !== before.pitch || state.pitches !== before.pitches)
      this.#lips = { at: this.#audio.clock(), pitch: !state.pitches ? state.pitch : judged ? this.#judge.pitch : nearestTo(state.pitches, expected?.midi ?? this.#lips.pitch) };
    this.#sound(t);
  }

  /** À appeler à chaque image, avec son heure. On montre l'heure lissée, on juge à l'heure entendue. */
  frame(frameMs: number): void {
    const dt = Math.min(0.1, Math.max(0, frameMs - this.#lastFrame) / 1000);
    this.#lastFrame = frameMs;
    if (this.phase !== "joue") return;
    if (this.options.mode === "apprendre") {
      this.#learn();
      this.#gap *= Math.exp(-dt * 9);
      this.time = this.#place + this.#gap;
      this.#sound();
      const long = this.options.notes !== undefined && this.#audio.clock() - this.#playedAt > LAST;
      if (this.#guide.done && (this.#to - this.time < 0.05 || long)) this.#finish();
      return;
    }
    this.time = this.#audio.shownAt(frameMs) - this.#zero;
    if (this.options.replay) this.#replay(this.#audio.heard() - this.#zero);
    else if (!this.options.demo) {
      const now = this.#audio.heard() - this.#zero - this.options.latency;
      const judged = now - this.#grace;
      if (judged >= this.#listenFrom) {
        if (this.#stale) this.#catchUp(this.#listenFrom);
        this.#report(this.#judge.advance(judged));
      }
      this.#sound(now);
    }
    if (this.time > this.#to + (this.options.loop ? this.#late : TAIL)) {
      if (this.options.loop) this.#lap();
      else this.#finish();
    }
  }

  /** Au micro, ce qui vient d'être joué n'est pas encore arrivé jusqu'ici. */
  get #late(): number {
    return this.options.live ? this.#grace : 0;
  }
  /** Jusqu'où l'on sait déjà tout ce que le joueur a fait. */
  get #known(): number {
    return this.time - this.#late;
  }

  #countInBeats(): number {
    const { beats } = this.timeline.score.song;
    return beats <= 2 ? beats * 2 : beats;
  }

  get #beatTicks(): number {
    return (TICKS * 4) / this.timeline.score.song.beatUnit;
  }

  /** Durée du décompte avant cette position : sur un enregistrement, la vitesse n'est pas la même partout. */
  #countInSeconds(tick: number): number {
    return this.timeline.seconds(tick) - this.timeline.seconds(tick - this.#countInBeats() * this.#beatTicks);
  }

  #launchedAt = 0;
  #listenStart(): number {
    return this.#launchedAt;
  }

  #launch(tick: number): void {
    const begin = this.timeline.seconds(tick);
    const { replay } = this.options;
    const startAt = this.#audio.clock() + LEAD + (replay ? EARLY : this.#countInSeconds(tick));
    this.#launchedAt = begin;
    this.#zero = startAt - begin;
    this.time = this.#audio.heard() - this.#zero;
    this.#soloist = this.#newSoloist();
    this.#band = this.#audio.startBand({
      timeline: this.timeline, fromTick: tick, toTick: this.#toTick, startAt,
      countInBeats: replay ? 0 : this.#countInBeats(), melody: this.options.demo, metronome: this.options.metronome,
    });
    if (replay) this.#again = this.#audio.startTake({ sounds: soundsBetween(replay.sounds, begin - EARLY, this.#to + TAIL), zero: this.#zero });
  }

  /** Réécoute : les mains, le son et les verdicts de la prise, jusqu'à cet instant. */
  #replay(t: number): void {
    const { hands, sounds, verdicts } = this.options.replay!;
    const at = this.#replayed;
    while (at.hands < hands.length && hands[at.hands]!.at <= t) this.#hands = hands[at.hands++]!;
    while (at.sounds < sounds.length && sounds[at.sounds]!.at <= t) this.#heard = sounds[at.sounds++]!;
    while (at.verdicts < verdicts.length && verdicts[at.verdicts]!.time <= t) this.#report([verdicts[at.verdicts++]!]);
  }

  #newJudge(): Judge {
    const { autoBreath, windows } = this.options;
    return new Judge(this.#notes, { autoBreath, ...(windows && { windows }) });
  }

  #newSoloist(): Soloist {
    return new Soloist(this.#notes, this.options.windows?.juste);
  }

  #newGuide(): WaitingGuide {
    return new WaitingGuide(this.#notes, { autoBreath: this.options.autoBreath });
  }

  /** Apprendre : l'orchestre s'installe. Il attend la première note, ou celle où l'on s'est arrêté. */
  #accompany(): void {
    if (!this.follower) return;
    this.follower.rest();
    this.#waiting = this.#audio.waitingBand(this.timeline);
    this.#gap = this.time - this.#place;
  }

  /** Apprendre : où l'on en est. L'orchestre avance d'une note à l'autre ; sans lui, on passe tout de suite à la suivante. */
  get #place(): number {
    return this.follower?.at(this.#audio.heard()) ?? this.#notes[this.#guide.index]?.start ?? this.#to;
  }

  #learn(): void {
    const note = this.#notes[this.#guide.index];
    if (!note) return;
    const result = this.#guide.input(this.#audio.clock(), this.#hands.state);
    if (result === "attend" || result === "fausse") return;
    if (result === "admise") this.onTrust?.();
    this.#playedAt = this.#audio.clock();
    if (this.follower) {
      const next = this.#notes[this.#guide.index]?.start ?? this.#to;
      this.follower.play(this.#playedAt, note.start, next);
      this.#waiting?.go(note.start, next, this.follower.pace);
      this.#guide.hold(this.follower.due);
    }
    this.#gap = this.time - this.#place;
    this.results.set(note.index, { outcome: "parfait", at: note.start });
    this.onEvent?.({ type: "hit", note: note.index, grade: "parfait", delta: 0, time: note.start });
  }

  /** Note que donnent les mains, une fois les lèvres placées. */
  #pitchOf(state: PlayerState): number {
    if (state.pitches) return this.#lips.pitch;
    if (!state.beyond) return state.pitch;
    // Clavier plein : la note qu'on tient, ou celle qui vient, si ces doigts peuvent la faire.
    const learning = this.options.mode === "apprendre";
    const coming = learning ? this.next : this.target;
    const meant = [coming - 1, coming].map((i) => this.timeline.notes[i])
      .find((n, i) => n && plays(state, n.midi) && (learning ? i === 0 || state.narrow : this.time < n.end));
    return meant?.midi ?? state.pitch;
  }

  /** Cette note est-elle celle qu'on tient, ou celle qui vient ? */
  #expects(midi: number): boolean {
    const target = this.target;
    return [target - 1, target].some((i) => {
      const note = this.timeline.notes[i];
      return note?.midi === midi && this.time < note.end;
    });
  }

  /** À la trompette, on n'entend pas les pistons qui arrivent l'un après l'autre : la bonne note part tout de suite, une autre se fait attendre un instant. */
  #blown(): Sounding {
    const { state } = this.#hands;
    const now = { breath: state.breath, pitch: this.#pitchOf(state) };
    const same = state.breath !== 0 && this.#heard.breath === state.breath;
    return same && this.#audio.clock() - this.#lips.at < VALVES_SETTLE && !this.#expects(now.pitch) ? this.#heard : now;
  }

  /** Au souffle automatique, c'est un soliste qui joue, à l'heure de l'orchestre. */
  get #soloing(): boolean {
    return this.options.autoBreath && this.#instrument.id !== "trompette";
  }

  /** Au souffle automatique, un soliste joue proprement ce que les doigts choisissent. */
  #voice(): Sounding {
    const { state, keys } = this.#hands;
    if (this.options.live) return state;
    if (!this.#soloing) return this.#instrument.id === "trompette" ? this.#blown() : { breath: state.breath, pitch: this.#pitchOf(state) };
    if (this.options.mode !== "apprendre") return this.#soloist.at(this.#audio.clock() - this.#zero, state, keys.size === 0);
    // Apprendre : on entend ce que font les doigts une fois posés, et le do♯ (aucune clé) quand c'est lui qu'on attend.
    const now = this.#audio.clock();
    if (state.pitch !== this.#moved.pitch) this.#moved = { pitch: state.pitch, at: now };
    const index = this.#guide.index;
    const last = this.#notes[index - 1];
    if (last && plays(state, last.midi)) return { breath: this.#resting(last) ? 0 : index, pitch: last.midi };
    if (keys.size === 0) return { breath: 0, pitch: state.pitch };
    // Pas de canard ici : on apprend, et on veut entendre quelle note font les doigts.
    return now - this.#moved.at < SETTLE ? this.#heard : { breath: index + 1, pitch: state.pitch };
  }

  /** Apprendre avec l'orchestre : il est arrivé au silence écrit après cette note. Sans silence, on la tient en cherchant la suivante. */
  #resting({ end }: TimedNote): boolean {
    const next = this.#notes[this.#guide.index];
    return !!this.follower && this.#place >= end && (!next || next.start > end + 1e-6);
  }

  /** `t` : l'instant du morceau où le joueur a voulu ce son. */
  #sound(t = 0): void {
    this.#heard = this.#voice();
    this.#audio.play(this.#heard);
    if (this.options.mode !== "apprendre") this.#tape.sound(this.#soloing ? this.#audio.clock() - this.#zero : t, this.#heard);
  }

  #silence(): void {
    this.#band?.stop();
    this.#again?.stop();
    this.#waiting?.stop();
    this.#band = this.#again = this.#waiting = undefined;
    this.#audio.play({ breath: 0, pitch: this.#pitchOf(this.#hands.state) });
  }

  #report(events: readonly JudgeEvent[]): void {
    for (const e of events) {
      // Au micro, un bruit n'est pas un couac : la pièce aussi fait du bruit.
      if (this.options.live && e.type === "couac") continue;
      this.#tape.verdict(e);
      this.score.add(e);
      if (e.type === "couac") {
        this.couacs = [...this.couacs.slice(-5), e.time];
        this.onEvent?.(e);
        continue;
      }
      const index = this.#notes[e.note]!.index;
      if (e.type === "hit") this.results.set(index, { outcome: e.grade, at: e.time });
      if (e.type === "miss") this.results.set(index, { outcome: "raté", at: e.time });
      this.onEvent?.({ ...e, note: index });
    }
  }

  #lap(): void {
    // La dernière note attend peut-être encore son verdict.
    if (!this.options.demo) this.#report(this.#judge.advance(Infinity));
    this.laps++;
    this.onLap?.(this.score.summary());
    if (this.phase !== "joue") return;
    this.#band?.stop();
    this.results = new Map();
    this.couacs = [];
    this.score = new ScoreKeeper(this.#notes.length);
    this.#tape = new Tape();
    this.#judge = this.#newJudge();
    this.#listenFrom = -Infinity;
    this.#launch(this.#fromTick);
    this.#catchUp(this.time);
  }

  /** Dit au juge où sont les mains, sans punir un souffle commencé pendant qu'il n'écoutait pas. */
  #catchUp(t: number): void {
    this.#stale = false;
    this.#report(this.#judge.input(t, this.#hands.state).filter((e) => e.type !== "couac"));
    if (this.#hands.state.pitches) this.#lips = { ...this.#lips, pitch: this.#judge.pitch };
  }

  #finish(): void {
    if (this.options.replay) this.#replay(Infinity);
    else if (!this.options.demo && this.options.mode !== "apprendre") this.#report(this.#judge.advance(Infinity));
    // Le dernier accord s'éteint tout seul : l'arrêt qui suit ne doit plus le toucher.
    this.#waiting?.stop(true);
    this.#waiting = undefined;
    this.stop();
    this.onFinish?.();
  }
}
