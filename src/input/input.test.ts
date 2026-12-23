import { describe, expect, it } from "vitest";
import { ACTIONS, codeLabel, DEFAULT_BINDINGS, readBindings, rebind, unboundActions } from "./bindings";
import { Fingers } from "./fingers";
import { advice, missingActions, TRIALS } from "./keyboardTest";
import { primaryFingering } from "../core/fingerings";
import { LOWEST_WRITTEN, HIGHEST_WRITTEN } from "../core/pitch";

const chord = (f: Fingers, ...codes: string[]): Fingers => { codes.forEach((c) => f.press(c)); return f; };

describe("touches", () => {
  it("n'utilise jamais deux fois la même touche", () => {
    const codes = ACTIONS.flatMap((a) => DEFAULT_BINDINGS[a]);
    expect(new Set(codes).size).toBe(codes.length);
  });
  it("affiche les lettres AZERTY", () => {
    expect(["KeyA", "KeyQ", "Semicolon", "KeyF", "Space"].map(codeLabel)).toEqual(["Q", "A", "M", "F", "Espace"]);
  });
  it("change une touche et libère celle qui l'avait", () => {
    const b = rebind(DEFAULT_BINDINGS, "souffle", "KeyF");
    expect(b.souffle).toEqual(["KeyF"]);
    expect(unboundActions(b)).toEqual(["g1"]);
  });
  it("ignore une sauvegarde abîmée", () => {
    expect(readBindings({ octave: 3 })).toBe(DEFAULT_BINDINGS);
    expect(readBindings(JSON.parse(JSON.stringify(DEFAULT_BINDINGS)))).toEqual(DEFAULT_BINDINGS);
  });
});

describe("doigts", () => {
  it("joue toutes les notes de l'alto au clavier", () => {
    for (let m = LOWEST_WRITTEN; m <= HIGHEST_WRITTEN; m++) {
      const f = chord(new Fingers(DEFAULT_BINDINGS), ...[...primaryFingering(m)].map((k) => DEFAULT_BINDINGS[k][0]!));
      expect(f.pitch).toBe(m);
    }
  });
  it("G appuie sur la nacre de l'index et le bis : si♭", () => {
    expect(chord(new Fingers(DEFAULT_BINDINGS), "KeyG").pitch).toBe(70);
  });
  it("numérote chaque attaque et ignore la répétition automatique du clavier", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    expect(f.press("Space")).toBe(true);
    expect(f.press("Space")).toBe(false);
    expect(f.breath).toBe(1);
    f.release("Space");
    expect(f.breath).toBe(0);
    f.press("Space");
    expect(f.breath).toBe(2);
  });
  it("tient l'octave tant qu'une des deux touches du pouce est enfoncée", () => {
    const f = chord(new Fingers(DEFAULT_BINDINGS), "KeyC", "KeyV", "KeyF");
    f.release("KeyC");
    expect(f.pitch).toBe(83);
    f.release("KeyV");
    expect(f.pitch).toBe(71);
  });
});

describe("test du clavier", () => {
  it("trouve la touche bloquée et donne un conseil", () => {
    const trial = TRIALS[1]!;
    const held = new Set(trial.actions.map((a) => DEFAULT_BINDINGS[a][0]!));
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    held.delete("KeyC");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual(["octave"]);
    held.add("KeyV");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    expect(advice([{ trial, missing: ["octave"] }], DEFAULT_BINDINGS)).toContain("souffle automatique");
    expect(advice([{ trial, missing: [] }], DEFAULT_BINDINGS)).toContain("accepte toutes");
  });
});
