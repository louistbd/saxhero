import { describe, expect, it } from "vitest";
import { Judge, windowsFor, type JudgeEvent } from "./judge";
import type { TimedNote } from "./notation";

/** Notes [midi, début, fin] en secondes. */
const N = (...list: [number, number, number][]): TimedNote[] =>
  list.map(([midi, start, end], index) => ({ index, midi, start, end }));
const C = 72, D = 74, E = 76;

/** Rejoue une suite de gestes [instant, souffle (numéro, 0 = coupé), hauteur]. */
function play(notes: TimedNote[], gestures: [number, number, number][], opts: { autoBreath?: boolean; until?: number } = {}): JudgeEvent[] {
  const j = new Judge(notes, { autoBreath: opts.autoBreath ?? false });
  const out: JudgeEvent[] = [];
  for (const [t, breath, pitch] of gestures) out.push(...j.advance(t), ...j.input(t, { breath, pitch }));
  out.push(...j.advance(opts.until ?? 100));
  return out;
}
const kinds = (e: JudgeEvent[]): string[] => e.map((x) => (x.type === "hit" ? x.grade : x.type === "miss" ? `raté:${x.reason}` : x.type));

describe("début de note", () => {
  const one = N([C, 1, 2]);
  it("classe selon l'écart", () => {
    const grade = (dt: number): string => kinds(play(one, [[0, 0, C], [1 + dt, 1, C], [2, 0, C]]))[0]!;
    expect(grade(0)).toBe("parfait");
    expect(grade(-0.054)).toBe("parfait");
    expect(grade(0.1)).toBe("bien");
    expect(grade(-0.16)).toBe("juste");
  });
  it("prend le plus tardif du souffle et du doigté", () => {
    // Souffle à l'heure, doigté 80 ms en retard.
    const late = play(one, [[1, 1, D], [1.08, 1, C], [2, 0, C]]);
    expect(late[0]).toMatchObject({ type: "hit", grade: "bien" });
    expect((late[0] as { delta: number }).delta).toBeCloseTo(0.08);
    // Doigté prêt longtemps avant, souffle à l'heure.
    expect(kinds(play(one, [[0.2, 0, C], [1, 1, C], [2, 0, C]]))[0]).toBe("parfait");
  });
  it("compte ratée une note jouée avec le mauvais doigté, sans ajouter de couac", () => {
    expect(kinds(play(one, [[1, 1, D], [2, 0, D]]))).toEqual(["raté:fausse"]);
  });
  it("compte ratée une note oubliée", () => {
    expect(kinds(play(one, []))).toEqual(["raté:silence"]);
  });
});

describe("couacs", () => {
  it("un souffle loin de toute note est un couac", () => {
    expect(kinds(play(N([C, 2, 3]), [[1, 1, C], [1.2, 0, C], [2, 2, C], [3, 0, C]]))).toEqual(["couac", "parfait", "held"]);
  });
  it("reprendre son souffle sur la note qu'on tient n'est pas un couac", () => {
    expect(kinds(play(N([C, 1, 3]), [[1, 1, C], [2, 0, C], [2.1, 2, C], [3, 0, C]]))).toEqual(["parfait", "held"]);
  });
});

