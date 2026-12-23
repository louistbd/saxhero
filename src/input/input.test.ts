import { describe, expect, it } from "vitest";
import { ACTIONS, chooseLayout, codeLabel, currentLayout, DEFAULT_BINDINGS, KEYBOARD_ROWS, readBindings, rebind, unboundActions } from "./bindings";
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
  it("affiche les lettres QWERTY, ou AZERTY si le joueur le choisit", () => {
    const codes = ["KeyA", "KeyQ", "Semicolon", "KeyF", "Quote", "Digit1", "Space"];
    expect(currentLayout()).toBe("qwerty");
    expect(codes.map(codeLabel)).toEqual(["A", "Q", ";", "F", "'", "1", "Espace"]);
    chooseLayout("azerty");
    expect(codes.map(codeLabel)).toEqual(["Q", "A", "M", "F", "ù", "&", "Espace"]);
    chooseLayout("auto");
  });
  it("n'utilise que des touches présentes sur tous les claviers", () => {
    const drawn = new Set(KEYBOARD_ROWS.flat());
    expect(ACTIONS.flatMap((a) => DEFAULT_BINDINGS[a]).filter((c) => !drawn.has(c))).toEqual([]);
  });
  it("change une touche et libère celle qui l'avait", () => {
    const b = rebind(DEFAULT_BINDINGS, "souffle", "KeyS");
    expect(b.souffle).toEqual(["KeyS"]);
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
  it("suit les touches demandées : D do, rien do♯, S si, X si♭, S et D la, S D et F sol", () => {
    const pitch = (...codes: string[]): number => chord(new Fingers(DEFAULT_BINDINGS), ...codes).pitch;
    expect([pitch("KeyD"), pitch(), pitch("KeyS"), pitch("KeyX"), pitch("KeyS", "KeyD"), pitch("KeyS", "KeyD", "KeyF")]).toEqual([72, 73, 71, 70, 69, 67]);
    expect(pitch("Space", "KeyS")).toBe(83);
    expect(pitch("KeyS", "KeyX")).toBe(70);
  });
  it("numérote chaque attaque et ignore la répétition automatique du clavier", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    expect(f.press("KeyN")).toBe(true);
    expect(f.press("KeyN")).toBe(false);
    expect(f.breath).toBe(1);
    f.release("KeyN");
    expect(f.breath).toBe(0);
    f.press("KeyN");
    expect(f.breath).toBe(2);
  });
  it("souffle tant qu'une des deux touches de souffle est enfoncée", () => {
    const f = chord(new Fingers(DEFAULT_BINDINGS), "KeyN", "KeyB");
    f.release("KeyB");
    expect(f.breath).toBeGreaterThan(0);
    f.release("KeyN");
    expect(f.breath).toBe(0);
  });
});

describe("test du clavier", () => {
  it("trouve la touche bloquée et donne un conseil", () => {
    const trial = TRIALS[1]!;
    const held = new Set(trial.actions.map((a) => DEFAULT_BINDINGS[a][0]!));
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    held.delete("Space");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual(["octave"]);
    held.add("Space");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    expect(advice([{ trial, missing: ["octave"] }], DEFAULT_BINDINGS)).toContain("souffle automatique");
    expect(advice([{ trial, missing: [] }], DEFAULT_BINDINGS)).toContain("accepte toutes");
  });
});
