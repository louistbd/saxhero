import { describe, expect, it } from "vitest";
import { fingering } from "./keys";
import { joinSounds, recentPart, soundsBetween, Tape, type TakeSound } from "./take";

const hands = (breath: number, pitch: number): { state: { breath: number; pitch: number }; keys: ReturnType<typeof fingering> } => ({ state: { breath, pitch }, keys: fingering("g1") });

describe("la prise", () => {
  it("garde chaque changement de son à son heure, et rien d'autre", () => {
    const tape = new Tape();
    for (const [at, breath, pitch] of [[0, 0, 60], [1, 1, 70], [1.1, 1, 70], [1.5, 1, 72], [2, 0, 72], [2.1, 0, 60]] as const) tape.sound(at, { breath, pitch });
    expect(tape.take.sounds).toEqual([{ at: 1, breath: 1, pitch: 70 }, { at: 1.5, breath: 1, pitch: 72 }, { at: 2, breath: 0, pitch: 72 }]);
  });
  it("garde les mains et les verdicts", () => {
    const tape = new Tape();
    tape.hands(0.5, hands(1, 70));
    tape.verdict({ type: "couac", time: 0.6, pitch: 70 });
    expect(tape.take.hands).toEqual([{ at: 0.5, ...hands(1, 70) }]);
    expect(tape.take.verdicts).toEqual([{ type: "couac", time: 0.6, pitch: 70 }]);
  });
  it("ne revient jamais en arrière", () => {
    const tape = new Tape();
    tape.sound(1, { breath: 1, pitch: 70 });
    tape.sound(0.98, { breath: 2, pitch: 71 });
    expect(tape.take.sounds.map((s) => s.at)).toEqual([1, 1]);
  });
  it("saute les pauses : ce qu'on rejoue avant l'endroit de l'arrêt ne compte pas, sauf la note qu'on y tient", () => {
    const tape = new Tape();
    tape.sound(1, { breath: 1, pitch: 70 });
    tape.pause(3, 70);
    tape.sound(2, { breath: 2, pitch: 65 });
    tape.hands(2, hands(2, 65));
    tape.sound(2.5, { breath: 3, pitch: 67 });
    tape.hands(2.5, hands(3, 67));
    tape.sound(4, { breath: 0, pitch: 67 });
    expect(tape.take.sounds).toEqual([{ at: 1, breath: 1, pitch: 70 }, { at: 3, breath: 3, pitch: 67 }, { at: 4, breath: 0, pitch: 67 }]);
    expect(tape.take.hands).toEqual([{ at: 3, ...hands(3, 67) }]);
  });
  it("se tait pendant la pause si rien n'est repris", () => {
    const tape = new Tape();
    tape.sound(1, { breath: 1, pitch: 70 });
    tape.pause(3, 70);
    expect(tape.take.sounds.at(-1)).toEqual({ at: 3, breath: 0, pitch: 70 });
  });
});

describe("un morceau de prise", () => {
  const sounds: TakeSound[] = [{ at: 1, breath: 1, pitch: 70 }, { at: 2, breath: 0, pitch: 70 }, { at: 3, breath: 2, pitch: 72 }, { at: 5, breath: 0, pitch: 72 }, { at: 6, breath: 3, pitch: 74 }];
  it("reprend la note déjà en cours, et coupe celle qui dépasse", () => {
    expect(soundsBetween(sounds, 4, 6.5)).toEqual([{ at: 4, breath: 2, pitch: 72 }, { at: 5, breath: 0, pitch: 72 }, { at: 6, breath: 3, pitch: 74 }, { at: 6.5, breath: 0, pitch: 74 }]);
  });
  it("ne commence pas par un silence", () => {
    expect(soundsBetween(sounds, 2.5, 4)).toEqual([{ at: 3, breath: 2, pitch: 72 }, { at: 4, breath: 0, pitch: 72 }]);
  });
});

describe("ce qu'on réécoute d'une improvisation", () => {
  const notes = (...times: number[]): TakeSound[] => times.flatMap((at, i) => [{ at, breath: i + 1, pitch: 70 }, { at: at + 0.5, breath: 0, pitch: 70 }]);
  it("avec l'orchestre, part du début du tour où l'on a commencé à jouer", () => {
    expect(recentPart(notes(25, 28, 41), 120, 20)).toEqual({ from: 20, to: 41.5 });
  });
  it("si c'est long, garde les derniers tours entiers", () => {
    expect(recentPart(notes(5, 100, 199), 60, 20)).toEqual({ from: 140, to: 199.5 });
  });
  it("seul, part de la première note, ou de celle qui tient dans le temps voulu", () => {
    expect(recentPart(notes(25, 28, 41), 120)).toEqual({ from: 25, to: 41.5 });
    expect(recentPart(notes(5, 100, 199), 60)).toEqual({ from: 199, to: 199.5 });
  });
  it("n'a rien à dire si rien n'a sonné", () => {
    expect(recentPart([], 60, 20)).toBeUndefined();
  });
});

describe("des morceaux de prise qui se suivent", () => {
  const s = (at: number, breath: number, pitch: number, wrong?: boolean) => ({ at, breath, pitch, ...(wrong && { wrong }) });
  it("se mettent bout à bout", () => {
    expect(joinSounds([[s(0, 1, 60), s(1, 0, 60)], [], [s(3, 2, 62), s(4, 0, 62)]])).toEqual([s(0, 1, 60), s(1, 0, 60), s(3, 2, 62), s(4, 0, 62)]);
  });
  it("ne reprennent pas une note tenue de l'un à l'autre", () => {
    // Le deuxième morceau la voit une image plus tard.
    expect(joinSounds([[s(0, 1, 60), s(2, 0, 60)], [s(2.016, 1, 60), s(3, 0, 60)]])).toEqual([s(0, 1, 60), s(3, 0, 60)]);
    expect(joinSounds([[s(0, 1, 60), s(2, 0, 60)], [s(2, 1, 60), s(2.5, 1, 64), s(3, 0, 64)]])).toEqual([s(0, 1, 60), s(2.5, 1, 64), s(3, 0, 64)]);
  });
  it("gardent une nouvelle attaque, un autre son et une fausse note", () => {
    for (const next of [s(2.2, 2, 60), s(2, 1, 62), s(2, 1, 60, true)]) {
      expect(joinSounds([[s(0, 1, 60), s(2, 0, 60)], [next, s(3, 0, 60)]])).toEqual([s(0, 1, 60), ...(next.at > 2 ? [s(2, 0, 60)] : []), next, s(3, 0, 60)]);
    }
  });
});
