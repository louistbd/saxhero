import { describe, expect, it } from "vitest";
import type { JudgeEvent } from "../core/judge";
import { compileScore, type SongSource } from "../core/notation";
import { saints } from "../songs/saints";
import { fakeAudio, type FakeAudio } from "./audio.fixture";
import { FILM, project } from "./film";
import { robot } from "./robot.fixture";
import { Run } from "./run";
import { SoloRun } from "./soloRun";

const song: SongSource = {
  ...saints, arrangement: undefined, horns: undefined, sections: [{ name: "Couplet", from: 1, to: 4 }],
  melody: "r:4 F4:4 A4:4 Bb4:4 | C5:1 | C5:4 A4:4 F4:2 | G4:1", chords: "Ab | Ab | Db | Ab",
};
const score = compileScore(song);

/** Une vraie partie, un peu en retard, avec une fausse note. */
function played(): { readonly run: Run; readonly audio: FakeAudio; readonly said: { readonly event: JudgeEvent; readonly at: number }[] } {
  const audio = fakeAudio();
  const run = new Run(score, audio, { mode: "jouer", speed: 1, autoBreath: false, fromMeasure: 1, toMeasure: 4, loop: false, metronome: false, demo: false, latency: 0 });
  const said: { event: JudgeEvent; at: number }[] = [];
  run.onEvent = (event) => said.push({ event, at: run.time });
  const { input } = run;
  run.input = (at, hands) => input.call(run, at, run.next === 4 ? { ...hands, state: { ...hands.state, pitch: hands.state.pitch + 1 } } : hands);
  run.start();
  robot(run, audio, 0.06);
  return { run, audio, said };
}

describe("projeter une partie pour la filmer", () => {
  it("donne les mêmes notes, les mêmes points et les mêmes mots, chacun à son heure", () => {
    const { run: original, audio, said } = played();
    expect(original.score.summary().counts.raté).toBe(1);
    const { run, show } = project(audio, (silent) => new Run(score, silent, { ...original.options, replay: original.take }));
    const shown: { event: JudgeEvent; at: number }[] = [];
    run.onEvent = (event) => shown.push({ event, at: run.time });
    let ends = 0;
    run.onFinish = () => { ends++; };
    const [from, to] = [-0.3, original.timeline.duration + 4];
    for (let i = 0; from + i / FILM.rate < to; i++) {
      const at = from + i / FILM.rate;
      show(at);
      if (run.phase === "joue") expect(run.time).toBeCloseTo(at, 6);
    }
    expect(ends).toBe(1);
    expect(run.score.summary()).toEqual(original.score.summary());
    expect([...run.results]).toEqual([...original.results]);
    expect(shown.map((s) => s.event)).toEqual(said.map((s) => s.event));
    // À une image près, et jamais avant que la note soit jouée.
    for (const { event, at } of shown) {
      expect(at).toBeGreaterThanOrEqual(event.time - 1e-6);
      expect(at - event.time).toBeLessThan(1 / FILM.rate + 1e-6);
    }
  });

  it("ne fait pas un son, et ne touche pas à la partie qui se joue", () => {
    const { run: original, audio } = played();
    const before = [audio.bands.length, audio.takes.length, audio.played.length, audio.now];
    const { show } = project(audio, (silent) => new Run(score, silent, { ...original.options, replay: original.take }));
    for (let i = 0; i < 400; i++) show(i / FILM.rate);
    expect([audio.bands.length, audio.takes.length, audio.played.length, audio.now]).toEqual(before);
  });

  it("projette aussi un solo", () => {
    const audio = fakeAudio();
    const solo = new SoloRun(audio, { song, latency: 0 });
    solo.start();
    const zero = audio.bands[0]!.startAt;
    let breath = 0;
    while (solo.phase === "joue") {
      audio.now += 0.01;
      const t = audio.heard() - zero;
      if (t > breath * 0.5 && t < 6) {
        const hands = { state: { breath: ++breath, pitch: 65 + (breath % 5) }, keys: new Set([breath % 2 ? "g1" : "g2"] as const) };
        solo.hands(audio.now * 1000, hands);
        solo.gesture(audio.now * 1000, breath, hands.state.pitch);
        solo.sound(audio.now * 1000, hands.state);
      }
      solo.frame(audio.now * 1000);
    }
    expect(solo.notes.length).toBeGreaterThan(5);
    const { run, show } = project(audio, (silent) => new SoloRun(silent, { song, latency: 0, replay: solo }));
    const heard = new Set<number>();
    for (let i = 0; i < 400; i++) {
      show(i / FILM.rate);
      if (run.phase === "joue") {
        expect(run.time).toBeCloseTo(i / FILM.rate, 6);
        if (run.sounding.breath) heard.add(run.sounding.pitch);
      }
    }
    expect(run.phase).toBe("fini");
    expect([...heard].sort()).toEqual([65, 66, 67, 68, 69]);
  });
});
