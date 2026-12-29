/** Le son du jeu dans le navigateur. Tout est daté par l'horloge du contexte audio. */
import { publicFile } from "../files";
import { filterFor } from "../core/hush";
import { compileScore, makeTimeline, TICKS, type Timeline } from "../core/notation";
import { sideAt, type Place } from "../core/places";
import { accompany, arrange } from "./band";
import { heardTime, SteadyClock } from "./clock";
import { listMicrophones, openMicrophone } from "./micro";
import { cueOf, type Cue } from "./music";
import { Stretcher } from "./stretch";
import { modelNotes, Studio } from "./studio";
import { VOICES, type SaxVoice } from "./timbre";
import { WaitingBand, type Touch } from "./waiting";
import type { AudioEngine, BandHandle, BandRequest, Recording, TakeRequest } from "./types";
import { PEAK, wav } from "./wav";

/** On programme d'avance : un ralentissement de l'écran plus court que ça ne s'entend pas. */
const AHEAD = 1.2;
const PERIOD_MS = 120;

interface Planned {
  readonly at: number;
  /** En retard, il se joue quand même : il sait rattraper le temps perdu. */
  readonly late?: true;
  play(at: number): AudioBufferSourceNode | undefined;
}

/** Au ralenti, la musique du joueur se calcule par tranches de ce temps. */
const SLICE = 0.5;
/** Deux tranches se croisent sur ces quelques échantillons : le raccord ne claque jamais. */
const SEAM = 64;

/** Quand un soliste prend le relais d'un autre, on passe d'un filtre à l'autre en ce temps. */
const RELAY = 0.06;

/** Baisse le soliste d'un disque : un filtre par place où il se tient, ouvert quand c'est son tour. Leur retard se rattrape en partant plus tôt. */
function hush(ctx: BaseAudioContext, places: readonly Place[], cue: Cue, out: AudioNode): { readonly input: AudioNode; readonly lag: number } {
  const input = ctx.createGain();
  const sides = [...new Set(places.map((p) => p.side))];
  const filters = sides.map((side) => filterFor(side, ctx.sampleRate));
  const { lag } = filters[0]!;
  filters.forEach(({ paths }, i) => {
    const filter = ctx.createConvolver();
    filter.normalize = false;
    const response = ctx.createBuffer(paths.length, paths[0].length, ctx.sampleRate);
    paths.forEach((path, k) => response.copyToChannel(path as Float32Array<ArrayBuffer>, k));
    filter.buffer = response;
    const door = ctx.createGain();
    let open = sideAt(places, cue.from) === sides[i];
    door.gain.value = Number(open);
    for (const { from, side } of places) {
      if (from <= cue.from || (side === sides[i]) === open) continue;
      const at = cue.at - lag + (from - cue.from) / cue.pace;
      door.gain.setValueAtTime(Number(open), Math.max(0, at - RELAY / 2));
      open = !open;
      door.gain.linearRampToValueAtTime(Number(open), at + RELAY / 2);
    }
    input.connect(door);
    door.connect(filter);
    filter.connect(out);
  });
  return { input, lag };
}

