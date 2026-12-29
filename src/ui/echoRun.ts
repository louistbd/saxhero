/**
 * « L'écho », sans l'écran : l'orchestre joue une phrase de deux mesures, le joueur la rejoue, et la suivante dépend de sa réponse.
 * Chaque réponse est une partie ordinaire, sur l'orchestre qui joue déjà : mêmes doigts, même souffle et même micro que dans un morceau.
 */
import type { AudioEngine, BandHandle, BandRequest, TakeRequest } from "../audio/types";
import { CALL_BARS, ECHO_WINDOWS, EXCHANGES, first, forgiven, invent, next, singing, type EchoScale, type Exchange } from "../core/echo";
import type { Instrument } from "../core/instruments";
import { compileScore, makeTimeline, TICKS, type SongSource, type TimedNote, type Timeline } from "../core/notation";
import { layNotes } from "../core/sheetSong";
import { joinSounds, soundsBetween } from "../core/take";
import type { NoteResult } from "../render/types";
import { Run, type Hands, type Phase, type RunOptions } from "./run";
import type { Shown, StageOptions } from "./stage";

/** Comment une phrase a été rejouée : de mémoire, en la lisant, ou pas. */
export type Outcome = "mémoire" | "lue" | "ratée";

/** Un aller et retour : la phrase de l'orchestre, puis la même, à rejouer. */
export interface Round {
  /** À partir de 0. */
  readonly index: number;
  readonly exchange: Exchange;
  readonly call: readonly TimedNote[];
  readonly answer: readonly TimedNote[];
  readonly run: Run;
  /** Absent : la réponse n'est pas finie. */
  readonly outcome?: Outcome;
}

export interface EchoOptions extends Pick<RunOptions, "autoBreath" | "latency" | "live"> {
  /** L'orchestre, écrit pour l'instrument du joueur, et les notes où se promènent les phrases. */
  readonly song: SongSource;
  readonly scale: EchoScale;
  /** L'autre musicien : une voix déjà chargée. */
  readonly voice: string;
  readonly instrument: Instrument;
  /** À l'oreille : de la phrase de l'orchestre, on ne voit que la première note. */
  readonly byEar?: boolean;
  /** De 0 à 1, comme `Math.random`. */
  readonly random: () => number;
  /** Réécoute : les échanges d'une partie finie, qui se rejouent tels quels. */
  readonly replay?: readonly Round[];
}

const BAR = TICKS * 4;
/** Un échange, en mesures. */
const TURN = CALL_BARS * 2;
const COUNT_IN = 4;
/** Temps pour programmer les premiers sons. */
const LEAD = 0.15;
/** La phrase suivante se décide au plus tard cette avance avant son premier temps : passé ce moment, une note pas encore jugée est manquée. */
const AHEAD = 0.2;
/** Après la dernière mesure, le temps que l'accord s'éteigne : à l'écran, puis dans un fichier. */
const TAIL = 0.6;
const FADE = 2.5;

/** Une note de la page. `sung` : celle de l'orchestre. */
interface Written { readonly round: Round; readonly note: TimedNote; readonly sung: boolean }
/** La page gravée, avec ce qu'on sait de ses notes. */
interface Page {
  readonly notes: string;
  readonly timeline: Timeline;
  judged: string;
  hidden: ReadonlySet<number>;
  results: Map<number, NoteResult>;
}

export class EchoRun {
  phase: Phase = "pret";
  /** Instant du morceau sous la barre de jeu, en secondes. */
  time = 0;
  /** Les échanges, jusqu'au prochain dès qu'il est décidé. */
  readonly rounds: Round[] = [];
  /** Une réponse est finie. */
  onOutcome: ((round: Round) => void) | undefined;
  onFinish: (() => void) | undefined;