describe("liaisons et répétitions", () => {
  it("lie deux notes différentes sans recouper le souffle", () => {
    const e = play(N([C, 1, 1.5], [D, 1.5, 2], [E, 2, 2.5]), [[1, 1, C], [1.5, 1, D], [2.02, 1, E], [2.5, 0, E]]);
    expect(kinds(e).filter((k) => k !== "held")).toEqual(["parfait", "parfait", "parfait"]);
  });
  it("ignore les notes de passage pendant que les doigts bougent", () => {
    const e = play(N([C, 1, 1.5], [D, 1.5, 2]), [[1, 1, C], [1.48, 1, 71], [1.49, 1, 69], [1.505, 1, D], [2, 0, D]]);
    expect(kinds(e)).not.toContain("couac");
    expect(kinds(e).filter((k) => k !== "held")).toEqual(["parfait", "parfait"]);
  });
  it("exige un nouveau souffle pour répéter la même note", () => {
    const notes = N([C, 1, 1.5], [C, 1.5, 2]);
    expect(kinds(play(notes, [[1, 1, C], [2, 0, C]]))).toContain("raté:liée");
    expect(kinds(play(notes, [[1, 1, C], [1.49, 1, D], [1.5, 1, C], [2, 0, C]]))).toContain("raté:liée");
    expect(kinds(play(notes, [[1, 1, C], [1.45, 0, C], [1.5, 2, C], [2, 0, C]])).filter((k) => k !== "held")).toEqual(["parfait", "parfait"]);
  });
  it("ne revient pas en arrière : jouer la suivante abandonne la précédente", () => {
    const e = play(N([C, 1, 1.1], [D, 1.1, 1.6]), [[1.09, 1, D], [1.6, 0, D]]);
    expect(kinds(e).slice(0, 2)).toEqual(["raté:silence", "parfait"]);
  });
});

describe("tenue", () => {
  const held = (gestures: [number, number, number][], notes = N([C, 1, 3])): number => {
    const e = play(notes, gestures).find((x) => x.type === "held");
    return e?.type === "held" ? e.ratio : Number.NaN;
  };
  it("vaut 1 si on tient, même en lâchant un peu avant la fin", () => {
    expect(held([[1, 1, C], [3, 0, C]])).toBe(1);
    expect(held([[1, 1, C], [2.75, 0, C]])).toBe(1);
  });
  it("baisse si on lâche tôt ou si le doigté devient faux", () => {
    expect(held([[1, 1, C], [2, 0, C]])).toBeGreaterThan(0.5);
    expect(held([[1, 1, C], [2, 0, C]])).toBeLessThan(0.7);
    expect(held([[1, 1, C], [1.5, 1, D], [3, 0, D]])).toBeLessThan(0.4);
  });
  it("reste pleine avec une image qui saute", () => {
    expect(held([[1, 1, C], [9, 0, C]])).toBe(1);
  });
});

describe("fin du morceau", () => {
  it("clôt tout quand le temps est infini", () => {
    const j = new Judge(N([C, 1, 2], [D, 2, 3]), { autoBreath: false });
    expect(kinds(j.advance(Infinity))).toEqual(["raté:silence", "raté:silence"]);
    expect(j.done).toBe(true);
    expect(j.advance(Infinity)).toEqual([]);
  });
});

describe("notes courtes", () => {
  it("resserre les fenêtres sans devenir injouable", () => {
    const long = windowsFor(N([C, 0, 1], [D, 1, 2], [E, 2, 3]), 1);
    const short = windowsFor(N([C, 0, 0.19], [D, 0.19, 0.38], [E, 0.38, 0.57]), 1);
    expect(long).toEqual({ parfait: 0.055, bien: 0.11, juste: 0.17 });
    expect(short.juste).toBeCloseTo(0.095);
    expect(short.bien).toBeLessThan(short.juste);
    expect(short.parfait).toBeLessThan(short.bien);
    expect(windowsFor(N([C, 0, 0.05], [D, 0.05, 0.1]), 0).juste).toBe(0.08);
  });
});

describe("souffle automatique (débutant)", () => {
  const notes = N([C, 1, 2], [C, 2, 3], [D, 3, 4]);
  it("attaque à l'heure si les doigts sont prêts, même sur une note répétée", () => {
    const e = play(notes, [[0, 0, C], [2.9, 0, D]], { autoBreath: true });
    expect(kinds(e).filter((k) => k !== "held")).toEqual(["parfait", "parfait", "parfait"]);
  });
  it("note le retard des doigts", () => {
    const e = play(notes, [[0, 0, D], [1.15, 0, C], [2.5, 0, D]], { autoBreath: true });
    expect(kinds(e)[0]).toBe("juste");
  });
  it("ne fait jamais de couac", () => {
    expect(kinds(play(notes, [[0.1, 0, D], [0.3, 0, E]], { autoBreath: true }))).not.toContain("couac");
  });
});
