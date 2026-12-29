import { describe, expect, it } from "vitest";
import { primaryFingering } from "../core/fingerings";
import { VALVES_ONLY } from "../core/instruments";
import { fingering, type Key } from "../core/keys";
import { compileScore, type SongSource } from "../core/notation";
import { songFor } from "../core/transpose";
import { trumpetNotes } from "../core/trumpet";
import { DEFAULT_BINDINGS } from "../input/bindings";
import { Fingers } from "../input/fingers";
import { NarrowKeyboard } from "../input/narrow.fixture";
import { saints } from "../songs/saints";
import { fakeAudio } from "./audio.fixture";
import { robot } from "./robot.fixture";
import { Run, type RunOptions } from "./run";

/** Un couplet fixe : ces tests ne changent pas quand on arrange les vrais morceaux. */
const couplet: SongSource = {
  ...saints, arrangement: undefined, horns: undefined, sections: [{ name: "Couplet", from: 1, to: 16 }],
  melody: `r:4 F4:4 A4:4 Bb4:4 | C5:1 | r:4 F4:4 A4:4 Bb4:4 | C5:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 A4:2 | G4:1 |
    r:4 A4:4 A4:4 G4:4 | F4:2. F4:4 | A4:2 C5:4 C5:4 | C5:4 Bb4:2.~ |
    Bb4:4 r:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 G4:2 | F4:1`,
  chords: "Ab | Ab | Ab | Ab | Ab | Ab | Ab | Eb7 | Eb7 | Ab | Ab7 | Db | Db | Ab | Eb7 | Ab",
};
const score = compileScore(couplet);
const options = (over: Partial<RunOptions> = {}): RunOptions => ({
  mode: "jouer", speed: 1, autoBreath: false, fromMeasure: 1, toMeasure: score.measures.length,
  loop: false, metronome: false, demo: false, latency: 0, ...over,
});

describe("une partie", () => {
  it("place le morceau après un décompte d'une mesure", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    expect(audio.bands[0]).toMatchObject({ fromTick: 0, countInBeats: 4 });
    // Le temps de programmer les sons ne se compte pas : jamais « 5 » avant « 4 ».
    expect(run.countdown).toBe(4);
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
  describe("les doigts de la note d'avant", () => {
    /** Tout le morceau, avec ce retard. Rend les images où l'on tient une touche qui n'est ni à la note qui vient, ni à celle qu'on a le droit de quitter. */
    function strays(shift: number, over: Partial<RunOptions> = {}): number {
      const audio = fakeAudio();
      const run = new Run(score, audio, options(over));
      run.start();
      let count = 0;
      while (run.phase === "joue") {
        const played = run.timeline.notes.findLast((n) => n.start + shift <= audio.heard() + 0.01 - audio.bands[0]!.startAt + 1e-9);
        audio.now += 0.01;
        if (played && run.hands.state.breath !== played.index + 1) run.input(audio.now * 1000, { state: { breath: played.index + 1, pitch: played.midi }, keys: primaryFingering(played.midi) });
        run.frame(audio.now * 1000);
        const coming = run.timeline.notes[run.target];
        const allowed = [coming, run.leaving].flatMap((n) => (n ? [...primaryFingering(n.midi)] : []));
        if (coming && [...run.hands.keys].some((k) => !allowed.includes(k))) count++;
      }
      return count;
    }
    it("sont permis pendant qu'elle finit, dans les silences, et encore un instant quand la suivante commence", () => {
      expect(strays(0)).toBe(0);
      expect(strays(0.08)).toBe(0);
    });
    it("ne le sont plus quand on est vraiment en retard", () => {
      expect(strays(0.16)).toBeGreaterThan(20);
    });
    it("au micro, l'oreille met du temps à entendre : on attend un peu plus", () => {
      expect(strays(0.16, { live: { lag: 0 } })).toBe(0);
    });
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
  it("dit à chaque tour combien de notes ont été ratées", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "entrainer", loop: true, fromMeasure: 1, toMeasure: 2 }));
    const missed: number[] = [];
    run.onLap = (lap) => { missed.push(lap.counts.raté); };
    run.start();
    // Premier tour sans faute, jusqu'à ce que le deuxième commence. Puis plus rien.
    for (let i = 0; i < 2000 && missed.length === 0; i++) robot(run, audio, 0, 0.01);
    for (let i = 0; i < 1500; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(missed.slice(0, 2)).toEqual([0, 4]);
  });
  it("peut s'arrêter à la fin d'un tour, sans repartir", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "entrainer", loop: true, fromMeasure: 1, toMeasure: 2 }));
    run.onLap = () => run.stop();
    run.start();
    for (let i = 0; i < 2000; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect(run.phase).toBe("fini");
    expect(audio.bands).toHaveLength(1);
    expect(audio.stopped).toBe(1);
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

describe("une partie qui rejoint un orchestre déjà parti", () => {
  /** Les mesures 5 et 6, sur un orchestre dont le premier temps est tombé il y a six secondes. */
  function join(over: Partial<RunOptions> = {}) {
    const audio = fakeAudio();
    const zero = audio.now - 6;
    const run = new Run(score, audio, options({ fromMeasure: 5, toMeasure: 6, ...over }));
    run.start(zero);
    /** Fait passer le temps jusqu'à cet instant du morceau, tel qu'on l'entend. */
    const until = (t: number): void => { while (audio.heard() - zero < t - 1e-9) { audio.now += 0.005; run.frame(audio.now * 1000); } };
    let breath = 0;
    const blow = (midi: number): void => run.input(audio.now * 1000, { state: { breath: ++breath, pitch: midi }, keys: primaryFingering(midi) });
    return { audio, run, until, blow, notes: run.timeline.notes.filter((n) => n.start >= run.passage!.from && n.start < run.passage!.to) };
  }
  it("prend son heure, sans en lancer un autre, et juge ses notes", () => {
    const { audio, run, until, blow, notes } = join();
    until(6.5);
    expect(audio.bands).toEqual([]);
    expect(run.time).toBeCloseTo(6.5, 2);
    expect(run.countdown).toBe(0);
    for (const n of notes) { until(n.start); blow(n.midi); until(n.start + 0.1); }
    expect(notes.map((n) => run.results.get(n.index)?.outcome)).toEqual(notes.map(() => "parfait"));
  });
  it("attend une réponse hésitante, si ses fenêtres sont larges", () => {
    const windows = { parfait: 0.09, bien: 0.18, juste: 0.35, share: 0.85 };
    for (const [over, outcome] of [[{}, "raté"], [{ windows }, "juste"]] as const) {
      const { run, until, blow, notes: [first] } = join(over);
      until(first!.start + 0.3);
      blow(first!.midi);
      until(first!.start + 0.4);
      expect(run.results.get(first!.index)?.outcome).toBe(outcome);
    }
    // Au souffle automatique, on n'entend pas de canard tant que les doigts sont en route.
    const { audio, run, until, notes: [first, second] } = join({ windows, autoBreath: true });
    const put = (midi: number): void => run.input(audio.now * 1000, { state: { breath: 0, pitch: midi }, keys: primaryFingering(midi) });
    until(first!.start - 0.2);
    put(first!.midi);
    until(second!.start + 0.2);
    expect(run.sounding).toMatchObject({ breath: 0 });
    put(second!.midi);
    until(second!.start + 0.25);
    expect(run.sounding).toMatchObject({ pitch: second!.midi });
    expect(run.blowing).toBe(true);
  });
  it("quand le temps presse, tient pour manquées les notes pas encore jugées", () => {
    const { run, until, blow, notes } = join();
    until(notes[0]!.start);
    blow(notes[0]!.midi);
    until(notes[1]!.start - 0.3);
    run.settle();
    expect(notes.map((n) => run.results.get(n.index)?.outcome)).toEqual(["parfait", ...notes.slice(1).map(() => "raté")]);
  });
  it("s'en va sans couper la note qu'on tient", () => {
    const { audio, run, until, blow, notes: [first] } = join();
    until(first!.start);
    blow(first!.midi);
    until(first!.start + 0.2);
    const { length } = audio.played;
    run.leave();
    expect(run.phase).toBe("fini");
    expect(audio.played).toHaveLength(length);
  });
});

describe("Apprendre", () => {
  it("attend la bonne note : dès qu'elle est sous la barre, les doigts de la précédente sont de trop", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "apprendre" }));
    run.start();
    run.input(0, { state: { breath: 1, pitch: score.notes[0]!.midi }, keys: primaryFingering(score.notes[0]!.midi) });
    run.frame(0);
    // La page glisse jusqu'à elle.
    expect([run.target, run.leaving?.index]).toEqual([1, 0]);
    for (let i = 0; i < 100; i++) { audio.now += 0.01; run.frame(audio.now * 1000); }
    expect([run.target, run.leaving]).toEqual([1, undefined]);
  });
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