  readonly options: EchoOptions;
  readonly #audio: AudioEngine;
  readonly #band: Timeline;
  readonly #beat: number;
  /** L'échange en cours. */
  #at = 0;
  #zero = 0;
  /** D'où l'orchestre est parti, en secondes du morceau. */
  #from = 0;
  #handles: BandHandle[] = [];
  #hands: Hands;
  /** Une partie vient de commencer : elle ne sait pas encore où sont les mains. */
  #fresh = false;
  #page: Page | undefined;

  constructor(audio: AudioEngine, options: EchoOptions) {
    this.#audio = audio;
    this.options = options;
    this.#band = makeTimeline(compileScore(options.song), 1);
    this.#beat = this.#band.seconds(TICKS);
    this.#hands = { state: { breath: 0, pitch: options.instrument.lowest }, keys: new Set() };
    this.rounds.push(this.#open(options.replay ? options.replay[0]!.exchange : first((level) => invent(level, options.scale, options.random)), 0));
  }

  get round(): Round {
    return this.rounds[this.#at]!;
  }
  get duration(): number {
    return this.#band.duration;
  }
  get beat(): number {
    return this.#band.beat(this.time);
  }
  /** Temps restants du décompte ; 0 : l'orchestre joue. */
  get countdown(): number {
    return this.phase === "joue" && this.time < this.#from ? Math.min(COUNT_IN, Math.ceil((this.#from - this.time) / this.#beat - 1e-3)) : 0;
  }
  /** C'est au joueur. On le sait un temps d'avance, comme quand un musicien fait signe. */
  get mine(): boolean {
    return this.phase !== "fini" && this.time >= this.#start(this.#at, CALL_BARS) - this.#beat;
  }
  /** Les phrases rejouées de mémoire, et la longueur de la plus longue. */
  get summary(): { readonly remembered: number; readonly longest: number } {
    const kept = this.rounds.filter((r) => r.outcome === "mémoire");
    return { remembered: kept.length, longest: Math.max(0, ...kept.map((r) => r.answer.length)) };
  }

  start(): void {
    if (this.phase === "pret") this.#launch();
  }
  pause(): void {
    if (this.phase !== "joue") return;
    this.phase = "pause";
    this.round.run.pause();
    this.#silence();
  }
  /** La phrase en cours reprend de son début, après un décompte : une réponse coupée en deux ne vaut rien. */
  resume(): void {
    if (this.phase !== "pause") return;
    const { round } = this;
    if (!round.outcome) this.rounds[this.#at] = this.#open(round.exchange, round.index);
    else if (this.rounds[this.#at + 1]) this.#at++;
    else return this.#finish();
    this.#launch();
  }
  stop(): void {
    this.round.run.stop();
    this.#silence();
    this.phase = "fini";
  }

  /** Les mains ont bougé. `performanceMs` : `event.timeStamp`. */
  input(performanceMs: number, hands: Hands): void {
    this.#hands = hands;
    this.#fresh = false;
    this.round.run.input(performanceMs, hands);
  }

  /** Toute la partie, pour en faire un fichier : l'orchestre, l'autre musicien et le joueur. `startAt` : l'heure du premier temps dans ce fichier. */
  recording(startAt: number): { readonly bands: readonly BandRequest[]; readonly takes: readonly TakeRequest[]; readonly seconds: number } {
    return { bands: [this.#music(0, startAt, 0)], takes: this.#takes(this.rounds, startAt), seconds: startAt + this.duration + FADE };
  }

  /** À appeler à chaque image, avec son heure. */
  frame(frameMs: number): void {
    if (this.phase !== "joue") return;
    this.time = this.#audio.shownAt(frameMs) - this.#zero;
    if (this.rounds[this.#at + 1] && this.time >= this.#start(this.#at + 1)) {
      this.round.run.leave();
      this.#at++;
      this.#enter();
    }
    const { round } = this;
    if (this.#fresh) this.input(frameMs, this.#hands);
    round.run.frame(frameMs);
    if (!round.outcome) this.#decide(round);
    if (this.time > this.duration + TAIL) this.#finish();
  }

  /** Le début d'un échange, ou sa mesure `bar`, en secondes. */
  #start(index: number, bar = 0): number {
    return this.#band.seconds((index * TURN + bar) * BAR);
  }

  #open(exchange: Exchange, index: number): Round {
    const { song, scale, voice: _, random: __, byEar: ___, replay, ...own } = this.options;
    const kept = replay?.[index]?.run.take;
    const bar = index * TURN;
    const lay = (from: number): Parameters<typeof layNotes>[0] => exchange.phrase.map((n) => {
      const at = from * BAR + n.tick;
      return { from: at, to: at + n.ticks, name: scale.names[n.degree]! };
    });
    const melody = layNotes([...lay(bar), ...lay(bar + CALL_BARS)], this.#band.score.measures.length, BAR);
    const run = new Run(compileScore({ ...song, melody }), this.#audio, {
      ...own, mode: "jouer", speed: 1, windows: ECHO_WINDOWS, fromMeasure: bar + CALL_BARS + 1, toMeasure: bar + TURN, loop: false, metronome: false, demo: false,
      // Une prise est déjà à l'heure du morceau.
      ...(kept && { replay: kept, latency: 0, live: undefined }),
    });
    const { notes } = run.timeline;
    const { length } = exchange.phrase;
    return { index, exchange, run, call: notes.slice(0, length), answer: notes.slice(length) };
  }

  /** L'orchestre part au début de l'échange en cours, après un décompte. */
  #launch(): void {
    this.phase = "joue";
    const fromTick = this.#at * TURN * BAR;
    const startAt = this.#audio.clock() + LEAD + COUNT_IN * this.#beat;
    this.#from = this.#start(this.#at);
    this.#zero = startAt - this.#from;
    this.time = this.#audio.heard() - this.#zero;
    this.#handles = [this.#audio.startBand(this.#music(fromTick, startAt, COUNT_IN))];
    const { replay } = this.options;
    if (!replay) this.#sing(this.round);
    else for (const take of this.#takes(replay.slice(this.#at), this.#zero)) this.#handles.push(this.#audio.startTake(take));
    this.#enter();
  }
  #music(fromTick: number, startAt: number, countInBeats: number): BandRequest {
    return { timeline: this.#band, fromTick, toTick: this.#band.score.ticks, startAt, countInBeats, melody: false, metronome: false };
  }
  #enter(): void {
    this.round.run.start(this.#zero);
    this.#fresh = true;
  }
  /** L'autre musicien joue sa phrase. */
  #sing(round: Round): void {
    this.#handles.push(this.#audio.startTake(this.#called([round], this.#zero)));
  }
  #called(rounds: readonly Round[], zero: number): TakeRequest {
    return { sounds: rounds.flatMap(({ call }) => singing(call, this.#beat)), zero, voice: this.options.voice };
  }
  /** Ce qu'a joué le joueur, puis l'autre musicien, dans ces échanges. */
  #takes(rounds: readonly Round[], zero: number): TakeRequest[] {
    const sounds = joinSounds(rounds.map(({ index, run }) => soundsBetween(run.take.sounds, this.#start(index), this.#start(index + 1))));
    return [{ sounds, zero }, this.#called(rounds, zero)];
  }
  #silence(): void {
    for (const handle of this.#handles) handle.stop();
    this.#handles = [];
  }

  /** Dès que toute la réponse est jugée, la suite est connue, et l'orchestre la prépare. */
  #decide(round: Round): void {
    const { run, answer, exchange, index } = round;
    if (!answer.every((n) => run.results.has(n.index)) && this.#audio.clock() < this.#zero + this.#start(index + 1) - AHEAD) return;
    const { scale, random, replay } = this.options;
    if (!replay) run.settle();
    const ok = answer.filter((n) => run.results.get(n.index)?.outcome === "raté").length <= forgiven(answer.length);
    const done: Round = { ...round, outcome: replay ? replay[index]!.outcome! : !ok ? "ratée" : exchange.written ? "lue" : "mémoire" };
    this.rounds[index] = done;
    const known = replay?.[index + 1];
    if (known) this.rounds.push(this.#open(known.exchange, index + 1));
    else if (!replay && index + 1 < EXCHANGES) {
      const after = this.#open(next(exchange, ok, (level) => invent(level, scale, random, exchange.phrase)), index + 1);
      this.rounds.push(after);
      this.#sing(after);
    }
    this.onOutcome?.(done);
  }

  #finish(): void {
    this.stop();
    this.onFinish?.();
  }

  // ── Ce qu'on voit ───────────────────────────────────────────────────────────────────────────────────────────

  /** La page : l'échange en cours, et la réponse d'avant qui s'en va. */
  get shown(): Shown & Pick<StageOptions, "hidden" | "writing" | "listening"> {
    const { round, time, beat } = this;
    const { run, call, exchange } = round;
    const answers = this.#start(round.index, CALL_BARS);
    const written = [this.rounds[this.#at - 1], round].flatMap((r) => (r ? this.#visible(r) : []));
    const { timeline, hidden, results } = this.#engrave(written);
    const end = timeline.notes.length;
    const place = (note: number | undefined): number => {
      const i = written.findIndex((w) => w.round === round && w.note.index === note);
      return i < 0 ? end : i;
    };
    // Pendant la phrase de l'orchestre, on montre les doigts de la note qui sonne.
    const leading = time < call.at(-1)!.end;
    const sung = leading ? call.findLast((n) => n.start <= time) : undefined;
    const { hands, blowing, sounding } = run;
    return {
      timeline, hidden, results, time, beat, hands, blowing, sounding, listening: !this.mine,
      right: leading ? sounding.pitch === sung?.midi : run.right, ...(!leading && { leaving: run.leaving }), couacs: time < answers ? [] : run.couacs,
      next: place(leading ? sung?.index : run.next), target: place(leading ? sung?.index : run.target), passage: undefined, options: { mode: "jouer" },
      writing: { from: exchange.written ? this.#start(round.index) : answers, to: this.#start(round.index + 1) },
    };
  }

  /** Les notes à montrer d'un échange. Celles de l'orchestre s'écrivent quand elles sonnent, et s'effacent quand il faut s'en souvenir. */
  #visible(round: Round): Written[] {
    const { exchange, call, answer, index } = round;
    const heard = exchange.written ? call : this.time < this.#start(index, CALL_BARS) ? call.filter((n) => n.start <= this.time) : [];
    return [...heard.map((note) => ({ round, note, sung: true })), ...answer.map((note) => ({ round, note, sung: false }))];
  }

  /** La même page tant que rien n'y change : la dessiner coûte cher. */
  #engrave(written: readonly Written[]): Page {
    const notes = written.map((w) => `${w.round.index}.${w.note.index}`).join();
    if (this.#page?.notes !== notes) {
      const { song, scale } = this.options;
      const melody = layNotes(written.map(({ round, note }) => {
        const { tick, ticks } = round.run.timeline.score.notes[note.index]!;
        return { from: tick, to: tick + ticks, name: scale.names[scale.midis.indexOf(note.midi)]! };
      }), this.#band.score.measures.length, BAR);
      this.#page = { notes, timeline: makeTimeline(compileScore({ ...song, melody }), 1), judged: "?", hidden: new Set(), results: new Map() };
    }
    const page = this.#page;
    const outcomes = written.map((w) => (w.sung ? undefined : w.round.run.results.get(w.note.index)));
    const judged = outcomes.map((o) => o?.outcome ?? "").join();
    if (page.judged !== judged) {
      page.judged = judged;
      page.results = new Map(outcomes.flatMap((o, i) => (o ? [[i, o] as const] : [])));
      const known = ({ sung, note, round: { exchange, call } }: Written): boolean => exchange.written || (sung && (!this.options.byEar || note === call[0]));
      page.hidden = new Set(written.flatMap((w, i) => (known(w) || outcomes[i] ? [] : [i])));
    }
    return page;
  }
}
