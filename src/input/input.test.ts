import { describe, expect, it } from "vitest";
import { ACTIONS, chooseLayout, codeLabel, currentLayout, DEFAULT_BINDINGS, KEYBOARD_ROWS, originalKeys, readBindings, rebind, unboundActions } from "./bindings";
import { Fingers } from "./fingers";
import { advice, missingActions, roomOf, TRIALS, type TrialOutcome } from "./keyboardTest";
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
    const drawn = new Set([...KEYBOARD_ROWS.flat(), "ShiftLeft"]);
    expect(Object.values(ACTIONS).flat().flatMap((a) => DEFAULT_BINDINGS[a]).filter((c) => !drawn.has(c))).toEqual([]);
  });
  it("Maj à gauche fait aussi l'octave, sans remplacer Espace ni les choix du joueur", () => {
    expect(DEFAULT_BINDINGS.octave).toEqual(["Space", "ShiftLeft"]);
    const saved = (octave: string[], souffle = ["KeyN", "KeyB"]): readonly string[] => readBindings({ ...DEFAULT_BINDINGS, octave, souffle }).octave;
    // Des touches enregistrées avant qu'elle existe.
    expect(saved(["Space"])).toEqual(["Space", "ShiftLeft"]);
    expect(saved(["KeyV"])).toEqual(["KeyV"]);
    expect(saved(["Space"], ["ShiftLeft"])).toEqual(["Space"]);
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

describe("un clavier qui s'arrête à six touches", () => {
  const RE = ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"];
  const BIG = [58, 59, 60, 61, 63, 74, 75];
  const sax = (...codes: string[]): Fingers => chord(new Fingers(DEFAULT_BINDINGS), ...codes);
  it("à six touches, d'autres sont peut-être tenues ; à cinq ou à sept, on voit tout", () => {
    expect(sax(...RE).state).toEqual({ breath: 0, pitch: 62, beyond: BIG });
    expect(sax(...RE.slice(1)).state.beyond).toBeUndefined();
    expect(sax("Space", ...RE).state).toEqual({ breath: 0, pitch: 74 });
  });
  it("le souffle prend une place, mais pas Maj", () => {
    expect(sax("KeyN", ...RE.slice(0, 5)).state.beyond).toContain(62);
    const shift = chord(new Fingers(rebind(DEFAULT_BINDINGS, "octave", "ShiftLeft")), "ShiftLeft", ...RE);
    // Avec Maj pour l'octave, le ré médium se voit en entier : il ne peut plus manquer qu'une petite clé.
    expect(shift.state).toEqual({ breath: 0, pitch: 74, beyond: [58, 59, 61, 75] });
  });
  it("sept touches tenues ensemble : ce clavier laisse tout passer, et on ne doute plus", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    ["Space", ...RE].forEach((c, i) => f.press(c, 1000 + i));
    f.release("Space", 1200);
    expect(f.state).toEqual({ breath: 0, pitch: 62 });
    f.releaseAll();
    expect(chord(f, ...RE).state).toEqual({ breath: 0, pitch: 62 });
  });
  it("sept touches d'un seul coup ne prouvent rien : la nouvelle est arrivée avant le départ de l'autre", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    RE.forEach((c) => f.press(c, 1000));
    f.press("Space", 2000);
    f.release("KeyL", 2000.4);
    expect(f.state).toMatchObject({ pitch: 76, beyond: BIG, narrow: true });
  });
  it("une touche cachée qui paraît quand une autre s'en va trahit un clavier plein", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    RE.forEach((c) => f.press(c, 1000));
    expect(f.state.narrow).toBeUndefined();
    f.release("KeyS", 2000);
    f.press("Space", 2000);
    expect(f.state.narrow).toBe(true);
    // Un doigt qui en remplace un autre met plus de temps.
    const slow = new Fingers(DEFAULT_BINDINGS);
    RE.forEach((c) => slow.press(c, 1000));
    slow.release("KeyL", 2000);
    slow.press("Space", 2012);
    expect(slow.state.narrow).toBeUndefined();
  });
  it("après le test du clavier, on sait où il s'arrête", () => {
    const f = new Fingers(DEFAULT_BINDINGS);
    f.room = 5;
    chord(f, ...RE.slice(0, 5));
    expect(f.state).toMatchObject({ pitch: 64, narrow: true });
    expect(f.state.beyond).toEqual(expect.arrayContaining([62, 74, 76]));
    // Sept touches vues une fois n'effacent pas ce que le test a mesuré : tout dépend des touches.
    f.press("KeyL", 3000);
    f.press("Space", 3010);
    f.releaseAll();
    expect(chord(f, ...RE).state).toMatchObject({ narrow: true, beyond: BIG });
  });
  it("dit ce qu'il apprend du clavier, une seule fois, et change d'avis s'il voit sept touches", () => {
    const learnt: string[] = [];
    const f = new Fingers(DEFAULT_BINDINGS);
    f.onLearn = (what) => learnt.push(what);
    for (const at of [1000, 2000]) {
      RE.forEach((c) => f.press(c, at));
      f.release("KeyS", at + 500);
      f.press("Space", at + 500);
      f.releaseAll();
    }
    expect(learnt).toEqual(["étroit"]);
    ["Space", ...RE].forEach((c, i) => f.press(c, 3000 + i));
    f.release("Space", 3200);
    expect(learnt).toEqual(["étroit", "large"]);
    expect(f.narrow).toBe(false);
  });
  it("sans note attendue, la touche qui manque est devinée", () => {
    const codes = ["Quote", "KeyS", "KeyD", "KeyF", "KeyJ", "KeyK"];
    expect(sax(...codes).pitch).toBe(64);
    const free = new Fingers(DEFAULT_BINDINGS);
    free.play({ instrument: "sax", autoLips: false, free: true });
    chord(free, ...codes);
    expect(free.pitch).toBe(60);
    expect(free.keys).toEqual(primaryFingering(60));
    // Six touches qui font une vraie note restent cette note.
    free.releaseAll();
    expect(chord(free, ...RE).pitch).toBe(62);
  });
  it("sans note attendue, Maj toute seule ne joue rien : elle sert aussi à remonter d'un bouton à l'autre", () => {
    const free = new Fingers(DEFAULT_BINDINGS, { instrument: "sax", autoLips: false, free: true });
    expect(chord(free, "ShiftLeft").keys.size).toBe(0);
    expect(chord(free, "KeyS").pitch).toBe(83);
    expect(sax("ShiftLeft").pitch).toBe(85);
  });
  it("à la trompette, cinq touches suffisent toujours", () => {
    const f = new Fingers(DEFAULT_BINDINGS, { instrument: "trompette", autoLips: false });
    expect(chord(f, "KeyJ", "KeyK", "KeyL", "KeyA", "KeyS", "KeyD").state.beyond).toBeUndefined();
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
  /** Un essai où le clavier n'a dit que `seen` touches. */
  const outcome = (i: number, seen: number): TrialOutcome => ({ trial: TRIALS.sax[i]!, missing: TRIALS.sax[i]!.actions.slice(seen) });
  it("mesure un clavier qui s'arrête à six touches, et rassure", () => {
    const six = [outcome(0, 6), outcome(1, 6), outcome(2, 6), outcome(3, 6)];
    expect(roomOf(six)).toBe(6);
    expect(advice(six, DEFAULT_BINDINGS)).toContain("s'arrête à six touches");
    expect(advice(six, DEFAULT_BINDINGS)).toContain("le jeu complète");
    expect(roomOf([outcome(0, 6), outcome(1, 5), outcome(2, 6), outcome(3, 6)])).toBe(5);
    // Sept touches passent ailleurs : ce n'est pas leur nombre qui bloque, mais lesquelles.
    const some = [outcome(0, 6), outcome(1, 7), outcome(2, 6), outcome(3, 9)];
    expect(roomOf(some)).toBe(6);
    expect(advice(some, DEFAULT_BINDINGS)).toContain("bloque une touche de certains grands doigtés");
    expect(advice(some, DEFAULT_BINDINGS)).toContain("le jeu complète");
  });
  it("ne complète rien quand tout passe, ou quand presque rien ne passe", () => {
    expect(roomOf([0, 1, 2, 3].map((i) => outcome(i, 9)))).toBeUndefined();
    expect(roomOf([outcome(0, 3), outcome(1, 3), outcome(2, 3), outcome(3, 3)])).toBeUndefined();
    // Une clé de paume bloquée : c'est cette touche-là, pas le nombre.
    expect(roomOf([outcome(0, 9), outcome(1, 9), outcome(2, 5), outcome(3, 9)])).toBeUndefined();
  });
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
