import { describe, expect, it } from "vitest";
import type { AudioEngine, BandRequest } from "../audio/types";
import { primaryFingering } from "../core/fingerings";
import type { PlayerState } from "../core/judge";
import { compileScore } from "../core/notation";
import { saints } from "../songs/saints";
import { Run, type RunOptions } from "./run";

/** Faux moteur : une horloge qu'on avance à la main, avec 40 ms de latence de sortie. */
function fakeAudio(): AudioEngine & { now: number; bands: BandRequest[]; stopped: number; played: PlayerState[] } {
  const a = {
    now: 10, bands: [] as BandRequest[], stopped: 0, played: [] as PlayerState[],
    load: async () => {}, unlock: async () => {},
    clock: () => a.now,
    heard: () => a.now - 0.04,
    heardAt: (ms: number) => ms / 1000 - 0.04,
    shownAt: (ms: number) => ms / 1000 - 0.04,
    play: (s: PlayerState) => { const l = a.played.at(-1); if (l?.breath !== s.breath || l?.pitch !== s.pitch) a.played.push(s); },
    startBand: (r: BandRequest) => { a.bands.push(r); return { stop: () => { a.stopped++; } }; },
    click: () => {}, setVolumes: () => {}, setVoice: async () => {}, effect: () => {},
  };
  return a;
}
/** Un couplet fixe : ces tests ne changent pas quand on arrange les vrais morceaux. */
const score = compileScore({
  ...saints, arrangement: undefined, horns: undefined, sections: [{ name: "Couplet", from: 1, to: 16 }],
  melody: `r:4 F4:4 A4:4 Bb4:4 | C5:1 | r:4 F4:4 A4:4 Bb4:4 | C5:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 A4:2 | G4:1 |
    r:4 A4:4 A4:4 G4:4 | F4:2. F4:4 | A4:2 C5:4 C5:4 | C5:4 Bb4:2.~ |
    Bb4:4 r:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 G4:2 | F4:1`,
  chords: "Ab | Ab | Ab | Ab | Ab | Ab | Ab | Eb7 | Eb7 | Ab | Ab7 | Db | Db | Ab | Eb7 | Ab",
});
const options = (over: Partial<RunOptions> = {}): RunOptions => ({
  mode: "jouer", speed: 1, autoBreath: false, fromMeasure: 1, toMeasure: score.measures.length,
  loop: false, metronome: false, demo: false, latency: 0, ...over,
});

/** Joue tout seul, avec un décalage constant en secondes. */
function robot(run: Run, audio: ReturnType<typeof fakeAudio>, shift = 0, until = 400): void {
  let breath = 0;
  let played = -1;
  for (let i = 0; i < until * 100 && run.phase === "joue"; i++) {
    audio.now += 0.01;
    const t = audio.heard() - audio.bands.at(-1)!.startAt + run.timeline.seconds(audio.bands.at(-1)!.fromTick);
    const note = run.timeline.notes.findLast((n) => n.start + shift <= t + 1e-9);
    if (note && note.index !== played) {
      played = note.index;
      run.input(audio.now * 1000, { state: { breath: ++breath, pitch: note.midi }, keys: primaryFingering(note.midi) });
    }
    run.frame(audio.now * 1000);
  }
}

