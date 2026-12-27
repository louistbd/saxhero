import { describe, expect, it } from "vitest";
import { EXCHANGES, LEVELS, stepsOf } from "../core/echo";
import { primaryFingering } from "../core/fingerings";
import { INSTRUMENTS } from "../core/instruments";
import type { TimedNote } from "../core/notation";
import { JAMS } from "../songs/jams";
import { fakeAudio, type FakeAudio } from "./audio.fixture";
import { EchoRun, type EchoOptions } from "./echoRun";

/** Un dé qui retombe toujours pareil. */
function dice(seed = 7): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const jam = JAMS[0]!;
const setup = (over: Partial<EchoOptions> = {}): { audio: FakeAudio; echo: EchoRun } => {
  const audio = fakeAudio();
  const echo = new EchoRun(audio, {
    song: jam.echo, scale: stepsOf(jam.notes, jam.rests), voice: "trompette", instrument: INSTRUMENTS.sax, autoBreath: false, latency: 0, random: dice(), ...over,
  });
  return { audio, echo };
};
const zeroOf = (audio: FakeAudio): number => { const band = audio.bands.at(-1)!; return band.startAt - band.timeline.seconds(band.fromTick); };
/** Le début de la mesure, en secondes. À partir de 1. */
const bar = (audio: FakeAudio, measure: number): number => audio.bands[0]!.timeline.seconds((measure - 1) * 192);
const heard = (audio: FakeAudio): number => audio.heard() - zeroOf(audio);

/** Avance jusqu'à cet instant du morceau. `play` : ce que fait le joueur à chaque image. */
function until(echo: EchoRun, audio: FakeAudio, t: number, play?: () => void): void {
  for (let i = 0; i < 200_000 && heard(audio) < t - 1e-9 && echo.phase === "joue"; i++) {
    audio.now += 0.01;
    play?.();
    echo.frame(audio.now * 1000);
  }
}
/** Un joueur sans faute. `wrong` : les échanges où il joue à côté, à partir de 0. `late` : son retard, en secondes. */
function player(echo: EchoRun, audio: FakeAudio, wrong: (exchange: number) => boolean = () => false, late = 0): () => void {
  let breath = 0;
  const played = new Set<TimedNote>();
  return () => {
    const { answer, index } = echo.round;
    const note = answer.findLast((n) => n.start + late <= heard(audio) + 1e-9);
    if (!note || played.has(note)) return;
    played.add(note);
    const midi = note.midi + (wrong(index) ? 1 : 0);
    echo.input(audio.now * 1000, { state: { breath: ++breath, pitch: midi }, keys: primaryFingering(midi) });
  };
}