describe("Apprendre avec l'orchestre qui attend", () => {
  /** Une partie dans Apprendre, avec l'orchestre. `play` : les doigts de la note attendue. */
  function begin(over: Partial<RunOptions> = {}, song = score) {
    const audio = fakeAudio();
    const run = new Run(song, audio, options({ mode: "apprendre", autoBreath: true, follow: true, speed: 0.5, toMeasure: song.measures.length, ...over }));
    run.start();
    let breath = 0;
    const wait = (seconds: number): void => { for (let t = 0; t < seconds - 1e-9; t += 0.01) { audio.now += 0.01; run.frame(audio.now * 1000); } };
    const play = (midi = run.timeline.notes[run.next]!.midi): void => run.input(audio.now * 1000, { state: { breath: ++breath, pitch: midi }, keys: primaryFingering(midi) });
    return { audio, run, wait, play, notes: run.timeline.notes };
  }

  it("l'orchestre part avec chaque bonne note et va jusqu'à la suivante ; tant qu'elle ne vient pas, on ne lui demande rien", () => {
    const { audio, run, wait, play, notes } = begin();
    wait(3);
    expect(audio.waiting).toHaveLength(1);
    expect(audio.waiting[0]!.goes).toEqual([]);
    play();
    wait(5);
    play();
    expect(audio.waiting[0]!.goes).toMatchObject([
      { from: notes[0]!.start, to: notes[1]!.start, pace: 2 },
      { from: notes[1]!.start, to: notes[2]!.start },
    ]);
    expect(audio.waiting[0]!.goes[1]!.at - audio.waiting[0]!.goes[0]!.at).toBeCloseTo(5);
    expect(run.next).toBe(2);
    expect(audio.bands).toEqual([]);
  });
  it("les notes de l'écran avancent à son allure, puis attendent sous la barre", () => {
    const { run, wait, play, notes } = begin();
    const [first, second] = [notes[0]!.start, notes[1]!.start];
    wait(1);
    expect(run.time).toBeCloseTo(first);
    play();
    wait(second - first); // à mi-vitesse, la moitié du chemin
    expect(run.time - first).toBeCloseTo((second - first) / 2, 1);
    expect(run.due).toBeGreaterThan(run.timeline.seconds(0));
    wait(second - first + 0.1);
    expect(run.time).toBeCloseTo(second);
    wait(9);
    expect(run.time).toBeCloseTo(second);
  });
  it("un joueur en avance n'attend pas : l'écran le rattrape sans sauter", () => {
    const { run, wait, play, notes } = begin();
    // Le do tenu quatre temps, quitté tout de suite.
    for (let i = 0; i < 4; i++) { play(); wait(0.65); }
    expect(run.next).toBe(4);
    let before = run.time;
    play();
    for (let i = 0; i < 60; i++) {
      wait(0.01);
      expect(run.time - before).toBeLessThan(0.3);
      expect(run.time).toBeGreaterThanOrEqual(before);
      before = run.time;
    }
    expect(run.time).toBeGreaterThan(notes[4]!.start);
  });
  it("au souffle automatique, une note répétée tombe avec l'orchestre", () => {
    const repeated = compileScore({ ...couplet, melody: "C5:2 C5:2 | D5:1", chords: "Ab | Ab", sections: [{ name: "Couplet", from: 1, to: 2 }] });
    const { audio, run, wait, play } = begin({}, repeated);
    play();
    wait(5);
    expect(run.next).toBe(2);
    const [one, two] = audio.waiting[0]!.goes;
    expect(two!.at - one!.at).toBeCloseTo((two!.from - one!.from) * 2, 1);
  });
  it("la note tenue reste affichée, et juste, puis la suivante s'annonce à temps pour préparer ses doigts", () => {
    const { audio, run, wait, play, notes } = begin();
    for (let i = 0; i < 4; i++) { play(); wait(0.65); }
    // Le do de quatre temps : on le tient.
    expect([run.next, run.target, run.right]).toEqual([4, 3, true]);
    while (run.target === 3) {
      expect(run.right).toBe(true);
      wait(0.01);
    }
    expect(run.due - audio.now).toBeGreaterThan(1);
    expect(run.due - audio.now).toBeLessThan(1.4);
    // Il reste bon jusqu'au bout, et plus après : l'orchestre attend la suivante.
    while (run.time < notes[3]!.end - 0.02) { expect([run.right, run.leaving]).toEqual([true, notes[3]]); wait(0.01); }
    wait(3);
    expect([run.target, run.right, run.leaving]).toEqual([4, false, undefined]);
  });
  it("les doigts levés pendant la note tenue ne sont plus bons, et une note courte annonce la suivante tout de suite", () => {
    const { audio, run, wait, play } = begin();
    play();
    wait(0.02);
    expect([run.next, run.target]).toEqual([1, 1]);
    for (let i = 0; i < 3; i++) { wait(0.65); play(); }
    wait(0.5);
    run.input(audio.now * 1000, { state: { breath: 99, pitch: 73 }, keys: new Set() });
    expect([run.target, run.right]).toEqual([3, false]);
  });
  it("à la fin, la dernière note reste affichée, et juste", () => {
    const { run, wait, play } = begin({ notes: { from: 0, to: 3 } });
    for (let i = 0; i < 4; i++) { play(); wait(i < 3 ? 0.65 : 0.9); }
    expect([run.phase, run.target, run.right]).toEqual(["joue", 3, true]);
  });
  it("la pause l'arrête net ; après, un orchestre repart avec la note attendue, à la même allure", () => {
    const { audio, run, wait, play, notes } = begin();
    play();
    wait(0.3);
    run.pause();
    expect(audio.waiting[0]!.ended).toBe("net");
    audio.now += 60;
    run.resume();
    wait(1);
    expect(run.time).toBeCloseTo(notes[1]!.start);
    play();
    expect(audio.waiting[1]!.goes).toMatchObject([{ from: notes[1]!.start, to: notes[2]!.start, pace: 2 }]);
  });
  it("après la dernière note, il finit en douceur, sans faire traîner la phrase", () => {
    const { audio, run, wait, play, notes } = begin({ notes: { from: 0, to: 3 } });
    for (let i = 0; i < 3; i++) { play(); wait(1); }
    play();
    expect(audio.waiting[0]!.goes.at(-1)).toMatchObject({ from: notes[3]!.start, to: notes[3]!.end });
    wait(0.8);
    expect(run.phase).toBe("joue");
    wait(0.8);
    expect(run.phase).toBe("fini");
    expect(audio.waiting[0]!.ended).toBe("en douceur");
  });
  it("au souffle automatique, la note tient pendant qu'on cherche la suivante, mais s'arrête à un silence écrit", () => {
    const { run, wait, play, notes } = begin();
    play();
    wait(9);
    expect([run.blowing, run.sounding.pitch]).toEqual([true, notes[0]!.midi]);
    for (let i = 1; i < 4; i++) { play(); wait(0.65); }
    // Le do de quatre temps, puis un soupir. Les doigts restent posés.
    while (run.time < notes[3]!.end - 0.02) { expect(run.blowing).toBe(true); wait(0.01); }
    wait(0.2);
    expect([run.next, run.blowing]).toEqual([4, false]);
    play();
    expect([run.blowing, run.sounding.pitch]).toEqual([true, notes[4]!.midi]);
  });
  it("avec le vrai souffle, c'est le joueur qui s'arrête", () => {
    const { run, wait, play, notes } = begin({ autoBreath: false });
    for (let i = 0; i < 4; i++) { play(); wait(0.65); }
    while (run.time < notes[3]!.end) wait(0.01);
    wait(2);
    expect(run.blowing).toBe(true);
  });
  it("tout un passage se joue ainsi, jusqu'au bout de sa dernière mesure, et dit comment ça s'est passé", () => {
    const { audio, run, wait, play, notes } = begin({ fromMeasure: 3, toMeasure: 4 });
    let ended = 0;
    run.onFinish = () => { ended++; };
    for (const seconds of [1, 4, 1]) { play(); wait(seconds); }
    play();
    expect(audio.waiting[0]!.goes.map((g) => g.from)).toEqual(notes.slice(4, 8).map((n) => n.start));
    expect(audio.waiting[0]!.goes.at(-1)!.to).toBeCloseTo(run.timeline.seconds(4 * 192));
    wait(3);
    expect([run.phase, ended]).toEqual(["joue", 0]);
    wait(3);
    expect([run.phase, ended]).toEqual(["fini", 1]);
    expect(run.follower!.waits).toBe(1);
    expect(run.follower!.speed).toBeCloseTo((notes[7]!.start - notes[4]!.start) / 6, 1);
  });
  it("sans lui, rien ne change : le morceau attend en silence", () => {
    const { audio, run, wait, play, notes } = begin({ follow: false });
    play();
    wait(0.8);
    expect(run.time).toBeCloseTo(notes[1]!.start, 2);
    expect([run.due, run.follower]).toEqual([-Infinity, undefined]);
    expect(audio.waiting).toEqual([]);
  });
});

