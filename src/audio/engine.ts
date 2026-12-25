/** Le son du jeu dans le navigateur. Tout est daté par l'horloge du contexte audio. */
import { publicFile } from "../files";
import { TICKS } from "../core/notation";
import type { TakeSound } from "../core/take";
import { arrange } from "./band";
import { heardTime, SteadyClock } from "./clock";
import { modelNotes, Studio } from "./studio";
import { VOICES } from "./timbre";
import type { AudioEngine, BandHandle, BandRequest } from "./types";
import { wav } from "./wav";

/** On programme d'avance : un ralentissement de l'écran plus court que ça ne s'entend pas. */
const AHEAD = 1.2;
const PERIOD_MS = 120;

interface Planned {
  readonly at: number;
  play(at: number): AudioBufferSourceNode | undefined;
}

/** Tout ce qu'une reprise doit jouer, daté en secondes du contexte et trié. */
export function planBand(studio: Studio, r: BandRequest, out: ReturnType<Studio["openBand"]>): Planned[] {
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

/** Tout ce que rejoue une prise, daté en secondes du contexte. */
export function planTake(studio: Studio, sounds: readonly TakeSound[], zero: number, out: AudioNode): Planned[] {
  const line = studio.openLine(out);
  return sounds.map((s) => ({ at: zero + s.at, play: (at) => studio.perform(line, s, at) }));
}

/** Niveau de la plus forte valeur du fichier : aussi fort que possible, sans saturer. */
const PEAK = 0.89;
/** Le fichier se calcule par tranches de ce temps. */
const STEP = 1;
/** Le fichier s'éteint doucement sur ce temps. */
const FADE = 1.2;

/** Va chercher un fichier de `public/sons`. */
async function readSound(file: string): Promise<ArrayBuffer> {
  const response = await fetch(publicFile(`sons/${file}`));
  if (!response.ok) throw new Error(`Son introuvable : ${file}`);
  return response.arrayBuffer();
}

export function createAudioEngine(): AudioEngine {
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const studio = new Studio(ctx);
  let loading: Promise<void> | undefined;
  /** Dernière voix demandée : une demande plus ancienne, encore en chargement, s'efface. */
  let wanted: string | undefined;

  const steady = new SteadyClock();
  const latency = (): number => ctx.outputLatency || ctx.baseLatency || 0;
  const heardAt = (ms: number): number => {
    // À l'arrêt, l'heure du contexte ne bouge plus : la sienne non plus.
    if (ctx.state !== "running") return ctx.currentTime - latency();
    return heardTime({ currentTime: ctx.currentTime, latency: latency(), now: performance.now(), stamp: ctx.getOutputTimestamp?.() }, ms);
  };

  /** Joue un plan au fil du temps, par sa propre sortie : l'arrêter n'arrête que lui. */
  function start(planned: (out: ReturnType<Studio["openBand"]>) => Planned[]): BandHandle {
    const out = studio.openBand();
    const plan = planned(out);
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
        next = plan.length;
        out.close();
        for (const source of live) source.stop(ctx.currentTime + 0.02);
      },
    };
  }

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
    shownAt: (ms) => steady.at(heardAt(ms), ms),
    play: (state) => studio.play(state),
    async setVoice(id) {
      const voice = Object.values(VOICES).flat().find((v) => v.id === id);
      if (!voice) return;
      wanted = id;
      studio.useInstrument(voice.instrument);
      if (loading) await studio.loadVoice(voice, readSound);
      if (wanted === id) studio.useVoice(voice);
    },
    effect: (name) => studio.effect(name),
    startBand: (request) => start((out) => planBand(studio, request, out)),
    startTake: (sounds, zero) => start((out) => planTake(studio, sounds, zero, out.model)),
    async recordTake({ bands, sounds, zero, seconds }, onProgress) {
      const offline = new OfflineAudioContext(2, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
      const fade = offline.createGain();
      fade.gain.setValueAtTime(1, Math.max(0, seconds - FADE));
      fade.gain.linearRampToValueAtTime(0, seconds);
      fade.connect(offline.destination);
      const twin = studio.twin(offline, fade);
      const plan = [...bands.flatMap((r) => planBand(twin, r, twin.openBand())), ...planTake(twin, sounds, zero, twin.openBand().model)]
        .filter((p) => p.at < seconds).sort((a, b) => a.at - b.at);
      let next = 0;
      const feed = (until: number): void => { while (next < plan.length && plan[next]!.at < until) { const p = plan[next++]!; p.play(Math.max(0, p.at)); } };
      // Tout programmer d'un coup ralentit beaucoup le calcul. Firefox ne sait pas s'arrêter en route.
      const stops = "suspend" in offline;
      if (stops) for (let t = STEP; t < seconds; t += STEP) void offline.suspend(t).then(() => {
        onProgress?.(t / seconds);
        feed(t + STEP + AHEAD);
        return offline.resume();
      });
      feed(stops ? STEP + AHEAD : Infinity);
      const sound = await offline.startRendering();
      return new Blob([wav([sound.getChannelData(0), sound.getChannelData(1)], sound.sampleRate, PEAK)], { type: "audio/wav" });
    },
    click: (at, accent) => void studio.click(at, accent),
    setVolumes: (v) => studio.setVolumes(v),
  };
}