describe("l'écho", () => {
  it("compte quatre temps, puis un autre musicien joue la première phrase avec l'orchestre", () => {
    const { audio, echo } = setup();
    echo.start();
    expect(audio.bands).toHaveLength(1);
    expect(audio.bands[0]).toMatchObject({ fromTick: 0, toTick: 49 * 192, countInBeats: 4, melody: false });
    expect(echo.countdown).toBe(4);
    expect(audio.takes).toHaveLength(1);
    const [call] = audio.takes;
    expect(call).toMatchObject({ voice: "trompette", zero: zeroOf(audio) });
    const notes = call!.sounds.filter((s) => s.breath);
    expect(notes.map((s) => s.pitch)).toEqual(echo.round.answer.map((n) => n.midi));
    for (const s of notes) { expect(s.at).toBeGreaterThanOrEqual(0); expect(s.at).toBeLessThan(bar(audio, 3)); }
  });

  it("rejouée de mémoire, la phrase suivante est plus longue", () => {
    const { audio, echo } = setup();
    echo.start();
    until(echo, audio, bar(audio, 5) + 0.1, player(echo, audio));
    expect(echo.rounds.map((r) => r.outcome)).toEqual(["mémoire", undefined]);
    expect(echo.round.exchange).toMatchObject({ level: 1, written: false });
    expect(audio.takes[1]!.sounds[0]!.at).toBeGreaterThanOrEqual(bar(audio, 5));
    expect(audio.takes[1]!.sounds[0]!.at).toBeLessThan(bar(audio, 7));
  });

  it("annonce toujours la phrase suivante assez tôt, même quand le joueur se tait", () => {
    const { audio, echo } = setup();
    echo.start();
    let known = 1;
    until(echo, audio, bar(audio, 48), () => {
      if (audio.takes.length === known) return;
      known++;
      // Il faut un peu d'avance pour programmer les sons.
      expect(audio.now).toBeLessThanOrEqual(zeroOf(audio) + bar(audio, 4 * known - 3) - 0.1);
    });
    expect(audio.takes).toHaveLength(EXCHANGES);
  });

  it("une phrase manquée revient, et cette fois ses notes sont écrites", () => {
    const { audio, echo } = setup();
    echo.start();
    until(echo, audio, bar(audio, 5) + 0.1);
    expect(echo.rounds[0]!.outcome).toBe("ratée");
    expect(echo.round.exchange).toEqual({ ...echo.rounds[0]!.exchange, written: true });
    until(echo, audio, bar(audio, 9) + 0.1, player(echo, audio));
    expect(echo.rounds[1]!.outcome).toBe("lue");
    expect(echo.round.exchange).toMatchObject({ level: 0, written: false });
  });

  it("de fausses notes ne passent pas, un retard d'une demi-seconde non plus, une hésitation si", () => {
    const outcome = (...how: [((exchange: number) => boolean)?, number?]): string | undefined => {
      const { audio, echo } = setup();
      echo.start();
      until(echo, audio, bar(audio, 5) + 0.1, player(echo, audio, ...how));
      return echo.rounds[0]!.outcome;
    };
    expect(outcome(() => true)).toBe("ratée");
    expect(outcome(undefined, 0.5)).toBe("ratée");
    expect(outcome(undefined, 0.3)).toBe("mémoire");
  });

  it("douze phrases, puis l'orchestre finit, et on compte", () => {
    const { audio, echo } = setup();
    let finished = 0;
    echo.onFinish = () => { finished++; };
    const said: (string | undefined)[] = [];
    echo.onOutcome = (round) => { said.push(round.outcome); };
    echo.start();
    until(echo, audio, bar(audio, 49), player(echo, audio, (k) => k === 3));
    expect(echo.phase).toBe("joue");
    until(echo, audio, 1000);
    expect([echo.phase, finished]).toEqual(["fini", 1]);
    // Plus personne ne joue : la portée ne montre plus la note que tiennent les doigts.
    expect([echo.mine, echo.shown.listening]).toEqual([false, true]);
    expect(said).toEqual(echo.rounds.map((r) => r.outcome));
    expect(said).toEqual(["mémoire", "mémoire", "mémoire", "ratée", "lue", ...Array.from({ length: 7 }, () => "mémoire")]);
    const longest = echo.rounds.at(-1)!.answer.length;
    expect(echo.summary).toEqual({ remembered: 10, longest });
    expect(longest).toBeGreaterThan(6);
    expect(echo.rounds.at(-1)!.exchange.level).toBeLessThan(LEVELS);
  });

  it("ne coupe pas la note que le joueur tient quand l'orchestre reprend", () => {
    const { audio, echo } = setup();
    echo.start();
    const play = player(echo, audio);
    until(echo, audio, bar(audio, 5) - 0.3, play);
    const { length } = audio.played;
    until(echo, audio, bar(audio, 5) + 0.5);
    expect(audio.played.slice(length)).toEqual([]);
    expect(audio.played.at(-1)!.breath).toBeGreaterThan(0);
  });

  it("jouer pendant la phrase de l'orchestre n'est pas une faute", () => {
    const { audio, echo } = setup();
    echo.start();
    until(echo, audio, 0.3);
    echo.input(audio.now * 1000, { state: { breath: 90, pitch: 60 }, keys: primaryFingering(60) });
    until(echo, audio, 0.8);
    echo.input(audio.now * 1000, { state: { breath: 0, pitch: 60 }, keys: primaryFingering(60) });
    until(echo, audio, bar(audio, 5) + 0.1, player(echo, audio));
    expect(echo.rounds[0]!.outcome).toBe("mémoire");
  });

  it("au micro, laisse aux notes le temps d'arriver", () => {
    const { audio, echo } = setup({ live: { lag: 0.25 } });
    echo.start();
    let breath = 0;
    const played = new Set<TimedNote>();
    until(echo, audio, bar(audio, 5) + 0.1, () => {
      const note = echo.round.answer.findLast((n) => n.start + 0.35 <= heard(audio) + 1e-9);
      if (!note || played.has(note)) return;
      played.add(note);
      // La note est partie à l'heure ; elle est reconnue 0,35 s plus tard.
      echo.input((audio.now - 0.35) * 1000, { state: { breath: ++breath, pitch: note.midi }, keys: new Set() });
    });
    expect(echo.rounds[0]!.outcome).toBe("mémoire");
    expect(audio.takes).toHaveLength(2);
  });

  it("après une pause, reprend la phrase du début, sans perdre les autres", () => {
    const { audio, echo } = setup();
    echo.start();
    const play = player(echo, audio);
    until(echo, audio, bar(audio, 7) + 0.4, play);
    const { exchange } = echo.round;
    echo.pause();
    expect(echo.phase).toBe("pause");
    expect(audio.stopped).toBeGreaterThanOrEqual(2);
    const at = echo.time;
    audio.now += 5;
    echo.frame(audio.now * 1000);
    expect(echo.time).toBe(at);
    echo.resume();
    expect(audio.bands[1]).toMatchObject({ fromTick: 4 * 192, countInBeats: 4 });
    expect(echo.countdown).toBe(4);
    expect(echo.round.exchange).toEqual(exchange);
    expect(audio.takes.at(-1)).toMatchObject({ voice: "trompette", zero: zeroOf(audio) });
    until(echo, audio, bar(audio, 9) + 0.1, player(echo, audio));
    expect(echo.rounds.map((r) => r.outcome)).toEqual(["mémoire", "mémoire", undefined]);
  });
});