describe("une partie sur un clavier qui s'arrête à six touches", () => {
  /** De grands doigtés qui se suivent, et d'autres notes au milieu. */
  const big = compileScore({ ...couplet, sections: [{ name: "Couplet", from: 1, to: 4 }], melody: "D5:2 D4:2 | C4:2 E5:2 | D5:2 G4:2 | Eb5:2 B4:2", chords: "Ab | Ab | Ab | Ab" });
  const codes = (midi: number): string[] => [...primaryFingering(midi)].map((k) => DEFAULT_BINDINGS[k][0]!);
  /** Un joueur sans défaut. `apart` : le temps, en millisecondes, entre deux nouvelles que le clavier annonce ensemble. */
  function begin(over: Partial<RunOptions> = {}, apart = 0) {
    const audio = fakeAudio();
    const fingers = new Fingers(DEFAULT_BINDINGS);
    const run = new Run(big, audio, options({ autoBreath: true, toMeasure: big.measures.length, ...over }));
    let last = -Infinity;
    const tell = (): void => run.input(last, { state: fingers.state, keys: fingers.keys });
    const keyboard = new NarrowKeyboard("muet", (code, down, at) => {
      last = Math.max(at, last + apart);
      if (down ? fingers.press(code, last) : fingers.release(code, last)) tell();
    });
    let held: string[] = [];
    const put = (...want: string[]): void => {
      const at = audio.now * 1000;
      for (const c of held) if (!want.includes(c)) keyboard.move(c, false, at);
      for (const c of want) if (!held.includes(c)) keyboard.move(c, true, at);
      held = want;
    };
    const wait = (seconds: number): void => { for (const end = audio.now + seconds; audio.now < end;) { audio.now += 0.01; run.frame(audio.now * 1000); } };
    run.start();
    return { audio, fingers, run, wait, put, until: (t: number): void => { while (run.time < t) wait(0.01); } };
  }

  it("un joueur parfait a tout juste, on entend la mélodie, et l'écran montre les doigtés entiers", () => {
    const { audio, run, put, until } = begin();
    for (const n of run.timeline.notes) {
      until(n.start);
      put(...codes(n.midi));
      until(n.start + 0.1);
      expect([run.right, run.hands.keys], `note ${n.index}`).toEqual([true, primaryFingering(n.midi)]);
    }
    until(run.timeline.duration + 1);
    expect(run.score.summary().counts).toEqual({ parfait: big.notes.length, bien: 0, juste: 0, raté: 0, couac: 0 });
    expect(audio.played.filter((p) => p.breath > 0).map((p) => p.pitch)).toEqual(run.timeline.notes.map((n) => n.midi));
  });
  it("avec le vrai souffle aussi, tant que lui se voit", () => {
    const { audio, run, put, until } = begin({ autoBreath: false });
    const heard: number[] = [];
    for (const n of run.timeline.notes) {
      until(n.start - 0.05);
      put();
      until(n.start);
      put("KeyN", ...codes(n.midi));
      until(n.start + 0.1);
      heard.push(audio.played.at(-1)!.pitch);
    }
    until(run.timeline.duration + 1);
    expect(run.score.summary().counts).toMatchObject({ raté: 0, couac: 0 });
    expect(heard).toEqual(run.timeline.notes.map((n) => n.midi));
  });
  it("Apprendre ne reste pas bloqué : relever les doigts une fois, et tout le reste passe", () => {
    const { audio, run, put, wait, fingers } = begin({ mode: "apprendre" });
    put(...codes(74));
    wait(3);
    // Il manque peut-être vraiment une touche : l'écran la demande encore.
    expect([run.next, run.right]).toEqual([0, false]);
    put();
    expect(fingers.narrow).toBe(true);
    for (const n of run.timeline.notes) {
      put(...codes(n.midi));
      // Au plus un demi-temps : le geste qu'on ne voit pas se fait attendre un peu.
      for (let i = 0; i < 45 && run.next === n.index; i++) wait(0.01);
      expect(run.next, `note ${n.index}`).toBe(n.index + 1);
      expect(run.sounding.pitch).toBe(n.midi);
      wait(0.7);
      expect(run.next, `après la note ${n.index}`).toBe(n.index + 1);
      expect(run.sounding.pitch, `encore la note ${n.index}`).toBe(n.midi);
    }
    wait(1);
    expect(run.phase).toBe("fini");
    expect(audio.bands).toEqual([]);
  });
  it("S'entraîner avec l'orchestre qui attend complète sans rien dire, comme le reste du jeu", () => {
    const { run, put, wait, fingers } = begin({ mode: "apprendre", follow: true, trust: true }, 5);
    for (const n of run.timeline.notes) {
      put(...codes(n.midi));
      for (let i = 0; i < 45 && run.next === n.index; i++) wait(0.01);
      expect([run.next, run.sounding.pitch], `note ${n.index}`).toEqual([n.index + 1, n.midi]);
      wait(0.7);
    }
    expect(fingers.narrow).toBe(false);
  });
  it("Apprendre croit aussi le joueur quand rien d'autre ne trahit le clavier", () => {
    const { run, put, wait, fingers } = begin({ mode: "apprendre" }, 5);
    let trusted = 0;
    run.onTrust = () => { trusted++; fingers.learn("étroit"); };
    put(...codes(74));
    wait(1);
    put();
    wait(0.2);
    expect([run.next, fingers.narrow]).toEqual([0, false]);
    put(...codes(74));
    wait(0.3);
    expect([run.next, trusted, fingers.narrow]).toEqual([1, 1, true]);
  });
});

