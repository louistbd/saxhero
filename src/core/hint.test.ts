import { describe, expect, it } from "vitest";
import { fingeringAdvice } from "./hint";
import { primaryFingering } from "./fingerings";
import { INSTRUMENTS, VALVES_ONLY, type Instrument } from "./instruments";
import { fingering, type Key } from "./keys";
import { HIGHEST_WRITTEN, LOWEST_WRITTEN } from "./pitch";

describe("quel doigt manque, quel doigt est en trop", () => {
  it("nomme le doigt oublié", () => {
    expect(fingeringAdvice(fingering("g1", "g2"), 67)).toMatchObject({ missing: ["g3"], extra: [] });
    expect(fingeringAdvice(fingering("g1", "g2", "g3"), 79)).toMatchObject({ missing: ["octave"], extra: [] });
  });
  it("nomme le doigt en trop", () => {
    expect(fingeringAdvice(fingering("g1", "g2", "g3", "d1"), 67)).toMatchObject({ missing: [], extra: ["d1"] });
    expect(fingeringAdvice(fingering("g1", "bis"), 71)).toMatchObject({ missing: [], extra: ["bis"] });
  });
  it("ne dit rien quand la note est juste, même avec un autre doigté", () => {
    expect(fingeringAdvice(fingering("g1", "bis"), 70)).toBeUndefined();
    expect(fingeringAdvice(fingering("g1", "g2", "solDiese"), 69)).toBeUndefined();
  });
  it("garde le doigté montré, sauf si le joueur en a commencé un autre", () => {
    expect(fingeringAdvice(fingering("g1"), 70)!.missing).toEqual(["bis"]);
    expect(fingeringAdvice(fingering("g1", "coteSib"), 70)!.missing).toEqual(["g2"]);
    expect(fingeringAdvice(fingering("coteDo"), 72)).toMatchObject({ missing: ["g1"], extra: [] });
    // Un si resté posé pour un do : on demande le do montré, pas la clé de côté.
    expect(fingeringAdvice(fingering("g1"), 72)).toMatchObject({ missing: ["g2"], extra: ["g1"] });
  });
  it("suivre l'aide mène toujours à la note", () => {
    for (let from = LOWEST_WRITTEN; from <= HIGHEST_WRITTEN; from++)
      for (let to = LOWEST_WRITTEN; to <= HIGHEST_WRITTEN; to++) {
        const pressed = new Set(primaryFingering(from));
        const advice = fingeringAdvice(pressed, to);
        expect(advice === undefined).toBe(from === to);
        if (!advice) continue;
        advice.missing.forEach((k) => pressed.add(k));
        advice.extra.forEach((k) => pressed.delete(k));
        // Au clavier, la touche du bis tient aussi la première clé : la lâcher lève les deux.
        if (advice.extra.includes("bis") && !advice.target.keys.has("g1")) pressed.delete("g1");
        expect(fingeringAdvice(pressed, to)).toBeUndefined();
      }
  });
});

describe("aide aux pistons", () => {
  const { trompette } = INSTRUMENTS;
  const ask = (midi: number, instrument: Instrument, ...keys: Key[]) => {
    const a = fingeringAdvice(fingering(...keys), midi, instrument);
    return a && [a.missing, a.extra];
  };
  it("dit quel piston manque et lequel est en trop", () => {
    expect(ask(69, VALVES_ONLY, "p1", "p3")).toEqual([["p2"], ["p3"]]);
    expect(ask(67, VALVES_ONLY, "p2")).toEqual([[], ["p2"]]);
  });
  it("ne corrige pas un autre doigté de la même note", () => {
    expect(ask(69, VALVES_ONLY, "p3")).toBeUndefined();
    expect(ask(67, VALVES_ONLY)).toBeUndefined();
  });
  it("avec les vraies lèvres, dit aussi quelle touche de souffle prendre", () => {
    expect(ask(72, trompette, "levreSol")).toEqual([["levreDo"], ["levreSol"]]);
    expect(ask(72, trompette, "levreDo")).toBeUndefined();
    // Pas encore de souffle : les pistons sont bons.
    expect(ask(74, trompette, "p1")).toBeUndefined();
  });
});