describe("une partie", () => {
  it("place le morceau après un décompte d'une mesure", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    expect(audio.bands[0]).toMatchObject({ fromTick: 0, countInBeats: 4 });
    expect(run.countdown).toBeGreaterThanOrEqual(4);
    expect(run.time).toBeLessThan(-1.8);
  });
  it("un joueur parfait a tout juste et 5 perles", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    let finished = false;
    run.onFinish = () => { finished = true; };
    run.start();
    robot(run, audio);
    expect(finished).toBe(true);
    const s = run.score.summary();
    expect(s.counts).toEqual({ parfait: score.notes.length, bien: 0, juste: 0, raté: 0, couac: 0 });
    expect(s.pearls).toBe(5);
    expect(Math.abs(s.averageDelta)).toBeLessThan(0.011);
  });
  it("retire la latence réglée par le joueur", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ latency: 0.09 }));
    run.start();
    robot(run, audio, 0.09);
    expect(run.score.summary().counts.parfait).toBe(score.notes.length);
  });
  it("montre les doigts de la note tenue, puis annonce la suivante", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    const long = run.timeline.notes[3]!; // le do tenu quatre temps
    let shown = -1;
    let changedAt = 0;
    for (let i = 0; i < 1000 && shown !== 4; i++) {
      const before = run.target;
      robot(run, audio, 0, 0.01);
      const note = run.timeline.notes.find((n) => Math.abs(n.start - run.time) < 0.006);
      if (note && !run.results.has(note.index)) {
        run.input(audio.now * 1000, { state: { breath: note.index + 1, pitch: note.midi }, keys: primaryFingering(note.midi) });
      }
      shown = run.target;
      if (before === 3 && shown === 4) changedAt = run.time;
    }
    expect(long.end - changedAt).toBeGreaterThan(0.4);
    expect(long.end - changedAt).toBeLessThan(0.5);
  });
  it("ne rien faire rate tout, sans couac", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    for (let i = 0; i < 4000 && run.phase === "joue"; i++) { audio.now += 0.02; run.frame(audio.now * 1000); }
    expect(run.phase).toBe("fini");
    expect(run.score.summary().counts).toMatchObject({ raté: score.notes.length, couac: 0 });
  });
  it("reprend au début de la mesure après une pause, sans rejuger", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    for (let i = 0; i < 600; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    const before = run.results.size;
    const at = run.time;
    run.pause();
    expect(audio.stopped).toBe(1);
    audio.now += 5;
    run.frame(audio.now * 1000);
    expect(run.time).toBe(at);
    run.resume();
    expect(audio.bands[1]!.fromTick).toBeGreaterThan(0);
    expect(run.time).toBeLessThan(at);
    for (let i = 0; i < 100; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(run.results.size).toBe(before);
  });
  it("juge jusqu'au bout un passage pris à la fin du morceau", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "entrainer", fromMeasure: 13, toMeasure: 16 }));
    run.start();
    robot(run, audio);
    expect(run.phase).toBe("fini");
    const s = run.score.summary();
    expect(s.counts.parfait).toBe(run.noteCount);
    expect(s.tenue).toBeGreaterThan(0.95);
  });
  it("tourne en boucle sur un passage", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "entrainer", loop: true, fromMeasure: 2, toMeasure: 3, speed: 0.5 }));
    run.start();
    for (let i = 0; i < 3000; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(run.laps).toBeGreaterThanOrEqual(1);
    expect(audio.bands.every((b) => b.fromTick === score.measures[1]!.tick)).toBe(true);
    expect(run.noteCount).toBe(4);
  });
  it("écoute les doigts déjà posés au retour d'une pause", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ autoBreath: true }));
    run.start();
    // Pause juste avant le la : les doigts étaient sur le fa.
    const [f, a] = [run.timeline.notes[0]!, run.timeline.notes[1]!];
    run.input(audio.now * 1000, { state: { breath: 0, pitch: f.midi }, keys: primaryFingering(f.midi) });
    while (run.time < a.start - 0.1) { audio.now += 0.01; run.frame(audio.now * 1000); }
    run.pause();
    run.resume();
    // Pendant le décompte, le joueur pose le la et ne bouge plus.
    run.input(audio.now * 1000, { state: { breath: 0, pitch: a.midi }, keys: primaryFingering(a.midi) });
    while (run.time < a.end) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(run.results.get(1)?.outcome).toBe("parfait");
  });
  it("ne crédite pas une tenue lâchée pendant la pause", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    const long = run.timeline.notes[3]!;
    while (run.time < long.start) { audio.now += 0.01; run.frame(audio.now * 1000); }
    run.input(audio.now * 1000, { state: { breath: 1, pitch: long.midi }, keys: primaryFingering(long.midi) });
    let held: number | undefined;
    run.onEvent = (e) => { if (e.type === "held") held = e.ratio; };
    while (run.time < long.start + 0.3) { audio.now += 0.01; run.frame(audio.now * 1000); }
    run.pause();
    run.input(audio.now * 1000, { state: { breath: 0, pitch: 73 }, keys: new Set() });
    run.resume();
    while (held === undefined) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(held).toBeLessThan(0.3);
    expect(run.score.summary().counts.couac).toBe(0);
  });
  it("en boucle, garde les doigts posés d'un tour à l'autre", () => {
    const audio = fakeAudio();
    // Le passage finit et recommence sur la même note.
    const run = new Run(score, audio, options({ mode: "entrainer", loop: true, fromMeasure: 2, toMeasure: 2, autoBreath: true }));
    run.start();
    run.input(audio.now * 1000, { state: { breath: 0, pitch: 72 }, keys: primaryFingering(72) });
    const outcomes: string[] = [];
    run.onEvent = (e) => { if (e.type === "hit" || e.type === "miss") outcomes.push(e.type); };
    while (run.laps < 3) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(outcomes).toEqual(["hit", "hit", "hit"]);
  });
});

describe("Apprendre", () => {
  it("attend la bonne note, puis finit", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "apprendre", autoBreath: true }));
    run.start();
    for (let i = 0; i < 300; i++) { audio.now += 0.02; run.frame(audio.now * 1000); }
    expect(run.next).toBe(0);
    for (let i = 0; i < 20000 && run.phase === "joue"; i++) {
      audio.now += 0.02;
      const note = run.timeline.notes[run.next];
      if (note) run.input(0, { state: { breath: 0, pitch: note.midi }, keys: primaryFingering(note.midi) });
      run.frame(audio.now * 1000);
    }
    expect(run.phase).toBe("fini");
    expect(run.results.size).toBe(score.notes.length);
    expect(audio.bands).toHaveLength(0);
  });
  it("s'arrête à la fin de la phrase demandée", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "apprendre", autoBreath: true, notes: { from: 4, to: 6 } }));
    run.start();
    expect(run.next).toBe(4);
    expect(run.passage).toEqual({ from: run.timeline.notes[4]!.start, to: run.timeline.notes[6]!.end });
    for (let i = 0; i < 2000 && run.phase === "joue"; i++) {
      audio.now += 0.02;
      const note = run.timeline.notes[run.next];
      if (note) run.input(0, { state: { breath: 0, pitch: note.midi }, keys: primaryFingering(note.midi) });
      run.frame(audio.now * 1000);
    }
    expect(run.phase).toBe("fini");
    expect([...run.results.keys()]).toEqual([4, 5, 6]);
  });
});