describe("une partie à la trompette, lèvres automatiques", () => {
  const brass = compileScore(songFor(couplet, "trompette"));
  /** Un geste : ces pistons, avec ce souffle. La note, elle, vient des lèvres. */
  const blow = (breath: number, ...keys: Key[]) => ({ state: { breath, pitch: 0, pitches: trumpetNotes(fingering(...keys)) }, keys: fingering(...keys) });
  const valves = (midi: number): Key[] => [...VALVES_ONLY.fingerings(midi)[0]!.keys];
  const begin = (over: Partial<RunOptions> = {}): { audio: ReturnType<typeof fakeAudio>; run: Run; until(t: number): void } => {
    const audio = fakeAudio();
    const run = new Run(brass, audio, options({ instrument: VALVES_ONLY, ...over }));
    run.start();
    return { audio, run, until: (t) => { while (run.time < t) { audio.now += 0.005; run.frame(audio.now * 1000); } } };
  };

  it("un joueur parfait a tout juste, et on entend la mélodie", () => {
    const { audio, run, until } = begin();
    run.timeline.notes.forEach((n, i) => {
      until(n.start);
      run.input(audio.now * 1000, blow(i + 1, ...valves(n.midi)));
    });
    until(run.timeline.duration + 1);
    expect(run.score.summary().counts).toEqual({ parfait: brass.notes.length, bien: 0, juste: 0, raté: 0, couac: 0 });
    expect(audio.played.filter((p) => p.breath > 0).map((p) => p.pitch)).toEqual(run.timeline.notes.map((n) => n.midi));
  });
  it("entre deux gestes, les lèvres ne bougent pas", () => {
    const { audio, run, until } = begin();
    // Le do tenu, à vide ; la note d'après est un fa, puis viendront d'autres notes à vide.
    const long = run.timeline.notes[3]!;
    until(long.start);
    run.input(audio.now * 1000, blow(1));
    until(run.timeline.notes[7]!.start + 0.5);
    expect(audio.played.filter((p) => p.breath > 0)).toEqual([{ breath: 1, pitch: 72 }]);
    expect(run.sounding.pitch).toBe(72);
  });
  it("lie deux notes en changeant de pistons, sans entendre celles du passage", () => {
    const { audio, run, until } = begin();
    const [f, a] = [run.timeline.notes[0]!, run.timeline.notes[1]!];
    until(f.start);
    run.input(audio.now * 1000, blow(1, "p1"));
    until(a.start - 0.01);
    // Du fa au la, les doigts passent un instant par « à vide ».
    run.input(audio.now * 1000, blow(1));
    until(a.start + 0.01);
    run.input(audio.now * 1000, blow(1, "p1", "p2"));
    until(a.start + 0.2);
    expect(audio.played.filter((p) => p.breath > 0)).toEqual([{ breath: 1, pitch: 65 }, { breath: 1, pitch: 69 }]);
    expect(run.results.get(1)?.outcome).toBe("parfait");
  });
  it("fait entendre les mauvais pistons, une fois posés", () => {
    const { audio, run, until } = begin();
    const [f, a] = [run.timeline.notes[0]!, run.timeline.notes[1]!];
    until(f.start);
    run.input(audio.now * 1000, blow(1, "p1"));
    until(a.start);
    run.input(audio.now * 1000, blow(1, "p2"));
    until(a.start + 0.2);
    expect(run.sounding).toEqual({ breath: 1, pitch: 71 });
  });
  it("au retour d'une pause, on s'entend avant d'être jugé", () => {
    const { audio, run, until } = begin();
    until(run.timeline.notes[1]!.start - 0.1);
    run.pause();
    run.resume();
    run.input(audio.now * 1000, blow(1, "p1", "p2"));
    expect(run.sounding).toEqual({ breath: 1, pitch: 69 });
  });
  it("en écoute, montre les pistons du modèle", () => {
    const { run, until } = begin({ demo: true });
    until(run.timeline.notes[1]!.start + 0.05);
    expect(run.hands.keys).toEqual(fingering("p1", "p2"));
    expect(run.sounding).toMatchObject({ pitch: 69 });
  });
  it("dit si ce qu'on entend est juste, même quand la note suivante s'annonce", () => {
    const { audio, run, until } = begin();
    const long = run.timeline.notes[3]!;
    until(long.start);
    run.input(audio.now * 1000, blow(1));
    expect(run.right).toBe(true);
    // La note suivante est déjà montrée ; le do, lui, est encore bon.
    until(long.end - 0.05);
    expect(run.target).toBe(4);
    expect(run.right).toBe(true);
    until(run.timeline.notes[4]!.start + 0.1);
    expect(run.right).toBe(false);
  });
  it("Apprendre : mêmes pistons, nouveau souffle ; et la note jouée reste celle qu'on entend", () => {
    const { audio, run } = begin({ mode: "apprendre" });
    const wait = (): void => { for (let i = 0; i < 20; i++) { audio.now += 0.02; run.frame(audio.now * 1000); } };
    let breath = 0;
    for (const n of run.timeline.notes.slice(0, 12)) {
      expect(run.next).toBe(n.index);
      run.input(0, blow(++breath, ...valves(n.midi)));
      wait();
      expect(run.sounding).toEqual({ breath, pitch: n.midi });
      const [next, following] = [run.timeline.notes[run.next]!, run.next];
      // Sans rien changer, on n'avance pas, même si la note suivante se joue avec les mêmes pistons.
      if (valves(next.midi).join() === valves(n.midi).join()) { wait(); expect(run.next).toBe(following); }
    }
  });
});

