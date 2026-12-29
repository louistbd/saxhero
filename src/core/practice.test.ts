import { describe, expect, it } from "vitest";
import { WaitingGuide, type GuideResult } from "./practice";
import type { PlayerState } from "./judge";
import { fingering } from "./keys";
import type { TimedNote } from "./notation";
import { trumpetNotes } from "./trumpet";

const N = (...list: [number, number, number][]): TimedNote[] =>
  list.map(([midi, start, end], index) => ({ index, midi, start, end }));

describe("mode Apprendre : le jeu attend", () => {
  const notes = N([72, 0, 1], [72, 1, 2], [74, 2, 3]);
  it("n'avance que sur la bonne note soufflée", () => {
    const g = new WaitingGuide(notes, { autoBreath: false });
    expect(g.input(0, { breath: 0, pitch: 72 })).toBe("attend");
    expect(g.input(0.1, { breath: 1, pitch: 74 })).toBe("fausse");
    expect(g.input(0.5, { breath: 1, pitch: 72 })).toBe("juste");
    expect(g.index).toBe(1);
  });
  it("demande un nouveau souffle pour répéter la même note", () => {
    const g = new WaitingGuide(notes, { autoBreath: false });
    g.input(0, { breath: 1, pitch: 72 });
    expect(g.input(5, { breath: 1, pitch: 72 })).toBe("attend");
    expect(g.input(5.1, { breath: 2, pitch: 72 })).toBe("juste");
    expect(g.input(5.6, { breath: 2, pitch: 74 })).toBe("juste");
    expect(g.done).toBe(true);
  });
  it("en souffle automatique, laisse sonner la note avant de passer à la suivante", () => {
    const g = new WaitingGuide(notes, { autoBreath: true });
    expect(g.input(0, { breath: 0, pitch: 72 })).toBe("juste");
    expect(g.input(0.05, { breath: 0, pitch: 72 })).toBe("attend");
    expect(g.input(2, { breath: 0, pitch: 72 })).toBe("juste");
  });
  it("avec un orchestre, une note répétée au souffle automatique attend son tour ; une autre part dès que les doigts y sont", () => {
    const g = new WaitingGuide(notes, { autoBreath: true });
    g.input(0, { breath: 0, pitch: 72 });
    g.hold(3);
    expect(g.input(2.9, { breath: 0, pitch: 72 })).toBe("attend");
    expect(g.input(3, { breath: 0, pitch: 72 })).toBe("juste");
    g.hold(9);
    expect(g.input(4, { breath: 0, pitch: 74 })).toBe("juste");
  });
  it("à la trompette, les bons pistons suffisent, mais mêmes pistons veut dire nouveau souffle", () => {
    const [open, first] = [trumpetNotes(fingering()), trumpetNotes(fingering("p1"))];
    const g = new WaitingGuide(N([72, 0, 1], [67, 1, 2], [65, 2, 3]), { autoBreath: false });
    expect(g.input(0, { breath: 1, pitch: 0, pitches: first })).toBe("fausse");
    expect(g.input(1, { breath: 1, pitch: 0, pitches: open })).toBe("juste");
    expect(g.input(2, { breath: 1, pitch: 0, pitches: open })).toBe("attend");
    expect(g.input(3, { breath: 2, pitch: 0, pitches: open })).toBe("juste");
    expect(g.input(4, { breath: 2, pitch: 0, pitches: first })).toBe("juste");
    expect(g.done).toBe(true);
  });
});

describe("mode Apprendre, quand le clavier plein ne dit pas toutes les touches", () => {
  const RE = 62, RE2 = 74, MI2 = 76, SOL = 67;
  const beyond = [60, RE2];
  const full = (pitch: number, narrow = false): PlayerState => ({ breath: 0, pitch, beyond, ...(narrow && { narrow }) });
  const seen = (pitch: number): PlayerState => ({ breath: 0, pitch });
  /** Garde ces doigts de `from` à `to`, image par image. Rend le premier résultat autre que « attend » et « fausse », et son heure. */
  function hold(g: WaitingGuide, state: PlayerState, from: number, to: number): [GuideResult, number] | undefined {
    for (let t = from; t < to; t += 0.01) {
      const result = g.input(t, state);
      if (result === "juste" || result === "admise") return [result, t];
    }
    return undefined;
  }
  const start = (...midis: number[]): WaitingGuide => new WaitingGuide(N(...midis.map((m, i) => [m, i, i + 1] as [number, number, number])), { autoBreath: true });

  it("si l'on sait que le clavier s'arrête là, la note passe dès que les doigts sont posés", () => {
    const g = start(RE2);
    expect(hold(g, seen(SOL), 0, 1)).toBeUndefined();
    const [result, at] = hold(g, full(RE, true), 1, 3)!;
    expect(result).toBe("juste");
    expect(at).toBeGreaterThan(1.05);
    expect(at).toBeLessThan(1.1);
  });
  it("si les doigts n'avaient rien à montrer, elle laisse le temps de faire le geste", () => {
    const g = start(MI2, RE2);
    // La sixième touche du mi remplit déjà le clavier : celle qui s'ajoute pour le ré ne se verra pas.
    expect(hold(g, full(MI2, true), 0, 1)).toEqual(["juste", 0]);
    const [, at] = hold(g, full(MI2, true), 0.01, 3)!;
    expect(at).toBeGreaterThan(0.9);
    expect(at).toBeLessThan(1.1);
  });
  it("sans rien savoir du clavier, elle ne passe pas toute seule : il manque peut-être vraiment une touche", () => {
    expect(hold(start(RE2), full(RE), 0, 4)).toBeUndefined();
  });
  it("relever les doigts et les reposer suffit alors à se faire croire", () => {
    const g = start(RE2);
    hold(g, full(RE), 0, 1);
    hold(g, seen(73), 1, 1.5);
    const [result, at] = hold(g, full(RE), 1.5, 3)!;
    expect(result).toBe("admise");
    expect(at).toBeLessThan(1.6);
  });
  it("des doigts qui se posent l'un après l'autre ne comptent pas pour deux essais", () => {
    const g = start(RE2);
    hold(g, full(MI2), 0, 0.05);
    hold(g, seen(65), 0.05, 0.1);
    expect(hold(g, full(RE), 0.1, 3)).toBeUndefined();
  });
  it("rester longtemps sans bouger aussi : on ne bloque personne", () => {
    const [result, at] = hold(start(RE2), full(RE), 0, 9)!;
    expect(result).toBe("admise");
    expect(at).toBeCloseTo(5, 1);
  });
  it("la même grande note, encore : plus de doute", () => {
    const g = start(RE2, RE2);
    expect(hold(g, full(RE, true), 0, 1)![1]).toBeLessThan(0.1);
    expect(hold(g, full(RE), 0.1, 3)![1]).toBeCloseTo(0.67, 1);
  });
  it("une note que le clavier plein dit bien n'attend pas", () => {
    expect(hold(start(RE), full(RE), 0, 1)).toEqual(["juste", 0]);
    expect(start(SOL).input(0, full(RE))).toBe("fausse");
  });
});