/** La musique du joueur, à la place de l'orchestre : d'un trait à sa vitesse, tranche par tranche au ralenti. */
function planMusic(studio: Studio, r: BandRequest, out: AudioNode): Planned[] {
  const { score, speed } = r.timeline;
  const { id, hush: lower, ...recording } = score.song.recording!;
  if (studio.music?.id !== id) return [];
  const { ctx, music: { sound } } = studio;
  const cue = cueOf(r.timeline, r);
  const shape = ctx.createGain();
  const quiet = score.song.hush && lower;
  const gain = quiet ? quiet.gain : recording.gain;
  const { input, lag } = quiet ? hush(ctx, quiet.places, cue, shape) : { input: shape, lag: 0 };
  const start = cue.at - lag;
  const fade = Math.max(cue.full, cue.fade);
  shape.gain.value = 0;
  shape.gain.setValueAtTime(0, cue.at);
  shape.gain.linearRampToValueAtTime(gain, cue.full);
  shape.gain.setValueAtTime(gain, fade);
  shape.gain.linearRampToValueAtTime(0, Math.max(fade + 0.01, cue.end));
  shape.connect(out);
  if (speed === 1)
    return [{ at: start, late: true, play: (at) => studio.playSound(sound, at, input, { from: cue.from + (at - start) * cue.pace, rate: cue.pitch, end: cue.end + 0.05 }) }];

  const rate = sound.sampleRate;
  const slice = Math.round(SLICE * rate);
  // Les tranches partent sur des échantillons entiers, pour se suivre sans un trou.
  const first = Math.ceil(start * rate);
  const sides = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
  const slow = new Stretcher(sides, rate, { ...cue, from: cue.from + (first / rate - start) * cue.pace });
  const seconds = Math.min(cue.end - cue.at, (sound.duration - cue.from) / cue.pace);
  return Array.from({ length: Math.max(0, Math.ceil(seconds / SLICE)) }, (_, k) => ({
    at: (first + k * slice) / rate,
    play: (at) => {
      const part = ctx.createBuffer(sides.length, slice + SEAM, rate);
      slow.read(k * slice, slice + SEAM).forEach((side, i) => {
        for (let j = 0; j < SEAM; j++) {
          if (k > 0) side[j]! *= j / SEAM;
          side[slice + j]! *= 1 - j / SEAM;
        }
        part.copyToChannel(side, i);
      });
      return studio.playSound(part, at, input);
    },
  }));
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
  if (score.song.recording) plan.push(...planMusic(studio, r, out.music));
  else for (const e of arrange(score)) {
    if (!inside(e.tick) || (r.part && e.part !== r.part)) continue;
    const start = when(e.tick) + e.delay;
    const seconds = e.part === "drums" ? 0 : Math.max(0.05, Math.min(until, when(e.tick + e.ticks)) - start);
    plan.push({ at: start, play: (at) => studio.playBand(e, at, seconds, out.band) });
  }
  const play = (notes: ReturnType<typeof modelNotes>, to: AudioNode, partner?: SaxVoice): void => {
    for (const n of notes) {
      if (!inside(n.tick)) continue;
      const seconds = Math.min(until, zero + n.end) - (zero + n.start);
      plan.push({ at: zero + n.start, play: (at) => studio.playModel(n.midi, at, seconds, n.attack, to, partner) });
    }
  };
  if (r.melody) play(modelNotes(timeline), out.wind());
  const duet = r.part ? undefined : partnerOf(timeline);
  if (duet) play(duet.notes, out.wind(duet.partner, PARTNER_PAN), duet.partner);
  return plan.sort((a, b) => a.at - b.at);
}

/** En duo, l'autre musicien se tient à droite du joueur. */
const PARTNER_PAN = 0.35;
/** Le temps qu'une note peut durer, au plus, pendant que l'orchestre attend. Le piano et la basse s'éteignent avant, d'eux-mêmes. */
const LONGEST = 6;

/** Sans la batterie, le piano et la basse jouent un peu plus fort. */
const ALONE = 1.5;

/** Ce que joue l'orchestre qui attend : l'accompagnement léger et, en duo, l'air de l'autre musicien. */
export function touchesOf(studio: Studio, timeline: Timeline, out: ReturnType<Studio["openBand"]>): Touch[] {
  const { score } = timeline;
  const touches = accompany(score).map((e): Touch => ({
    start: timeline.seconds(e.tick), end: timeline.seconds(e.tick + e.ticks), delay: e.delay, who: e.part, into: out.band,
    play: (at, to) => studio.playBand({ ...e, gain: e.gain * ALONE }, at, LONGEST, to),
  }));
  const duet = partnerOf(timeline);
  if (!duet) return touches;
  const into = out.wind(duet.partner, PARTNER_PAN);
  return [...touches, ...duet.notes.map((n): Touch => ({ ...n, delay: 0, into, play: (at, to) => studio.playModel(n.midi, at, LONGEST, n.attack, to, duet.partner) }))];
}
/** En duo, l'air est toujours là : c'est l'autre musicien qui le joue. */
function partnerOf({ score, speed }: Timeline): { readonly partner: SaxVoice; readonly notes: ReturnType<typeof modelNotes> } | undefined {
  const { lead } = score.song;
  const partner = voiceOf(lead?.voice);
  return lead && partner && { partner, notes: withinReach(modelNotes(makeTimeline(compileScore({ ...score.song, melody: lead.melody }), speed)), partner) };
}
/** Un son enregistré se joue bien jusqu'à trois demi-tons plus bas ou plus haut. */
const STRETCH = 3;
/** Le même air, à l'octave où l'instrument a le moins de notes hors de sa portée. */
function withinReach<T extends { readonly midi: number }>(notes: readonly T[], { sounds }: SaxVoice): T[] {
  const midis = sounds.map((s) => s.midi);
  const [low, high] = [Math.min(...midis) - STRETCH, Math.max(...midis) + STRETCH];
  const lost = (by: number): number => notes.filter(({ midi }) => midi + by < low || midi + by > high).length;
  const up = [0, 12, -12].reduce((best, by) => (lost(by) < lost(best) ? by : best));
  return notes.map((n) => ({ ...n, midi: n.midi + up }));
}

