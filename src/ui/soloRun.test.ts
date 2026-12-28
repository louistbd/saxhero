import { describe, expect, it } from "vitest";
import { primaryFingering } from "../core/fingerings";
import { INSTRUMENTS } from "../core/instruments";
import { compileScore, TICKS, type SongSource } from "../core/notation";
import { tuneSong } from "../core/tune";
import { SONGS } from "../songs";
import { fakeAudio, type FakeAudio } from "./audio.fixture";
import { SoloRun, type SoloOptions } from "./soloRun";

/** Huit mesures à 120 : une mesure dure deux secondes. Alto : do devient la, sol 7 devient mi 7. */
const song: SongSource = {
  id: "essai", title: "Essai", credit: "", level: "Facile", mood: "", preview: { from: 1, to: 1 }, reed: "2", bpm: 120, beats: 4, beatUnit: 4, swing: 0.5, fifths: 3,
  melody: "A4:1 | B4:1 | A4:1 | B4:1 | A4:1 | B4:1 | A4:1 | A4:1", chords: "C | G7 | C | G7 | C | G7 | C | C",
  sections: [{ name: "Thème", from: 1, to: 8 }], style: "swing", arrangement: "groove | groove | groove | groove | groove | groove | groove | end",
};
const setup = (over: Partial<SoloOptions> = {}): { audio: FakeAudio; solo: SoloRun } => {
  const audio = fakeAudio();
  return { audio, solo: new SoloRun(audio, { song, latency: 0, ...over }) };
};
const zeroOf = (audio: FakeAudio): number => { const band = audio.bands.at(-1)!; return band.startAt - band.timeline.seconds(band.fromTick); };
const heard = (audio: FakeAudio): number => audio.heard() - zeroOf(audio);

interface Gesture { readonly at: number; readonly midi: number; readonly breath: number }
/** Avance image par image jusqu'à cet instant du morceau, en jouant ces gestes à leur heure. `breath` 0 : on se tait. */
function until(solo: SoloRun, audio: FakeAudio, t: number, gestures: readonly Gesture[] = []): void {
  const left = [...gestures];
  for (let i = 0; i < 200_000 && heard(audio) < t - 1e-9 && solo.phase === "joue"; i++) {
    audio.now += 0.01;
    while (left[0] && left[0].at <= heard(audio) + 1e-9) {
      const { midi, breath } = left.shift()!;
      // Le geste arrive à son heure, et le son part aussitôt.
      const pitch = midi;
      solo.hands(audio.now * 1000, { state: { breath, pitch }, keys: primaryFingering(midi) });
      solo.gesture(audio.now * 1000, breath, pitch);
      solo.sound(audio.now * 1000, { breath, pitch });
    }
    solo.frame(audio.now * 1000);
  }
}
/** Une note : ses deux gestes. */
let breaths = 0;
const note = (midi: number, at: number, seconds: number): Gesture[] => [{ at, midi, breath: ++breaths }, { at: at + seconds, midi, breath: 0 }];
const written = (solo: SoloRun): string[] => solo.page.score.notes.map((n) => `${n.midi}@${n.tick / TICKS}+${n.ticks / TICKS}`);

