/** Le son du jeu dans le navigateur. Tout est daté par l'horloge du contexte audio. */
import { publicFile } from "../files";
import { TICKS } from "../core/notation";
import { arrange } from "./band";
import { heardTime } from "./clock";
import { modelNotes, Studio } from "./studio";
import type { AudioEngine, BandHandle, BandRequest } from "./types";

/** On programme d'avance : un ralentissement de l'écran plus court que ça ne s'entend pas. */
const AHEAD = 1.2;
const PERIOD_MS = 120;

interface Planned {
  readonly at: number;
  play(at: number): AudioBufferSourceNode | undefined;
}

/** Tout ce qu'une reprise doit jouer, daté en secondes du contexte et trié. `part` isole un instrument (mesures). */
export function planBand(studio: Studio, r: BandRequest & { readonly part?: string }, out: ReturnType<Studio["openBand"]>): Planned[] {
  const { timeline, fromTick, toTick } = r;
  const { score } = timeline;
  const zero = r.startAt - timeline.seconds(fromTick);
  const when = (tick: number): number => zero + timeline.seconds(tick);
  const beat = (TICKS * 4) / score.song.beatUnit;
  const inside = (tick: number): boolean => tick >= fromTick && tick < toTick;
  // Fin de passage au milieu du morceau : rien ne dépasse, la boucle repart propre.
  const until = toTick < score.ticks ? when(toTick) : Infinity;
  const plan: Planned[] = [];

  for (let i = r.countInBeats; i > 0; i--)
    plan.push({ at: when(fromTick - i * beat), play: (at) => studio.click(at, (r.countInBeats - i) % score.song.beats === 0, out.clicks) });
  if (r.metronome)
    for (let tick = Math.ceil(fromTick / beat) * beat; tick < toTick; tick += beat)
      plan.push({ at: when(tick), play: (at) => studio.click(at, tick % score.measures[0]!.ticks === 0, out.clicks) });
  for (const e of arrange(score)) {
    if (!inside(e.tick) || (r.part && e.part !== r.part)) continue;
    const start = when(e.tick) + e.delay;
    const seconds = e.part === "drums" ? 0 : Math.max(0.05, Math.min(until, when(e.tick + e.ticks)) - start);
    plan.push({ at: start, play: (at) => studio.playBand(e, at, seconds, out.band) });
  }
  if (r.melody)
    for (const n of modelNotes(timeline)) {
      if (!inside(n.tick)) continue;
      const seconds = Math.min(until, zero + n.end) - (zero + n.start);
      plan.push({ at: zero + n.start, play: (at) => studio.playModel(n.midi, at, seconds, n.attack, out.model) });
    }
  return plan.sort((a, b) => a.at - b.at);
}

/** Va chercher un fichier de `public/sons`. */
async function readSound(file: string): Promise<ArrayBuffer> {
  const response = await fetch(publicFile(`sons/${file}`));
  if (!response.ok) throw new Error(`Son introuvable : ${file}`);
  return response.arrayBuffer();
}

/** Marge autour des notes écrites : jouer un peu tôt ou un peu tard ne rend pas le son sourd. */
const TOLERANCE = 0.25;

/** Notes attendues pendant une reprise. Loin de toute note écrite, le joueur est libre. */
export function expectedNotes(r: Pick<BandRequest, "timeline" | "fromTick" | "startAt">): (written: number, at: number) => boolean {
  const { timeline } = r;
  const zero = r.startAt - timeline.seconds(r.fromTick);
  const notes = timeline.score.notes.map((n, i) => ({ midi: n.midi, start: timeline.notes[i]!.start - TOLERANCE, end: timeline.notes[i]!.end + TOLERANCE }));
  return (written, at) => {
    const near = notes.filter((n) => at - zero >= n.start && at - zero < n.end);
    return near.length === 0 || near.some((n) => n.midi === written);
  };
}

export function createAudioEngine(): AudioEngine {
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const studio = new Studio(ctx);
  let loading: Promise<void> | undefined;

  const latency = (): number => ctx.outputLatency || ctx.baseLatency || 0;
  const heardAt = (ms: number): number => {
    // À l'arrêt, l'heure du contexte ne bouge plus : la sienne non plus.
    if (ctx.state !== "running") return ctx.currentTime - latency();
    return heardTime({ currentTime: ctx.currentTime, latency: latency(), now: performance.now(), stamp: ctx.getOutputTimestamp?.() }, ms);
  };

  return {
    load(onProgress) {
      loading ??= studio
        .load(readSound, onProgress)
        .catch((error: unknown) => {
          loading = undefined; // on pourra réessayer
          throw error;
        });
      return loading.then(() => onProgress?.(1));
    },
    unlock: () => ctx.resume(),
    clock: () => ctx.currentTime,
    heard: () => heardAt(performance.now()),
    heardAt,
    play: (state) => studio.play(state),
    startBand(request): BandHandle {
      const out = studio.openBand();
      const plan = planBand(studio, request, out);
      const expects = expectedNotes(request);
      studio.expect(expects);
      const live = new Set<AudioBufferSourceNode>();
      let next = 0;
      let timer: ReturnType<typeof setInterval> | undefined;
      // La minuterie ne fait que remplir l'avance ; l'heure de chaque son vient du contexte audio.
      const feed = (): void => {
        const now = ctx.currentTime;
        while (next < plan.length && plan[next]!.at < now + AHEAD) {
          const p = plan[next++]!;
          if (p.at < now - 0.03) continue; // trop tard : mieux vaut un trou qu'un paquet
          const source = p.play(Math.max(p.at, now));
          if (!source) continue;
          live.add(source);
          source.addEventListener("ended", () => live.delete(source));
        }
        if (next >= plan.length) clearInterval(timer);
      };
      timer = setInterval(feed, PERIOD_MS);
      feed();
      return {
        stop() {
          clearInterval(timer);
          studio.release(expects);
          next = plan.length;
          out.close();
          for (const source of live) source.stop(ctx.currentTime + 0.02);
        },
      };
    },
    click: (at, accent) => void studio.click(at, accent),
    setVolumes: (v) => studio.setVolumes(v),
  };
}