const voiceOf = (id: string | undefined): SaxVoice | undefined => Object.values(VOICES).flat().find((v) => v.id === id);

/** Un musicien derrière le joueur : assez fort pour qu'on suive ses notes, assez bas pour lui laisser la place. */
const BEHIND = 0.55;
/** La place de celui qui joue une prise. */
const windOf = (out: ReturnType<Studio["openBand"]>, { voice, behind }: TakeRequest): AudioNode => out.wind(voiceOf(voice), behind, behind === undefined ? 1 : BEHIND);

/** Tout ce que rejoue une prise, daté en secondes du contexte. */
function planTake(studio: Studio, { sounds, zero, voice }: TakeRequest, out: AudioNode): Planned[] {
  const line = studio.openLine(out, voiceOf(voice));
  return sounds.map((s) => ({ at: zero + s.at, play: (at) => studio.perform(line, s, at) }));
}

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
        if (p.at < now - 0.03 && !p.late) continue; // trop tard : mieux vaut un trou qu'un paquet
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

  /** Le même studio, dans un contexte qui calcule au lieu de jouer. */
  async function render({ bands, takes, effects = [], seconds }: Recording, rate: number, onProgress?: (ratio: number) => void): Promise<Float32Array<ArrayBuffer>[]> {
    const offline = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
    const fade = offline.createGain();
    fade.gain.setValueAtTime(1, Math.max(0, seconds - FADE));
    fade.gain.linearRampToValueAtTime(0, seconds);
    fade.connect(offline.destination);
    const twin = studio.twin(offline, fade);
    const plan = [...bands.flatMap((r) => planBand(twin, r, twin.openBand())), ...takes.flatMap((t) => planTake(twin, t, windOf(twin.openBand(), t))),
      ...effects.map(({ name, at }): Planned => ({ at, play: (when) => twin.effect(name, when) }))]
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
    return [0, 1].map((side) => sound.getChannelData(side));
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
    get music() { return studio.music?.id; },
    async openMusic(id, bytes) {
      // L'ancienne s'en va d'abord : deux musiques décodées, c'est beaucoup.
      studio.music = undefined;
      const sound = await ctx.decodeAudioData(bytes);
      studio.music = { id, sound };
    },
    async setVoice(id) {
      const voice = voiceOf(id);
      if (!voice) return;
      wanted = id;
      studio.useInstrument(voice.instrument);
      if (loading) await studio.loadVoice(voice, readSound);
      if (wanted === id) studio.useVoice(voice);
    },
    async loadVoice(id) {
      const voice = voiceOf(id);
      if (voice) await studio.loadVoice(voice, readSound);
    },
    effect: (name) => studio.effect(name),
    startBand: (request) => start((out) => planBand(studio, request, out)),
    waitingBand(timeline) {
      const out = studio.openBand();
      const band = new WaitingBand(ctx, touchesOf(studio, timeline, out));
      const timer = setInterval(() => band.feed(), PERIOD_MS);
      return {
        go: (from, to, pace) => band.go(from, to, pace),
        stop(ringing) {
          clearInterval(timer);
          band.stop(ringing);
          if (!ringing) out.close();
        },
      };
    },
    startTake: (take) => start((out) => planTake(studio, take, windOf(out, take))),
    render,
    recordTake: async (o, onProgress) => new Blob([wav(await render(o, ctx.sampleRate, onProgress), ctx.sampleRate, PEAK)], { type: "audio/wav" }),
    openMicrophone: (id) => openMicrophone(ctx, id),
    microphones: listMicrophones,
    setReal: (transposition) => studio.useReal(transposition),
    click: (at, accent) => void studio.click(at, accent),
    setVolumes: (v) => studio.setVolumes(v),
  };
}
