/** Les riffs du joueur, au jeu libre : l'orchestre les reprend en boucle, derrière lui. */
import type { AudioEngine, BandHandle } from "../audio/types";
import { riffSounds, type Riff } from "../core/riff";

/** De gauche à droite, chacun sa place. Le joueur reste au milieu. */
const PLACES = [-0.35, 0.35, -0.65, 0.65];
/** Une petite section : au-delà, on ne s'entend plus. */
export const MOST = PLACES.length;
/** Ce qu'on prépare d'un coup, et combien de temps avant d'en avoir besoin, en secondes. */
const [CHUNK, AHEAD] = [30, 1.2];
/** Le temps de programmer les premiers sons. */
const LEAD = 0.05;

/** Un riff qui tourne, ou qui a tourné. Les instants sont en secondes depuis le premier temps de l'orchestre. */
export interface Layer {
  readonly riff: Riff;
  /** Le son avec lequel il a été joué. */
  readonly voice: string;
  readonly behind: number;
  readonly from: number;
  readonly to: number;
}
export interface Riffs {
  /** Ceux qui tournent, du premier au dernier venu. */
  readonly layers: readonly Layer[];
  /** Tous ceux qui ont tourné depuis que l'orchestre est parti. La liste se tient à jour toute seule. */
  readonly history: readonly Layer[];
  /** Il entre tout de suite, à sa place dans la mesure. S'il en tourne déjà quatre, rien. */
  add(riff: Riff, voice: string): void;
  /** Le dernier venu s'en va. */
  remove(): void;
  /** L'orchestre s'arrête, eux aussi. */
  stop(): void;
  /** L'orchestre repart : ils reviennent avec lui, dès son premier temps. */
  restart(): void;
  clear(): void;
  /** À appeler à chaque image : prépare la suite. */
  frame(): void;
}

/** `since` : secondes depuis le premier temps de l'orchestre, pour une heure du contexte. Il joue déjà quand on ajoute un riff. */
export function createRiffs(audio: Pick<AudioEngine, "clock" | "startTake">, since: (heard: number) => number): Riffs {
  type Running = { -readonly [K in keyof Layer]: Layer[K] } & { until: number; handles: BandHandle[] };
  let running: Running[] = [];
  let history: Running[] = [];
  let silent = false;

  const hush = (layer: Running): void => {
    for (const handle of layer.handles) handle.stop();
    layer.handles = [];
  };
  function prepare(layer: Running): void {
    const clock = audio.clock();
    const now = since(clock);
    if (now < layer.until - AHEAD) return;
    const { riff, voice, behind, handles } = layer;
    const from = Math.max(layer.until, now + LEAD);
    // Jusqu'au début d'un tour : aucune note n'est coupée en deux.
    layer.until = riff.start + Math.ceil((from + CHUNK - riff.start) / riff.period) * riff.period;
    handles.push(audio.startTake({ sounds: riffSounds(riff, from, layer.until), zero: clock - now, voice, behind }));
    // Ce qu'il jouait deux fois plus tôt ne résonne plus.
    if (handles.length > 2) handles.shift()!.stop();
  }

  return {
    get layers() { return running; },
    get history() { return history; },
    add(riff, voice) {
      const behind = PLACES.find((place) => running.every((l) => l.behind !== place));
      if (behind === undefined) return;
      const from = since(audio.clock());
      const layer: Running = { riff, voice, behind, from, to: Infinity, until: from, handles: [] };
      running.push(layer);
      history.push(layer);
      prepare(layer);
    },
    remove() {
      const last = running.pop();
      // Pendant la réécoute, plus rien ne tourne : ce qui est enregistré ne change pas.
      if (!last || silent) return;
      last.to = since(audio.clock());
      hush(last);
    },
    stop() {
      silent = true;
      running.forEach(hush);
    },
    restart() {
      silent = false;
      running = running.map((l) => ({ ...l, from: 0, until: 0, handles: [] }));
      history = [...running];
    },
    clear() {
      running.forEach(hush);
      running = [];
      history = [];
    },
    frame() { if (!silent) running.forEach(prepare); },
  };
}