describe("réécouter l'écho", () => {
  /** Une partie finie : juste, sauf la deuxième phrase. */
  const played = (): { audio: FakeAudio; echo: EchoRun; until: (t: number) => void } => {
    const { audio, echo } = setup();
    echo.start();
    until(echo, audio, 1000, player(echo, audio, (k) => k === 1));
    const again = fakeAudio();
    const replay = new EchoRun(again, {
      song: jam.echo, scale: stepsOf(jam.notes, jam.rests), voice: "trompette", instrument: INSTRUMENTS.sax, autoBreath: false, latency: 0, random: () => { throw new Error("rien à inventer"); }, replay: echo.rounds,
    });
    return { audio: again, echo: replay, until: (t) => until(replay, again, t) };
  };
  const breaths = (sounds: readonly { breath: number }[]): number => sounds.filter((s) => s.breath).length;

  it("rejoue l'orchestre, l'autre musicien et le joueur, du même premier temps", () => {
    const { audio, echo } = played();
    echo.start();
    expect(audio.bands).toHaveLength(1);
    expect(audio.takes.map((t) => [t.voice, t.zero])).toEqual([[undefined, zeroOf(audio)], ["trompette", zeroOf(audio)]]);
    const [mine, theirs] = audio.takes;
    const notes = echo.options.replay!.reduce((n, r) => n + r.answer.length, 0);
    expect(breaths(mine!.sounds)).toBe(notes);
    expect(breaths(theirs!.sounds)).toBe(notes);
    // Chacun son tour, et dans l'ordre.
    expect(mine!.sounds.every((s, i, all) => !i || all[i - 1]!.at < s.at)).toBe(true);
    expect(mine!.sounds.find((s) => s.breath)!.at).toBeGreaterThanOrEqual(bar(audio, 3) - 0.02);
  });
  it("montre les mêmes réponses, au même moment, sans écouter les mains", () => {
    const { audio, echo, until } = played();
    const { replay } = echo.options;
    let finished = 0;
    echo.onFinish = () => { finished++; };
    echo.start();
    until(bar(audio, 3) - 0.1);
    echo.input(audio.now * 1000, { state: { breath: 77, pitch: 61 }, keys: primaryFingering(61) });
    until(echo.round.answer[0]!.start + 0.1);
    expect(echo.shown.sounding.pitch).toBe(echo.round.answer[0]!.midi);
    expect(echo.shown.blowing).toBe(true);
    expect(echo.rounds.map((r) => r.outcome)).toEqual([undefined]);
    until(bar(audio, 5) + 0.1);
    expect(echo.rounds.map((r) => r.outcome)).toEqual(["mémoire", undefined]);
    until(1000);
    expect(echo.rounds.map((r) => [r.outcome, r.exchange])).toEqual(replay!.map((r) => [r.outcome, r.exchange]));
    expect(echo.rounds.map((r) => r.outcome).slice(0, 3)).toEqual(["mémoire", "ratée", "lue"]);
    expect(finished).toBe(1);
    expect(audio.played.filter((s) => s.breath)).toEqual([]);
  });
  it("après une pause, repart de la phrase en cours", () => {
    const { audio, echo, until } = played();
    echo.start();
    until(bar(audio, 11));
    echo.pause();
    expect(audio.stopped).toBeGreaterThanOrEqual(3);
    echo.resume();
    expect(audio.bands).toHaveLength(2);
    for (const take of audio.takes.slice(2)) expect(take.sounds[0]!.at).toBeGreaterThanOrEqual(bar(audio, 9) - 1e-6);
    until(1000);
    expect(echo.rounds.map((r) => r.outcome)).toEqual(echo.options.replay!.map((r) => r.outcome));
  });
  it("se garde en fichier : tout le monde y est, sans décompte", () => {
    const { audio, echo, until } = played();
    echo.start();
    until(1000);
    const { bands, takes, seconds } = echo.recording(0.3);
    expect(bands).toHaveLength(1);
    expect(bands[0]).toMatchObject({ startAt: 0.3, fromTick: 0, toTick: 49 * 192, countInBeats: 0 });
    expect(takes.map((t) => [t.voice, t.zero])).toEqual([[undefined, 0.3], ["trompette", 0.3]]);
    expect(takes[0]!.sounds).toEqual(audio.takes[0]!.sounds);
    expect(seconds).toBeGreaterThan(0.3 + echo.duration + 1);
  });
});

