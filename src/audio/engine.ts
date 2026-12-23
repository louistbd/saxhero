/** Version provisoire : un son de synthèse, pour jouer avant l'arrivée des vrais sons. */
import type { PlayerState } from "../core/judge";
import { TICKS } from "../core/notation";
import { writtenToConcert } from "../core/pitch";
import type { AudioEngine, BandHandle, BandRequest, Volumes } from "./types";

const frequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export function createAudioEngine(): AudioEngine {
  const ctx = new AudioContext({ latencyHint: "interactive" });
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const saxBus = ctx.createGain();
  const clickBus = ctx.createGain();
  saxBus.connect(master);
  clickBus.connect(master);

  const voice = ctx.createOscillator();
  voice.type = "sawtooth";
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 1800;
  const level = ctx.createGain();
  level.gain.value = 0;
  voice.connect(tone).connect(level).connect(saxBus);
  voice.start();
  let state: PlayerState = { breath: 0, pitch: 0 };

  const heardAt = (ms: number): number => {
    const stamp = ctx.getOutputTimestamp();
    if (stamp.contextTime && stamp.performanceTime) return stamp.contextTime + (ms - stamp.performanceTime) / 1000;
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) + (ms - performance.now()) / 1000;
  };
  const click = (at: number, accent: boolean, out: AudioNode = clickBus): void => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 1600 : 1100;
    g.gain.setValueAtTime(0.4, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 0.06);
  };

  return {
    load: async (onProgress) => onProgress?.(1),
    unlock: () => ctx.resume(),
    clock: () => ctx.currentTime,
    heard: () => heardAt(performance.now()),
    heardAt,
    play(next) {
      if (next.breath === state.breath && next.pitch === state.pitch) return;
      const t = ctx.currentTime;
      if (next.breath) voice.frequency.setValueAtTime(frequency(writtenToConcert(next.pitch)), t);
      level.gain.cancelScheduledValues(t);
      if (next.breath !== state.breath) level.gain.setTargetAtTime(0, t, 0.004);
      if (next.breath) level.gain.setTargetAtTime(0.18, t + 0.008, 0.01);
      state = next;
    },
    startBand(r: BandRequest): BandHandle {
      const out = ctx.createGain();
      out.connect(clickBus);
      const beat = (TICKS * 4) / r.timeline.score.song.beatUnit;
      const zero = r.startAt - r.timeline.seconds(r.fromTick);
      for (let i = r.countInBeats; i > 0; i--) click(zero + r.timeline.seconds(r.fromTick - i * beat), i === r.countInBeats, out);
      for (let t = r.fromTick; t < r.toTick; t += beat) click(zero + r.timeline.seconds(t), false, out);
      return { stop: () => out.disconnect() };
    },
    click: (at, accent) => click(at, accent),
    setVolumes(v: Volumes) {
      saxBus.gain.value = v.sax;
      clickBus.gain.value = v.clicks;
    },
  };
}
