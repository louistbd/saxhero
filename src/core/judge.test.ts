import { describe, expect, it } from "vitest";
import { Judge, windowsFor, type JudgeEvent, type PlayerState } from "./judge";
import { fingering, type Valve } from "./keys";
import type { TimedNote } from "./notation";
import { trumpetNotes } from "./trumpet";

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

describe("un clavier plein, qui ne dit pas toutes les touches", () => {
  const RE = 62, RE2 = 74, SOL = 67;
  const beyond = [60, RE2];
  /** Rejoue des gestes [instant, ce que dit le clavier]. */
  function hear(notes: TimedNote[], gestures: [number, PlayerState][], autoBreath = true): JudgeEvent[] {
    const j = new Judge(notes, { autoBreath });
    return [...gestures.flatMap(([t, state]) => j.input(t, state)), ...j.advance(100)];
  }
  it("un grand doigté compte juste, et sa tenue aussi", () => {
    const e = hear(N([RE2, 1, 2]), [[0.9, { breath: 0, pitch: RE, beyond }]]);
    expect(kinds(e)).toEqual(["parfait", "held"]);
    expect(e[1]).toMatchObject({ ratio: 1 });
    expect(kinds(hear(N([RE2, 1, 2]), [[1, { breath: 1, pitch: RE, beyond }], [2, { breath: 0, pitch: RE }]], false))).toEqual(["parfait", "held"]);
  });
  it("du ré grave au ré médium, rien ne bouge : les deux comptent", () => {
    expect(kinds(hear(N([RE, 1, 2], [RE2, 2, 3], [RE, 3, 4]), [[0.9, { breath: 0, pitch: RE, beyond }]]))).toEqual(["parfait", "held", "parfait", "held", "parfait", "held"]);
  });
  it("la note part quand le clavier se remplit, même si la hauteur qu'on voit ne change pas", () => {
    const e = hear(N([RE2, 1, 2]), [[0.9, { breath: 0, pitch: 64 }], [1.08, { breath: 0, pitch: 64, beyond }]]);
    expect(e[0]).toMatchObject({ type: "hit", grade: "bien" });
    expect((e[0] as { delta: number }).delta).toBeCloseTo(0.08);
  });
  it("une note que ces doigts ne peuvent pas faire reste fausse", () => {
    expect(kinds(hear(N([SOL, 1, 2]), [[0.9, { breath: 0, pitch: RE, beyond }]]))).toEqual(["raté:fausse"]);
    expect(kinds(hear(N([RE2, 1, 2]), [[0.9, { breath: 0, pitch: RE }]]))).toEqual(["raté:fausse"]);
  });
  it("reprendre son souffle sur un grand doigté n'est pas un couac", () => {
    const e = hear(N([RE2, 1, 3]), [[1, { breath: 1, pitch: RE, beyond }], [2, { breath: 0, pitch: RE }], [2.1, { breath: 2, pitch: RE, beyond }], [3, { breath: 0, pitch: RE }]], false);
    expect(kinds(e)).toEqual(["parfait", "held"]);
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

describe("doigté de passage", () => {
  const two = N([C, 1, 1.5], [D, 1.5, 2]);
  it("traverser la bonne note en allant vers une mauvaise ne compte pas", () => {
    // Attendu do puis ré : au moment du ré, les doigts passent par lui et s'arrêtent sur mi.
    expect(kinds(play(two, [[1, 1, C], [1.5, 1, D], [1.51, 1, E], [2, 0, E]])).filter((k) => k !== "held")).toEqual(["parfait", "raté:fausse"]);
    expect(kinds(play(two, [[0, 0, C], [1.5, 0, D], [1.51, 0, E]], { autoBreath: true })).filter((k) => k !== "held")).toEqual(["parfait", "raté:fausse"]);
  });
  it("traverser la note suivante n'abandonne pas celle du moment", () => {
    const e = play(N([C, 1, 1.1], [D, 1.1, 1.6]), [[1.03, 1, D], [1.04, 1, C], [1.12, 1, D], [1.6, 0, D]]);
    expect(e.filter((x) => x.type === "hit").map((x) => x.time)).toEqual([1.04, 1.12]);
  });
  it("s'y poser compte, à l'heure où les doigts sont arrivés, et la tenue part de là", () => {
    const e = play(two, [[1, 1, C], [1.5, 1, D], [2, 0, D]]);
    expect(e.find((x) => x.type === "hit" && x.note === 1)).toMatchObject({ grade: "parfait", time: 1.5 });
    expect(e.filter((x) => x.type === "held").map((x) => (x.type === "held" ? x.ratio : 0))).toEqual([1, 1]);
  });
  it("une note piquée, souffle coupé aussitôt, compte", () => {
    expect(kinds(play(two, [[1, 1, C], [1.02, 0, C]]))[0]).toBe("parfait");
  });
  it("les doigts posés juste avant l'heure comptent à l'heure", () => {
    const e = play(two, [[0.99, 0, C], [1.5, 0, D]], { autoBreath: true });
    expect(e[0]).toMatchObject({ type: "hit", note: 0, time: 1, grade: "parfait" });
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

describe("trompette, lèvres automatiques", () => {
  const G4 = 67, F4 = 65, A4 = 69;
  /** Rejoue des gestes [instant, souffle, pistons], et note après chacun la hauteur que prennent les lèvres. */
  function blow(notes: TimedNote[], gestures: [number, number, string][]): { kinds: string[]; heard: number[] } {
    const j = new Judge(notes, { autoBreath: false });
    const events: JudgeEvent[] = [], heard: number[] = [];
    for (const [t, breath, valves] of gestures) {
      const pitches = trumpetNotes(fingering(...[...valves].map((v) => `p${v}` as Valve)));
      events.push(...j.input(t, { breath, pitch: 0, pitches }));
      heard.push(j.pitch);
    }
    events.push(...j.advance(100));
    return { kinds: kinds(events).filter((k) => k !== "held"), heard };
  }
  it("les pistons suffisent : les lèvres vont chercher la note attendue", () => {
    const { kinds, heard } = blow(N([C, 1, 1.5], [G4, 1.5, 2], [E, 2, 2.5], [F4, 2.5, 3]), [[1, 1, ""], [1.5, 2, ""], [2, 3, ""], [2.5, 4, "1"], [3, 0, "1"]]);
    expect(kinds).toEqual(["parfait", "parfait", "parfait", "parfait"]);
    expect(heard.slice(0, 4)).toEqual([C, G4, E, F4]);
  });
  it("demande un nouveau souffle entre deux notes de mêmes pistons", () => {
    expect(blow(N([C, 1, 1.5], [G4, 1.5, 2]), [[1, 1, ""], [2, 0, ""]]).kinds).toEqual(["parfait", "raté:liée"]);
  });
  it("lie deux notes quand les pistons changent", () => {
    const { kinds, heard } = blow(N([C, 1, 1.5], [D, 1.5, 2], [C, 2, 2.5]), [[1, 1, ""], [1.5, 1, "1"], [2, 1, ""], [2.5, 0, ""]]);
    expect(kinds).toEqual(["parfait", "parfait", "parfait"]);
    expect(heard.slice(0, 3)).toEqual([C, D, C]);
  });
  it("de mauvais pistons donnent la note la plus proche, qui est fausse", () => {
    const { kinds, heard } = blow(N([G4, 1, 1.5]), [[1, 1, "2"], [1.5, 0, "2"]]);
    expect(kinds).toEqual(["raté:fausse"]);
    expect(heard[0]).toBe(66);
  });
  it("ne change pas de note tant que les doigts et le souffle ne bougent pas", () => {
    const { heard } = blow(N([C, 1, 1.5], [G4, 1.5, 2], [C, 5, 6]), [[1, 1, ""], [1.6, 1, ""], [1.7, 0, ""], [3, 2, ""], [3.5, 2, "1"], [3.6, 2, ""]]);
    expect(heard.slice(0, 3)).toEqual([C, C, C]);
    // Entre deux phrases, on entend la dernière note du morceau.
    expect(heard[3]).toBe(G4);
  });
  it("deux doigtés de la même note : passer de l'un à l'autre ne coupe rien", () => {
    const { kinds, heard } = blow(N([A4, 1, 2]), [[1, 1, "12"], [1.4, 1, "3"], [2, 0, "3"]]);
    expect(kinds).toEqual(["parfait"]);
    expect(heard).toEqual([A4, A4, A4]);
  });
  it("un souffle loin de toute note est un couac", () => {
    expect(blow(N([C, 3, 4]), [[1, 1, ""], [1.2, 0, ""], [3, 2, ""], [4, 0, ""]]).kinds).toEqual(["couac", "parfait"]);
  });
  it("prend le plus tardif du souffle et des pistons", () => {
    const j = new Judge(N([D, 1, 2]), { autoBreath: false });
    const open = trumpetNotes(fingering()), first = trumpetNotes(fingering("p1"));
    const events = [...j.input(1, { breath: 1, pitch: 0, pitches: open }), ...j.input(1.08, { breath: 1, pitch: 0, pitches: first }), ...j.advance(5)];
    expect(events[0]).toMatchObject({ type: "hit", grade: "bien" });
  });
});

describe("fenêtres plus larges, pour rejouer de mémoire", () => {
  const wide = { parfait: 0.09, bien: 0.18, juste: 0.35, share: 0.85 };
  const echo = (notes: TimedNote[], gestures: [number, number, number][]): JudgeEvent[] => {
    const j = new Judge(notes, { autoBreath: false, windows: wide });
    return [...gestures.flatMap(([t, breath, pitch]) => j.input(t, { breath, pitch })), ...j.advance(100)];
  };
  it("acceptent une note en retard d'un tiers de seconde", () => {
    const one = N([C, 1, 2]);
    const late: [number, number, number][] = [[1.33, 1, C], [2, 0, C]];
    expect(kinds(play(one, late))[0]).toBe("raté:silence");
    expect(kinds(echo(one, late))[0]).toBe("juste");
    expect(kinds(echo(one, [[1.08, 1, C], [2, 0, C]]))[0]).toBe("parfait");
  });
  it("s'ouvrent presque jusqu'à la note d'à côté, sans jamais la dépasser", () => {
    const two = N([C, 1, 1.25], [D, 1.25, 2]);
    expect(windowsFor(two, 0, wide).juste).toBeCloseTo(0.25 * 0.85);
    // Toute la phrase en retard de 200 ms : les notes gardent leur ordre.
    expect(kinds(echo(two, [[1.2, 1, C], [1.44, 2, D], [2, 0, D]])).filter((k) => k !== "held")).toEqual(["juste", "juste"]);
  });
  it("n'inventent pas une note répétée : il en faut deux pour deux", () => {
    const twice = N([C, 1, 1.4], [C, 1.4, 2]);
    expect(kinds(echo(twice, [[1.05, 1, C], [2, 0, C]])).filter((k) => k !== "held")).toEqual(["parfait", "raté:liée"]);
    expect(kinds(echo(twice, [[1.05, 1, C], [1.3, 0, C], [1.45, 2, C], [2, 0, C]])).filter((k) => k !== "held")).toEqual(["parfait", "parfait"]);
  });
});