describe("une partie au micro, avec un vrai instrument", () => {
  /** Le son fait le tour en 70 ms de plus que ce que le jeu sait déjà, et l'oreille met 60 ms à être sûre d'elle. */
  const LAG = 0.07, SURE = 0.06;
  const live = (over: Partial<RunOptions> = {}): RunOptions => options({ live: { lag: LAG }, ...over });
  /** Un musicien : chaque note part à son heure, mais le jeu ne l'apprend que plus tard. Rend ce que l'oreille savait attendre. */
  function musician(run: Run, audio: ReturnType<typeof fakeAudio>, stop = (): boolean => false): { note: number; awaited: readonly number[] }[] {
    const late: { due: number; ms: number; midi: number; breath: number }[] = [];
    const known: { note: number; awaited: readonly number[] }[] = [];
    let breath = 100, played = -1, zero = NaN;
    for (let i = 0; i < 40_000 && run.phase === "joue" && !stop(); i++) {
      audio.now += 0.01;
      const band = audio.bands.at(-1)!;
      const start = band.startAt - run.timeline.seconds(band.fromTick);
      if (start !== zero) { zero = start; played = -1; }
      const t = audio.heard() - zero;
      const note = run.timeline.notes.findLast((n) => n.start <= t + 1e-9);
      if (note && note.index !== played && t < note.end) {
        played = note.index;
        late.push({ due: audio.now + LAG + SURE, ms: audio.now * 1000, midi: note.midi, breath: ++breath });
      }
      // L'oreille entend le début de la note `LAG` plus tard : ce que le jeu attend est encore vrai à ce moment-là.
      const heard = run.timeline.notes.findLast((n) => n.start <= t - LAG + 1e-9);
      if (heard && known.at(-1)?.note !== heard.index) known.push({ note: heard.index, awaited: run.awaited });
      while (late[0] && late[0].due <= audio.now) {
        const { ms, midi, breath: b } = late.shift()!;
        run.input(ms, { state: { breath: b, pitch: midi }, keys: primaryFingering(midi) });
      }
      run.frame(audio.now * 1000);
    }
    return known;
  }

  it("juge chaque note à l'heure où elle est partie, même apprise en retard", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, live());
    run.start();
    musician(run, audio);
    expect(run.score.summary().counts).toEqual({ parfait: score.notes.length, bien: 0, juste: 0, raté: 0, couac: 0 });
    const heard = run.take.sounds.filter((s) => s.breath);
    expect(heard.length).toBe(score.notes.length);
    for (const [i, s] of heard.entries()) expect(Math.abs(s.at - run.timeline.notes[i]!.start)).toBeLessThan(0.011);
  });
  it("sans cette patience, elles seraient perdues", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    musician(run, audio);
    expect(run.score.summary().counts.parfait).toBeLessThan(score.notes.length / 2);
  });
  it("dit à l'oreille quelles notes peuvent sonner, et lesquelles se répètent", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, live());
    run.start();
    expect(run.awaited).toEqual([]);
    const known = musician(run, audio);
    expect(known.length).toBe(score.notes.length);
    for (const { note, awaited } of known) expect(awaited).toContain(score.notes[note]!.midi);
    // Deux la de suite : le second est attendu pendant que le premier finit.
    const again = score.notes.findIndex((n, i) => i > 0 && n.midi === score.notes[i - 1]!.midi);
    expect(known[again]!.awaited.filter((m) => m === score.notes[again]!.midi).length).toBeLessThanOrEqual(2);
    expect(Math.max(...known.map((k) => k.awaited.length))).toBeLessThanOrEqual(3);
  });
  it("un bruit dans la pièce n'est pas une faute", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, live());
    run.start();
    robot(run, audio, 0, 0.5);
    run.input(audio.now * 1000, { state: { breath: 7, pitch: 80 }, keys: new Set() });
    run.input(audio.now * 1000 + 20, { state: { breath: 0, pitch: 80 }, keys: new Set() });
    musician(run, audio);
    expect(run.score.summary().counts.couac).toBe(0);
    expect(run.couacs).toEqual([]);
  });
  it("en boucle, laisse à la dernière note le temps d'être entendue", () => {
    const audio = fakeAudio();
    // La dernière croche part 125 ms avant la fin du passage : on l'apprend quand il est déjà fini.
    const quick = compileScore({ ...couplet, bpm: 240, sections: [{ name: "Tout", from: 1, to: 2 }], preview: { from: 1, to: 2 }, melody: "r:4 F4:4 A4:4 r:8 Bb4:8 | C5:1", chords: "Ab | Ab" });
    const run = new Run(quick, audio, live({ mode: "entrainer", loop: true, toMeasure: 1 }));
    const laps: number[] = [];
    run.onLap = (s) => { laps.push(s.counts.raté); };
    run.start();
    musician(run, audio, () => laps.length > 2);
    expect(laps.every((missed) => missed === 0)).toBe(true);
  });
  it("après une pause, la note qu'on venait de jouer peut se rejouer", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, live());
    run.start();
    // On s'arrête juste après le début de la troisième note : le jeu ne l'a pas encore apprise.
    musician(run, audio, () => run.time >= run.timeline.notes[2]!.start + 0.1);
    run.pause();
    expect([...run.results.keys()]).toEqual([0, 1]);
    audio.now += 3;
    run.resume();
    musician(run, audio);
    expect(run.score.summary().counts.parfait).toBe(score.notes.length);
  });
  it("Apprendre : attend la note, et sait que la précédente peut encore sonner", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, live({ mode: "apprendre" }));
    run.start();
    const [first, second] = score.notes;
    expect(run.awaited).toEqual([first!.midi]);
    run.input(audio.now * 1000, { state: { breath: 1, pitch: first!.midi }, keys: primaryFingering(first!.midi) });
    expect(run.next).toBe(1);
    expect(run.awaited).toEqual([first!.midi, second!.midi]);
    // On ne tient rien : ce n'est pas la bonne note, même si la dernière jouée était celle-là.
    run.input(audio.now * 1000, { state: { breath: 0, pitch: second!.midi }, keys: new Set() });
    expect(run.right).toBe(false);
  });
});

