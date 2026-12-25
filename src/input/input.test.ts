import { describe, expect, it } from "vitest";
import { ACTIONS, chooseLayout, codeLabel, currentLayout, DEFAULT_BINDINGS, KEYBOARD_ROWS, originalKeys, readBindings, rebind, unboundActions } from "./bindings";
import { Fingers } from "./fingers";
import { advice, missingActions, TRIALS } from "./keyboardTest";
import { primaryFingering } from "../core/fingerings";
import { LOWEST_WRITTEN, HIGHEST_WRITTEN } from "../core/pitch";
import { HIGHEST_TRUMPET, LOWEST_TRUMPET, trumpetFingerings } from "../core/trumpet";

const chord = (f: Fingers, ...codes: string[]): Fingers => { codes.forEach((c) => f.press(c)); return f; };

describe("touches", () => {
  it.each(["sax", "trompette"] as const)("%s : n'utilise jamais deux fois la même touche", (instrument) => {
    const codes = ACTIONS[instrument].flatMap((a) => DEFAULT_BINDINGS[a]);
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
    expect(Object.values(ACTIONS).flat().flatMap((a) => DEFAULT_BINDINGS[a]).filter((c) => !drawn.has(c))).toEqual([]);
  });
  it("change une touche et libère celle qui l'avait", () => {
    const b = rebind(DEFAULT_BINDINGS, "souffle", "KeyS");
    expect(b.souffle).toEqual(["KeyS"]);
    expect(unboundActions(b, "sax")).toEqual(["g1"]);
  });
  it("les touches du sax et de la trompette ne se gênent pas", () => {
    const b = rebind(DEFAULT_BINDINGS, "p1", "KeyK");
    expect([b.p1, b.p2, b.d2]).toEqual([["KeyK"], [], ["KeyK"]]);
    expect(unboundActions(b, "sax")).toEqual([]);
    expect(unboundActions(b, "trompette")).toEqual(["p2"]);
  });
  it("remet les touches d'origine d'un instrument sans toucher à l'autre", () => {
    const changed = rebind(rebind(DEFAULT_BINDINGS, "octave", "KeyV"), "p1", "KeyU");
    const back = originalKeys(changed, "trompette");
    expect([back.p1, back.octave]).toEqual([["KeyJ"], ["KeyV"]]);
    expect(originalKeys(back, "sax")).toEqual(DEFAULT_BINDINGS);
  });
  it("ignore une sauvegarde abîmée", () => {
    expect(readBindings({ octave: 3 })).toBe(DEFAULT_BINDINGS);
    expect(readBindings(JSON.parse(JSON.stringify(DEFAULT_BINDINGS)))).toEqual(DEFAULT_BINDINGS);
  });
  it("garde les touches de sax d'une sauvegarde d'avant la trompette", () => {
    const old = Object.fromEntries(ACTIONS.sax.map((a) => [a, a === "octave" ? ["KeyV"] : DEFAULT_BINDINGS[a]]));
    const now = readBindings(old);
    expect(now.octave).toEqual(["KeyV"]);
    expect(now.p1).toEqual(DEFAULT_BINDINGS.p1);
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

describe("trompette au clavier", () => {
  const trumpet = (autoLips: boolean, ...codes: string[]): Fingers => chord(new Fingers(DEFAULT_BINDINGS, { instrument: "trompette", autoLips }), ...codes);
  it("joue toutes les notes avec les vraies lèvres", () => {
    for (let m = LOWEST_TRUMPET; m <= HIGHEST_TRUMPET; m++) {
      const { keys } = trumpetFingerings(m)[0]!;
      const f = trumpet(false, ...[...keys].map((k) => DEFAULT_BINDINGS[k][0]!));
      expect(f.state).toEqual({ breath: 1, pitch: m });
      expect([...f.keys].sort()).toEqual([...keys].sort());
    }
  });
  it("avec les lèvres automatiques, toute touche de la main gauche souffle, et les pistons donnent plusieurs notes", () => {
    for (const code of ["Space", "KeyA", "KeyS", "KeyD", "KeyF", "KeyG"]) {
      const f = trumpet(true, "KeyJ", code);
      expect(f.breath).toBe(1);
      expect(f.state.pitches).toEqual([58, 65, 70, 74, 77, 82]);
      expect([...f.keys]).toEqual(["p1"]);
    }
  });
  it("chaque appui est une nouvelle attaque, et le souffle tient tant qu'une touche reste enfoncée", () => {
    const f = trumpet(false, "KeyA", "KeyS");
    expect(f.state).toEqual({ breath: 2, pitch: 72 });
    f.release("KeyS");
    expect(f.state).toEqual({ breath: 2, pitch: 67 });
    f.release("KeyA");
    expect(f.state).toEqual({ breath: 0, pitch: 67 });
  });
  it("change d'instrument sans garder de touche enfoncée", () => {
    const f = chord(new Fingers(DEFAULT_BINDINGS), "KeyS", "KeyN");
    f.play({ instrument: "trompette", autoLips: false });
    expect([f.breath, f.keys.size]).toEqual([0, 0]);
    expect(f.isBound("KeyN")).toBe(false);
    f.press("KeyS");
    expect(f.state).toEqual({ breath: 2, pitch: 72 });
  });
  it("reprendre le même instrument ne lâche pas les touches tenues", () => {
    const sax = chord(new Fingers(DEFAULT_BINDINGS), "KeyS", "KeyN");
    // Les lèvres automatiques ne concernent que la trompette.
    sax.play({ instrument: "sax", autoLips: false });
    expect(sax.state).toEqual({ breath: 1, pitch: 71 });
    const trumpet = chord(new Fingers(DEFAULT_BINDINGS, { instrument: "trompette", autoLips: false }), "KeyJ", "KeyA");
    trumpet.play({ instrument: "trompette", autoLips: false });
    expect(trumpet.state).toEqual({ breath: 1, pitch: 65 });
    trumpet.play({ instrument: "trompette", autoLips: true });
    expect([trumpet.breath, trumpet.playing.autoLips]).toEqual([0, true]);
  });
});

describe("test du clavier", () => {
  it("trouve la touche bloquée et donne un conseil", () => {
    const trial = TRIALS.sax[1]!;
    const held = new Set(trial.actions.map((a) => DEFAULT_BINDINGS[a][0]!));
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    held.delete("Space");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual(["octave"]);
    held.add("Space");
    expect(missingActions(trial, DEFAULT_BINDINGS, held)).toEqual([]);
    expect(advice([{ trial, missing: ["octave"] }], DEFAULT_BINDINGS)).toContain("souffle automatique");
    expect(advice([{ trial, missing: [] }], DEFAULT_BINDINGS)).toContain("accepte toutes");
  });
  it("à la trompette, ne parle ni d'octave ni de souffle automatique", () => {
    for (const trial of TRIALS.trompette) {
      expect(trial.actions.every((a) => ACTIONS.trompette.includes(a))).toBe(true);
      const text = advice([{ trial, missing: ["p2"] }], DEFAULT_BINDINGS);
      expect(text).toContain("K");
      expect(text).not.toContain("souffle automatique");
    }
  });
});