describe("improviser", () => {
  it("compte une mesure, puis l'orchestre joue tout le morceau une seule fois, sans sa mélodie", () => {
    const { audio, solo } = setup();
    expect(solo.phase).toBe("pret");
    solo.start();
    expect(audio.bands).toHaveLength(1);
    expect(audio.bands[0]).toMatchObject({ fromTick: 0, toTick: 8 * 192, countInBeats: 4, melody: false, metronome: false });
    // L'orchestre lit l'arrangement du morceau, pas la page du joueur.
    expect(audio.bands[0]!.timeline.score.song).toBe(song);
    expect(solo.countdown).toBe(4);
    until(solo, audio, -0.9);
    expect(solo.countdown).toBe(2);
    until(solo, audio, 0.1);
    expect(solo.countdown).toBe(0);
    until(solo, audio, 60);
    expect(solo.phase).toBe("fini");
    expect(audio.bands).toHaveLength(1);
  });

  it("deux temps par mesure se comptent sur deux mesures, comme dans le jeu", () => {
    const two = SONGS.find((s) => s.beats === 2)!;
    const { audio, solo } = setup({ song: two });
    solo.start();
    expect(audio.bands[0]!.countInBeats).toBe(4);
  });

  it("la page est blanche, puis ce qu'on joue s'y écrit, sans attendre la fin de la note", () => {
    const { audio, solo } = setup();
    expect(written(solo)).toEqual([]);
    expect(solo.page.score.measures).toHaveLength(8);
    solo.start();
    const line = [...note(69, 2, 0.45), ...note(71, 2.5, 0.45), ...note(73, 3, 0.95)];
    until(solo, audio, 2.3, line);
    expect(written(solo)).toEqual(["69@4+1"]);
    until(solo, audio, 5, line.slice(1));
    expect(written(solo)).toEqual(["69@4+1", "71@5+1", "73@6+2"]);
  });

  it("sur la musique du joueur, les notes tombent sur les temps du disque, même s'il accélère", () => {
    const beats = Array.from({ length: 33 }, (_, i) => 0.3 + i * 0.55 - i * i * 0.003);
    const music = tuneSong({
      title: "À moi", beats: 4, bpm: Math.round((60 * 32) / (beats[32]! - beats[0]!)), style: "soul", times: 1, swing: 0.5, notes: [{ midi: 69, tick: 0, ticks: 48 }, { midi: 69, tick: 5 * 192, ticks: 192 }],
      recording: { id: "a", file: "a.mp3", seconds: 40, gain: 1, cents: 0, beats, chords: beats.slice(1).map((_, i) => (i % 8 < 4 ? "C" : "G7")) },
    });
    const { audio, solo } = setup({ song: music });
    solo.start();
    const band = audio.bands[0]!;
    expect(band).toMatchObject({ countInBeats: 4, melody: false });
    // Le décompte bat à la vitesse du disque.
    expect(band.startAt - audio.now).toBeCloseTo(4 * 0.55, 0);
    const at = (beat: number): number => band.timeline.seconds(beat * TICKS);
    const line = [[69, 1, 1], [71, 2, 0.5], [73, 2.5, 1.5], [74, 17, 1], [76, 18, 0.5], [78, 18.5, 0.5], [74, 27, 2]].flatMap(([midi, beat, long]) => note(midi!, at(beat!), at(beat! + long!) - at(beat!) - 0.03));
    until(solo, audio, at(31), line);
    expect(written(solo)).toEqual(["69@1+1", "71@2+0.5", "73@2.5+1.5", "74@17+1", "76@18+0.5", "78@18.5+0.5", "74@27+2"]);
  });

  it("les notes de l'accord passent au vert, les autres restent noires : il n'y a pas de fausse note", () => {
    const { audio, solo } = setup();
    solo.start();
    // Mesure 1, sur la : la, si, do♯. Mesure 2, sur mi 7 : si.
    until(solo, audio, 4, [...note(69, 0, 0.45), ...note(71, 0.5, 0.45), ...note(73, 1, 0.45), ...note(71, 2, 0.45)]);
    expect([...solo.results.keys()]).toEqual([0, 2, 3]);
    expect([...solo.results.values()].every((r) => r.outcome !== "raté")).toBe(true);
  });

  it("dit si la note du moment va avec l'accord du moment", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 1, note(69, 0.5, 3));
    expect(solo.harmony.name).toBe("la");
    expect(solo.right).toBe(true);
    until(solo, audio, 2.5);
    expect(solo.harmony.name).toBe("mi\u00a07");
    expect(solo.right).toBe(false);
  });

  it("montre les notes de l'accord à l'octave où joue le joueur, sans jamais les déplacer pendant un accord", () => {
    const { audio, solo } = setup();
    solo.start();
    expect(solo.up).toBe(0);
    // Une mesure par accord, de deux secondes : il monte pendant la première.
    until(solo, audio, 1.9, note(81, 0.5, 0.9));
    expect(solo.up).toBe(0);
    until(solo, audio, 2.1);
    expect(solo.up).toBe(12);
    // Il se tait : rien ne bouge.
    until(solo, audio, 4.1);
    expect(solo.up).toBe(12);
    // Une note en bas au milieu de beaucoup d'autres en haut ne change rien.
    until(solo, audio, 6.1, [...note(81, 4.2, 1), ...note(69, 5.4, 0.2)]);
    expect(solo.up).toBe(12);
    until(solo, audio, 8.1, note(69, 6.5, 1));
    expect(solo.up).toBe(0);
  });

  it("la pause coupe la note ; on reprend au début de la mesure, et rien de ce qui était écrit ne change", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 5, [...note(69, 2, 0.45), { at: 4, midi: 71, breath: 900 }]);
    solo.pause();
    expect(solo.phase).toBe("pause");
    expect(audio.stopped).toBe(1);
    const before = written(solo);
    expect(before).toEqual(["69@4+1", "71@8+2"]);
    audio.now += 30;
    solo.resume();
    expect(audio.bands).toHaveLength(2);
    expect(audio.bands[1]).toMatchObject({ fromTick: 2 * 192, toTick: 8 * 192, countInBeats: 4 });
    // Avant l'endroit de la pause, on joue pour s'échauffer : ça ne compte pas.
    until(solo, audio, 4.9, note(74, 4.2, 0.3));
    expect(written(solo)).toEqual(before);
    until(solo, audio, 7, note(73, 5.5, 0.45));
    expect(written(solo)).toEqual([...before, "73@11+1"]);
  });

  it("une note tenue pendant la reprise s'écrit à partir de l'endroit de la pause", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 5);
    solo.pause();
    solo.resume();
    until(solo, audio, 7, note(73, 4.5, 1.45));
    expect(written(solo)).toEqual(["73@10+2"]);
    expect(solo.take.sounds.map((s) => [s.breath > 0, Math.round(s.at * 10) / 10])).toEqual([[true, 5], [false, 6]]);
  });

  it("à la fin, compte les notes et celles de l'accord", () => {
    const { audio, solo } = setup();
    let finished = 0;
    solo.onFinish = () => { finished++; };
    solo.start();
    until(solo, audio, 60, [...note(69, 0, 0.45), ...note(71, 0.5, 0.45), ...note(73, 1, 0.45), ...note(71, 2, 0.45)]);
    expect(finished).toBe(1);
    expect(solo.summary).toEqual({ notes: 4, inside: 3 });
  });

  it("toutes les notes sont là à la fin, même celles sorties de la page depuis longtemps", () => {
    const { audio, solo } = setup();
    solo.start();
    const line = Array.from({ length: 60 }, (_, i) => note(69 + (i % 2) * 2, i * 0.25, 0.2)).flat();
    until(solo, audio, 60, line);
    expect(solo.summary.notes).toBe(60);
    expect(solo.page.score.notes).toHaveLength(60);
  });

  it("peut s'arrêter avant la fin du morceau", () => {
    const { audio, solo } = setup();
    let finished = 0;
    solo.onFinish = () => { finished++; };
    solo.start();
    until(solo, audio, 3, note(69, 0, 0.45));
    solo.pause();
    solo.finish();
    expect(finished).toBe(1);
    expect(solo.phase).toBe("fini");
    expect(solo.summary.notes).toBe(1);
  });

  it("se réécoute avec le même orchestre : la page est écrite d'avance, et les mains rejouent", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 60, [...note(69, 0, 0.45), ...note(71, 0.5, 0.45)]);
    const again = new SoloRun(audio, { song, latency: 0.05, replay: solo });
    again.start();
    expect(audio.bands.at(-1)).toMatchObject({ fromTick: 0, countInBeats: 0, melody: false });
    expect(audio.takes).toHaveLength(1);
    expect(audio.takes[0]!.sounds.filter((s) => s.breath).map((s) => s.pitch)).toEqual([69, 71]);
    expect(audio.takes[0]!.zero).toBeCloseTo(zeroOf(audio));
    expect(again.countdown).toBe(0);
    expect(written(again)).toEqual(["69@0+1", "71@1+1"]);
    until(again, audio, 0.2);
    expect(again.sounding).toMatchObject({ breath: expect.any(Number), pitch: 69 });
    expect(again.held.keys).toEqual(primaryFingering(69));
    // Les gestes du joueur ne changent rien à ce qu'on réécoute.
    until(again, audio, 3, note(80, 1, 0.45));
    expect(written(again)).toEqual(["69@0+1", "71@1+1"]);
    let done = 0;
    again.onFinish = () => { done++; };
    until(again, audio, 60);
    expect(done).toBe(1);
  });

  it("se garde en fichier son, avec l'orchestre du début à la fin", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 60, note(69, 0, 0.45));
    const file = solo.recording(0.3);
    expect(file.bands).toEqual([expect.objectContaining({ fromTick: 0, toTick: 8 * 192, startAt: 0.3, countInBeats: 0, melody: false })]);
    expect(file.takes[0]).toMatchObject({ zero: 0.3 });
    expect(file.takes[0]!.sounds.some((s) => s.pitch === 69)).toBe(true);
    expect(file.seconds).toBeGreaterThan(16 + 0.3);
  });

  it("arrêté avant la fin, le fichier et la réécoute s'arrêtent avec lui, au bout de la mesure", () => {
    const { audio, solo } = setup();
    solo.start();
    until(solo, audio, 5, note(69, 0, 0.45));
    solo.pause();
    solo.finish();
    expect(solo.recording(0).bands[0]).toMatchObject({ fromTick: 0, toTick: 3 * 192 });
    expect(solo.recording(0).seconds).toBeLessThan(6 + 3.5);
    const again = new SoloRun(audio, { song, latency: 0, replay: solo });
    again.start();
    expect(audio.bands.at(-1)).toMatchObject({ toTick: 3 * 192 });
    until(again, audio, 60);
    expect(again.time).toBeLessThan(6 + 2);
  });

  it("le retard du clavier est retiré de ce qui s'écrit", () => {
    const { audio, solo } = setup({ latency: 0.25 });
    solo.start();
    until(solo, audio, 3, note(69, 1.25, 0.45));
    expect(written(solo)).toEqual(["69@2+1"]);
  });

  it("marche sur tous les morceaux du jeu, au sax comme à la trompette", () => {
    for (const source of SONGS) {
      const { audio, solo } = setup({ song: source });
      solo.start();
      until(solo, audio, 0.5, note(69, 0, 0.3));
      expect(solo.page.score.measures.length, source.title).toBe(compileScore(source).measures.length);
      expect(solo.page.score.notes.length, source.title).toBe(1);
      solo.stop();
    }
    expect(INSTRUMENTS.trompette.lowest).toBeLessThan(60);
  });
});