describe("la réécoute", () => {
  /** Une partie avec du retard et deux fautes. */
  function played(over: Partial<RunOptions> = {}): { audio: ReturnType<typeof fakeAudio>; run: Run } {
    const audio = fakeAudio();
    const run = new Run(score, audio, options(over));
    run.start();
    const before = run.input.bind(run);
    run.input = (at, hands) => {
      const wrong = [3, 9].includes(run.next);
      before(at, wrong ? { ...hands, state: { ...hands.state, pitch: hands.state.pitch + 1 } } : hands);
    };
    robot(run, audio, 0.07);
    return { audio, run };
  }
  function replay(run: Run): { audio: ReturnType<typeof fakeAudio>; again: Run } {
    const audio = fakeAudio();
    const again = new Run(score, audio, { ...run.options, replay: run.take, latency: 0, loop: false });
    again.start();
    return { audio, again };
  }
  const watch = (run: Run, audio: ReturnType<typeof fakeAudio>, each?: () => void): void => {
    for (let i = 0; i < 20_000 && run.phase === "joue"; i++) { audio.now += 0.01; run.frame(audio.now * 1000); each?.(); }
  };

  it("date chaque note à l'heure jugée, sans le retard du haut-parleur ni celui du clavier", () => {
    const { run } = played({ latency: 0.02 });
    const [first] = run.take.sounds;
    // Le robot joue 70 ms après la note, dont 20 ms viennent du clavier.
    expect(first!.at - run.timeline.notes[0]!.start).toBeCloseTo(0.05, 1);
    expect(first!.pitch).toBe(run.timeline.notes[0]!.midi);
  });
  it("rejoue la même partie : mêmes mains, même son, mêmes notes ratées", () => {
    const { run } = played();
    expect(run.score.summary().counts.raté).toBe(2);
    const { audio, again } = replay(run);
    let finished = false;
    again.onFinish = () => { finished = true; };
    const hands = new Set<number>();
    watch(again, audio, () => hands.add(again.hands.state.pitch));
    expect(finished).toBe(true);
    expect(again.score.summary()).toEqual(run.score.summary());
    expect([...again.results]).toEqual([...run.results]);
    expect(hands.size).toBeGreaterThan(4);
    expect(audio.bands).toHaveLength(1);
    expect(audio.bands[0]).toMatchObject({ melody: false, countInBeats: 0 });
    expect(audio.takes[0]!.zero).toBeCloseTo(audio.bands[0]!.startAt, 9);
    expect(audio.takes[0]!.sounds.filter((s) => s.breath)).toHaveLength(run.take.sounds.filter((s) => s.breath).length);
    // Le sax du joueur, lui, se tait.
    expect(audio.played.every((s) => s.breath === 0)).toBe(true);
  });
  it("garde l'avance d'une première note partie avant l'orchestre", () => {
    const audio = fakeAudio();
    // Ce morceau-ci commence sur le premier temps.
    const straight = compileScore({ ...couplet, melody: couplet.melody.replace("r:4 F4:4", "F4:2") });
    const run = new Run(straight, audio, options());
    run.start();
    robot(run, audio, -0.12);
    const [first] = run.take.sounds;
    expect(first!.at).toBeCloseTo(-0.12, 1);
    const again = new Run(straight, audio, { ...run.options, replay: run.take });
    again.start();
    const [take] = audio.takes;
    expect(take!.sounds[0]!.at).toBeCloseTo(first!.at, 9);
    expect(take!.zero + first!.at).toBeGreaterThan(audio.now + 0.05);
  });
  it("part sans décompte, et n'écoute pas les mains", () => {
    const { run } = played();
    const { audio, again } = replay(run);
    expect(again.countdown).toBe(0);
    audio.now += 0.3;
    again.input(audio.now * 1000, { state: { breath: 99, pitch: 60 }, keys: new Set() });
    again.frame(audio.now * 1000);
    expect(audio.played.every((s) => s.breath === 0)).toBe(true);
    expect(again.hands.state.pitch).not.toBe(60);
  });
  it("dit de quoi en faire un fichier : l'orchestre sans la mélodie, et le joueur, à la même heure", () => {
    const { run } = played();
    const file = run.recording(0.3);
    expect(file.bands).toHaveLength(1);
    expect(file.bands[0]).toMatchObject({ timeline: run.timeline, fromTick: 0, toTick: score.ticks, startAt: 0.3, countInBeats: 0, melody: false, metronome: false });
    expect(file.takes).toHaveLength(1);
    expect(file.takes[0]!.zero).toBe(0.3);
    expect(file.takes[0]!.sounds.filter((s) => s.breath)).toEqual(run.take.sounds.filter((s) => s.breath));
    // Le dernier accord a le temps de s'éteindre.
    expect(file.seconds - 0.3 - run.timeline.duration).toBeGreaterThan(2);
    expect(file.seconds - 0.3 - run.timeline.duration).toBeLessThan(3);
  });
  it("oublie la pause", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options());
    run.start();
    robot(run, audio, 0, 6);
    const at = run.time;
    run.pause();
    audio.now += 5;
    run.resume();
    robot(run, audio);
    const times = run.take.sounds.map((s) => s.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.filter((t) => t >= at - 0.05 && t <= at + 0.05).length).toBeLessThanOrEqual(2);
    const { audio: other, again } = replay(run);
    watch(again, other);
    expect(again.score.summary().counts).toEqual(run.score.summary().counts);
  });
  it("s'arrête et reprend au début de la mesure", () => {
    const { run } = played();
    const { audio, again } = replay(run);
    for (let i = 0; i < 700; i++) { audio.now += 0.01; again.frame(audio.now * 1000); }
    again.pause();
    expect(audio.stopped).toBe(2);
    again.resume();
    const [, second] = audio.takes;
    expect(second!.sounds[0]!.at).toBeLessThanOrEqual(again.time + 0.5);
    expect(second!.sounds[0]!.at).toBeGreaterThan(again.time - 3);
    watch(again, audio);
    expect(again.score.summary()).toEqual(run.score.summary());
  });
  it("garde le dernier tour d'un entraînement en boucle", () => {
    const audio = fakeAudio();
    const run = new Run(score, audio, options({ mode: "entrainer", loop: true, toMeasure: 2 }));
    const takes: number[] = [];
    run.onLap = () => { takes.push(run.take.sounds.filter((s) => s.breath).length); if (run.laps === 2) run.stop(); };
    run.start();
    robot(run, audio);
    // Au deuxième tour, le robot tient encore sa dernière note pendant le décompte.
    expect(takes).toEqual([4, 5]);
  });
});