describe("ce qu'on voit de l'écho", () => {
  /** Les notes affichées, et ce qu'on en sait. */
  const page = (echo: EchoRun): string => {
    const { timeline, hidden, results } = echo.shown;
    return timeline.notes.map((n) => (hidden?.has(n.index) ? "?" : results.get(n.index)?.outcome === "raté" ? "x" : results.has(n.index) ? "o" : "n")).join("");
  };
  it("les notes de l'orchestre s'écrivent quand elles sonnent ; celles à rejouer ne montrent que leur rythme", () => {
    const { audio, echo } = setup();
    echo.start();
    const { answer, call } = echo.round;
    const secret = "?".repeat(answer.length);
    expect(page(echo)).toBe(secret);
    until(echo, audio, call[0]!.start + 0.02);
    expect(page(echo)).toBe(`n${secret}`);
    expect(echo.shown.listening).toBe(true);
    expect(echo.shown.timeline.notes[echo.shown.target]!.midi).toBe(call[0]!.midi);
    until(echo, audio, call.at(-1)!.start + 0.02);
    expect(page(echo)).toBe("n".repeat(call.length) + secret);
    // Un temps avant, on fait signe au joueur.
    const beat = bar(audio, 2) / 4;
    until(echo, audio, bar(audio, 3) - beat - 0.02);
    expect(echo.mine).toBe(false);
    until(echo, audio, bar(audio, 3) - beat + 0.02);
    expect(echo.mine).toBe(true);
    // La ligne de jeu s'allume en même temps que le signe.
    expect(echo.shown.listening).toBe(false);
    // La réponse : la phrase de l'orchestre s'efface, il faut s'en souvenir.
    until(echo, audio, bar(audio, 3) + 0.01);
    expect(page(echo)).toBe(secret);
    expect(echo.shown.listening).toBe(false);
    expect(echo.shown.hidden!.has(echo.shown.target)).toBe(true);
  });
  it("à l'oreille, l'orchestre ne donne que sa première note ; mais une phrase manquée revient tout écrite", () => {
    const { audio, echo } = setup({ byEar: true });
    echo.start();
    const { answer, call } = echo.round;
    const secret = "?".repeat(answer.length);
    until(echo, audio, call[0]!.start + 0.02);
    expect(page(echo)).toBe(`n${secret}`);
    expect(echo.shown.hidden!.has(echo.shown.target)).toBe(false);
    until(echo, audio, call.at(-1)!.start + 0.02);
    expect(page(echo)).toBe(`n${"?".repeat(call.length - 1)}${secret}`);
    // Les touches de cette note ne s'allument pas non plus.
    expect(echo.shown.hidden!.has(echo.shown.target)).toBe(true);
    until(echo, audio, bar(audio, 5) + 0.1);
    expect(echo.round.exchange.written).toBe(true);
    expect(page(echo)).toBe("x".repeat(answer.length) + "n".repeat(2 * answer.length));
  });
  it("une note juste se montre en vert ; une note manquée, en rouge", () => {
    const { audio, echo } = setup();
    echo.start();
    const { answer } = echo.round;
    until(echo, audio, answer[0]!.start + 0.1, player(echo, audio));
    expect(page(echo)).toBe(`o${"?".repeat(answer.length - 1)}`);
    until(echo, audio, bar(audio, 4) + 1.9);
    expect(page(echo)).toBe(`o${"x".repeat(answer.length - 1)}`);
    // Elles restent à relire pendant que l'orchestre reprend. Cette fois, toute la phrase est écrite d'avance.
    until(echo, audio, bar(audio, 5) + 0.01);
    expect(page(echo)).toBe(`o${"x".repeat(answer.length - 1)}${"n".repeat(answer.length * 2)}`);
    expect(echo.shown.writing).toEqual({ from: bar(audio, 5), to: bar(audio, 9) });
  });
  it("ne refait pas la page à chaque image", () => {
    const { audio, echo } = setup();
    echo.start();
    until(echo, audio, bar(audio, 3) + 0.05);
    const { timeline, hidden, results } = echo.shown;
    audio.now += 0.005;
    echo.frame(audio.now * 1000);
    expect(echo.shown.timeline).toBe(timeline);
    expect(echo.shown.hidden).toBe(hidden);
    expect(echo.shown.results).toBe(results);
  });
});
