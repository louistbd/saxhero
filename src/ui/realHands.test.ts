import { describe, expect, it } from "vitest";
import type { Microphone, MicroSound } from "../audio/micro";
import { compileScore, type SongSource } from "../core/notation";
import { REALS, type RealId } from "../core/real";
import { MICRO_RATE as RATE, reed, type Blow } from "../core/sound.fixture";
import { songFor } from "../core/transpose";
import { saints } from "../songs/saints";
import { fakeAudio, type FakeAudio } from "./audio.fixture";
import { RealHands } from "./realHands";
import { Run } from "./run";

/** Quatre mesures, avec une note répétée et des croches. */
const song: SongSource = {
  ...saints, arrangement: undefined, horns: undefined, sections: [{ name: "Tout", from: 1, to: 4 }], preview: { from: 1, to: 2 },
  melody: "r:4 F4:4 A4:4 Bb4:4 | C5:2 C5:4 A4:4 | G4:8 A4:8 Bb4:8 A4:8 G4:4 F4:4 | F4:1", chords: "Ab | Ab | Eb7 | Ab",
};
/** Un micro qui rend tout ce que `sound` contient jusqu'à l'heure du moteur. */
function microphone(audio: FakeAudio, sound: () => Float32Array, start: number): Microphone & { open: boolean } {
  let given = 0;
  return {
    id: "essai", name: "Micro d'essai", rate: RATE, open: true, close() { this.open = false; },
    next(): MicroSound | undefined {
      const until = Math.floor((audio.now - start) * RATE), from = given;
      if (until <= from) return undefined;
      given = until;
      return { samples: sound().slice(from, until), at: start + from / RATE, cut: false };
    },
  };
}

/** Un musicien joue le morceau avec son instrument. `loop` : le tour complet du son, du haut-parleur jusqu'au jeu. `lost` : images où le navigateur date le son n'importe comment. */
function play(id: RealId, { loop, lag, cents = 0, lost = () => 0 }: { loop: number; lag: number; cents?: number; lost?: (image: number) => number }): Run {
  const audio = fakeAudio();
  let image = 0;
  audio.heardAt = (ms) => ms / 1000 - 0.04 - lost(image);
  const { player } = REALS[id];
  const score = compileScore(songFor(song, player.id, player.transposition));
  const run = new Run(score, audio, {
    mode: "jouer", speed: 1, autoBreath: false, fromMeasure: 1, toMeasure: 4, loop: false, metronome: false, demo: false, latency: 0, instrument: player, live: { lag },
  });
  let sound: Float32Array = new Float32Array(0);
  const start = audio.now;
  const hands = new RealHands(audio, microphone(audio, () => sound, start), { id, lag, cents: 0 }, (at) => run.input(at, hands.hands), () => {});
  hands.awaits = () => run.awaited;
  run.start();
  const zero = audio.bands[0]!.startAt;
  const blows: Blow[] = run.timeline.notes.map((n) => ({ midi: n.midi + player.transposition, from: zero + n.start + loop - start, to: zero + n.end + loop - start - 0.03 }));
  sound = reed(blows, { seconds: blows.at(-1)!.to + 3, cents });
  while (run.phase === "joue") {
    image++;
    audio.now += 1 / 60;
    hands.listen(audio.now * 1000);
    run.frame(audio.now * 1000);
  }
  return run;
}

/** L'écart de chaque note jouée avec sa place, en millisecondes. */
const gaps = (run: Run): number[] => run.take.sounds.filter((s) => s.breath).map((s) => Math.min(...run.timeline.notes.map((n) => Math.abs(s.at - n.start)))).map((gap) => Math.round(gap * 1000));

describe("jouer avec son vrai instrument", () => {
  it.each(["alto", "tenor", "baryton", "soprano", "trompette"] as const)("au %s, un musicien à l'heure a tout parfait", (id) => {
    // Le moteur connaît 40 ms de latence ; le reste du tour est ce que le réglage a mesuré.
    const run = play(id, { loop: 0.12, lag: 0.08 });
    expect(run.score.summary().counts).toEqual({ parfait: run.noteCount, bien: 0, juste: 0, raté: 0, couac: 0 });
    expect(Math.abs(run.score.summary().averageDelta)).toBeLessThan(0.02);
  });
  it("même avec un casque sans fil, et un instrument un peu bas", () => {
    const run = play("alto", { loop: 0.34, lag: 0.3, cents: -30 });
    expect(run.score.summary().counts.parfait).toBe(run.noteCount);
  });
  it("quand le navigateur se trompe d'heure en ouvrant le micro, les notes qui suivent restent à l'heure", () => {
    // Les premières images après l'ouverture : le son annoncé a 400 ms de retard, puis tout rentre dans l'ordre.
    const run = play("alto", { loop: 0.12, lag: 0.08, lost: (image) => (image <= 15 ? 0.4 : 0) });
    expect(gaps(run)).toHaveLength(run.noteCount);
    expect(Math.max(...gaps(run))).toBeLessThan(12);
  });
  it("une image sur dix mal datée ne décale rien non plus", () => {
    const run = play("alto", { loop: 0.12, lag: 0.08, lost: (image) => (image % 10 ? 0 : 0.3) });
    expect(gaps(run)).toHaveLength(run.noteCount);
    expect(Math.max(...gaps(run))).toBeLessThan(12);
  });
  it("mal réglé, il serait en retard", () => {
    const run = play("alto", { loop: 0.2, lag: 0.08 });
    expect(run.score.summary().averageDelta).toBeCloseTo(0.08, 1);
    expect(run.score.summary().counts.parfait).toBe(0);
  });
  it("prévient une seule fois quand le micro se débranche", () => {
    const audio = fakeAudio();
    const micro = microphone(audio, () => new Float32Array(RATE), audio.now);
    let lost = 0;
    const hands = new RealHands(audio, micro, { id: "alto", lag: 0, cents: 0 }, () => {}, () => { lost++; });
    hands.listen(0);
    expect(lost).toBe(0);
    micro.open = false;
    hands.listen(16);
    hands.listen(32);
    expect(lost).toBe(1);
  });
});
