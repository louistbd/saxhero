import { describe, expect, it } from "vitest";
import { INSTRUMENTS } from "./instruments";
import { fingering, KEY_INFO, LIPS, TRUMPET_KEYS, VALVES, type Lip, type Valve } from "./keys";
import { frenchNameOfMidi, parsePitch, pitchToMidi } from "./pitch";
import { HIGHEST_TRUMPET, LOWEST_TRUMPET, nearestTo, OPEN_NOTE, trumpetFingerings, trumpetNotes, trumpetPitch } from "./trumpet";

const M = (t: string): number => pitchToMidi(parsePitch(t));
const PRESS: Record<string, Valve> = { "1": "p1", "2": "p2", "3": "p3" };
const valves = (text: string): Valve[] => [...text.replace("0", "")].map((c) => PRESS[c]!);

/**
 * Tablature publiée (voir docs/sources.md), recopiée indépendamment du code du jeu : pistons baissés, « 0 » à vide.
 * Le premier doigté est le même dans les deux tableaux consultés ; les suivants viennent du second.
 */
const PUBLISHED: [string, string[]][] = [
  ["F#3", ["123"]], ["G3", ["13"]], ["G#3", ["23"]], ["A3", ["12", "3"]], ["Bb3", ["1"]], ["B3", ["2"]],
  ["C4", ["0"]], ["C#4", ["123"]], ["D4", ["13"]], ["Eb4", ["23"]], ["E4", ["12", "3"]], ["F4", ["1"]], ["F#4", ["2"]],
  ["G4", ["0", "13"]], ["G#4", ["23"]], ["A4", ["12", "3"]], ["Bb4", ["1"]], ["B4", ["2"]],
  ["C5", ["0", "23"]], ["C#5", ["12"]], ["D5", ["1", "13"]], ["Eb5", ["2", "23"]], ["E5", ["0", "12", "3"]],
  ["F5", ["1"]], ["F#5", ["2"]], ["G5", ["0", "13"]], ["G#5", ["23"]], ["A5", ["12", "3"]], ["Bb5", ["1"]], ["B5", ["2"]], ["C6", ["0"]],
];

describe("tablature de la trompette", () => {
  it("couvre l'étendue publiée, du fa♯ grave au do aigu", () => {
    expect(PUBLISHED.map(([name]) => M(name))).toEqual(Array.from({ length: HIGHEST_TRUMPET - LOWEST_TRUMPET + 1 }, (_, i) => LOWEST_TRUMPET + i));
  });
  it.each(PUBLISHED)("%s : le doigté principal est celui des tableaux publiés", (name, list) => {
    const first = trumpetFingerings(M(name))[0]!;
    expect([...first.keys].filter((k) => (VALVES as readonly string[]).includes(k)).sort()).toEqual(valves(list[0]!).sort());
  });
  it.each(PUBLISHED)("%s : chaque doigté publié donne bien cette note", (name, list) => {
    for (const text of list) expect(trumpetNotes(fingering(...valves(text)))).toContain(M(name));
  });
  it("chaque doigté proposé, pistons et lèvres, donne la note demandée", () => {
    for (let midi = LOWEST_TRUMPET; midi <= HIGHEST_TRUMPET; midi++)
      for (const { keys } of trumpetFingerings(midi)) {
        const lips = LIPS.filter((l) => keys.has(l));
        expect(lips).toHaveLength(1);
        expect(trumpetPitch(keys, lips[0]!)).toBe(midi);
      }
  });
  it("dit clairement qu'une note est hors de portée", () => {
    expect(() => trumpetFingerings(53)).toThrow(/étendue/);
    expect(() => trumpetFingerings(85)).toThrow(/étendue/);
  });
});

describe("pistons et lèvres", () => {
  it("sans piston, les lèvres donnent la série des notes à vide", () => {
    expect(LIPS.map((l) => OPEN_NOTE[l])).toEqual(["C4", "G4", "C5", "E5", "G5", "C6"].map(M));
    expect(trumpetNotes(fingering())).toEqual(["C4", "G4", "C5", "E5", "G5", "C6"].map(M));
  });
  it("les pistons baissent la note : le 2 d'un demi-ton, le 1 d'un ton, le 3 d'un ton et demi, et ils s'ajoutent", () => {
    const down = (text: string): number => M("G4") - trumpetPitch(fingering(...valves(text)), "levreSol");
    expect(["0", "2", "1", "12", "3", "23", "13", "123"].map(down)).toEqual([0, 1, 2, 3, 3, 4, 5, 6]);
  });
  it("les mêmes pistons rendent toujours la même liste : on voit d'un coup d'œil si les doigts ont changé", () => {
    expect(trumpetNotes(fingering("p1", "p2"))).toBe(trumpetNotes(fingering("p3")));
    expect(trumpetNotes(fingering("p1", "levreSol"))).toBe(trumpetNotes(fingering("p1")));
  });
  it("trouve la note jouable la plus proche de celle qu'on attend", () => {
    const with1 = trumpetNotes(fingering("p1"));
    expect(nearestTo(with1, M("F4"))).toBe(M("F4"));
    expect(nearestTo(with1, M("G4"))).toBe(M("F4"));
    expect(nearestTo(with1, M("C6"))).toBe(M("Bb5"));
  });
  it("deux notes du même nom ne sont jamais dans le même registre", () => {
    for (const { lowest, highest, registerOf } of Object.values(INSTRUMENTS)) {
      const names = Array.from({ length: highest - lowest + 1 }, (_, i) => `${frenchNameOfMidi(lowest + i)} ${registerOf(lowest + i)}`);
      expect(new Set(names).size).toBe(names.length);
    }
    expect([54, 65, 66, 77, 78, 84].map(INSTRUMENTS.trompette.registerOf)).toEqual(["grave", "grave", "médium", "médium", "aigu", "aigu"]);
  });
  it("chaque touche a un nom à montrer", () => {
    for (const k of TRUMPET_KEYS) expect(KEY_INFO[k].label.length).toBeGreaterThan(2);
    const lip: Lip = "levreDo";
    expect(KEY_INFO[lip].hand).toBe("gauche");
    expect(VALVES.map((v) => KEY_INFO[v].hand)).toEqual(["droite", "droite", "droite"]);
  });
});
