/** L'autre musicien du jeu libre : il écoute le joueur, et lui répond dès qu'il se tait. */
import type { AudioEngine, BandHandle } from "../audio/types";
import { answerTo, GAP, patience, phraseOf, sung, type Ground, type Said } from "../core/reply";
import { soundsBetween, type TakeSound } from "../core/take";

/** Ce qu'il a joué, en secondes depuis le premier temps de l'orchestre. */
export interface Answer {
  readonly voice: string;
  readonly sounds: readonly TakeSound[];
}
export interface Dialogue {
  /** Toutes ses réponses depuis que l'orchestre est parti. La liste se tient à jour toute seule. */
  readonly history: readonly Answer[];
  /** Il a la parole. */
  readonly talking: boolean;
  /** La note qu'on entend de lui en ce moment, écrite pour le joueur. */
  readonly note: number | undefined;
  /** Il écoute et répond. Éteint, il se tait tout de suite. */
  on: boolean;
  /** L'orchestre part. */
  begin(ground: Ground): void;
  /** L'orchestre s'arrête, lui aussi. */
  stop(): void;
  /** Ce que le joueur a joué jusqu'ici n'attend pas de réponse. */
  skip(): void;
  /** À appeler à chaque image, avec tout ce que le joueur a joué. */
  frame(sounds: readonly TakeSound[]): void;
}

/** Interrompu, il s'arrête juste avant d'attaquer sa note suivante, en secondes : plus de deux images d'écran. */
const CUT = 0.05;
/** Au micro, sans casque, ses notes reviennent un peu après par la pièce. */
const ROOM = 0.3;

interface Options {
  /** Secondes depuis le premier temps de l'orchestre, pour une heure du contexte. */
  since(heard: number): number;
  /** L'instant où en est le joueur, dans le même compte. */
  now(): number;
  readonly voice: string;
  /** Le joueur joue d'un vrai instrument : le micro peut entendre l'autre musicien. */
  readonly live: boolean;
  readonly random?: () => number;
}

export function createDialogue(audio: Pick<AudioEngine, "clock" | "heard" | "startTake">, { since, now, voice, live, random = Math.random }: Options): Dialogue {
  type Spoken = { -readonly [K in keyof Answer]: Answer[K] };
  /** Son tour de parole. `from` : où commençait la phrase du joueur. `cut` : interrompu, il se tait à cet instant. */
  interface Turn { readonly answer: Spoken; readonly handle: BandHandle; readonly start: number; end: number; cut?: number; readonly from: number }
  let on = true;
  let ground: Ground | undefined;
  let history: Spoken[] = [];
  let turn: Turn | undefined;
  /** Sa dernière réponse, pour ne pas la refaire. */
  let before: Said = [];
  /** Ce que le joueur a commencé avant a déjà eu sa réponse. */
  let from = -Infinity;

  const heard = (): number => since(audio.heard());
  const clock = (): number => since(audio.clock());

  /** Le joueur reprend la parole. */
  function giveWay(mine: Turn): void {
    if (clock() < mine.start) {
      // Il n'avait encore rien dit : la phrase du joueur continue.
      mine.handle.stop();
      history.splice(history.indexOf(mine.answer), 1);
      from = mine.from;
      turn = undefined;
      return;
    }
    const next = mine.answer.sounds.find((s) => s.breath && s.at > clock() + CUT);
    if (!next) return;
    mine.end = mine.cut = next.at - CUT;
    mine.answer.sounds = soundsBetween(mine.answer.sounds, -Infinity, mine.cut);
  }

  /** `quiet` : depuis quand le joueur se tait. */
  function answer(ground: Ground, sounds: readonly TakeSound[], quiet: number, at: number): void {
    const said = phraseOf(sounds, from, at, ground);
    const asked = from;
    from = at;
    if (!said.length) return;
    before = answerTo(said, Math.max(clock(), quiet + (GAP * 60) / ground.bpm), ground, random, before);
    const spoken: Spoken = { voice, sounds: sung(before, ground) };
    const [start, end] = [spoken.sounds[0]!.at, spoken.sounds.at(-1)!.at];
    history.push(spoken);
    turn = { answer: spoken, start, end, from: asked, handle: audio.startTake({ sounds: spoken.sounds, zero: audio.clock() - clock(), voice, beside: true }) };
    if (live) from = end + ROOM;
  }

  function hush(): void {
    if (turn && turn.end > heard()) {
      turn.handle.stop();
      turn.answer.sounds = soundsBetween(turn.answer.sounds, -Infinity, heard());
    }
    turn = undefined;
  }

  return {
    get on() { return on; },
    set on(next) {
      if (next === on) return;
      on = next;
      hush();
      // Ce qui s'est joué sans lui n'attend pas de réponse.
      from = now();
    },
    get history() { return history; },
    get talking() { const at = heard(); return !!turn && at >= turn.start && at < turn.end; },
    get note() {
      const at = heard();
      const sound = turn && at < turn.end ? turn.answer.sounds.findLast((s) => s.at <= at) : undefined;
      return sound?.breath ? sound.pitch : undefined;
    },
    begin(next) {
      turn?.handle.stop();
      ground = next;
      history = [];
      before = [];
      from = -Infinity;
      turn = undefined;
    },
    stop() {
      hush();
      ground = undefined;
    },
    skip() { from = now(); },
    frame(sounds) {
      if (!ground || !on) return;
      const at = now();
      const last = sounds.at(-1);
      if (turn && turn.cut === undefined && !live && last?.breath && last.at >= from) giveWay(turn);
      if (turn?.cut !== undefined && clock() >= turn.cut) turn.handle.stop();
      if (last && !last.breath && last.at >= from && at - last.at >= patience(ground.bpm)) answer(ground, sounds, last.at, at);
    },
  };
}