describe("une partie sur la musique du joueur", () => {
  /** Une demi-seconde par temps pendant huit mesures, puis tout ralentit. */
  const beats = Array.from({ length: 64 }, (_, i) => 0.3 + (i < 32 ? i * 0.5 : 16 + (i - 32) * 0.8));
  const recorded = compileScore({ ...couplet, recording: { id: "essai", file: "essai.mp3", seconds: 45, gain: 1, cents: 0, beats } });

  it("compte à la vitesse de l'endroit où elle part", () => {
    const audio = fakeAudio();
    const run = new Run(recorded, audio, options({ mode: "entrainer", fromMeasure: 11, toMeasure: 12 }));
    run.start();
    const [band] = audio.bands;
    // Quatre temps à 0,8 s, et non à la vitesse du début.
    expect(band!.startAt - audio.now).toBeCloseTo(4 * 0.8 + 0.15);
    expect(run.countdown).toBe(4);
    audio.now += 0.15 + 0.04 + 0.02;
    run.frame(audio.now * 1000);
    expect(run.countdown).toBe(4);
    audio.now += 0.8 * 3;
    run.frame(audio.now * 1000);
    expect(run.countdown).toBe(1);
  });
  it("bat la mesure avec elle, même quand sa vitesse change", () => {
    const audio = fakeAudio();
    const run = new Run(recorded, audio, options());
    run.start();
    audio.now = audio.bands[0]!.startAt + 0.04 + 16 + 4 * 0.8;
    run.frame(audio.now * 1000);
    expect(run.beat).toBeCloseTo(36);
  });
  it("se joue aussi juste que les autres", () => {
    const audio = fakeAudio();
    const run = new Run(recorded, audio, options());
    run.start();
    robot(run, audio);
    expect(run.score.summary().counts).toMatchObject({ parfait: recorded.notes.length, raté: 0 });
  });
});
