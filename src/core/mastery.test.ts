import { describe, expect, it } from "vitest";
import type { JudgeEvent, MissReason } from "./judge";
import { graspText, learn, readMastery, seen, weakest, writeMastery, type Mastery } from "./mastery";

const NOTHING: Mastery = new Map();
/** Une partie sur ces notes : « o » réussie, « f » mauvais doigté, « l » souffle oublié, « - » rien joué. */
function game(midi: number, said: string): JudgeEvent[] {
  const why: Record<string, MissReason> = { f: "fausse", l: "liée", "-": "silence" };
  return [...said].map((c, i): JudgeEvent => (c === "o" ? { type: "hit", note: midi * 1000 + i, grade: "bien", delta: 0, time: i } : { type: "miss", note: midi * 1000 + i, reason: why[c]!, time: i }));
}
const midiOf = (note: number): number => Math.floor(note / 1000);
const after = (mastery: Mastery, midi: number, said: string): Mastery => learn(mastery, game(midi, said), midiOf);
const rate = (mastery: Mastery, midi: number): number => mastery.get(midi)!.rate;

describe("ce que le joueur sait de chaque note", () => {
  it("compte les réussites et les mauvais doigtés, note par note", () => {
    const known = learn(NOTHING, [...game(68, "off"), ...game(69, "oooo")], midiOf);
    expect(rate(known, 68)).toBeCloseTo(1 / 3, 5);
    expect(rate(known, 69)).toBe(1);
    expect([...known.keys()]).toEqual([68, 69]);
  });
  it("se souvient surtout des dernières fois : une note ratée au début peut devenir connue", () => {
    const before = after(NOTHING, 68, "ffff");
    expect(rate(before, 68)).toBe(0);
    expect(rate(after(before, 68, "oooo"), 68)).toBeCloseTo(0.5, 5);
    // Une fois retrouvée, les fautes du début s'oublient : vingt-quatre fois plus tard, il n'en reste presque rien.
    expect(rate(after(before, 68, "o".repeat(24)), 68)).toBeGreaterThan(0.9);
    // Et une note connue de longue date redevient fragile dès qu'elle échappe.
    expect(weakest(after(NOTHING, 68, `${"o".repeat(200)}fffff`))).toBe(68);
  });
  it("une seule faute n'efface pas une note connue", () => {
    const sure = after(NOTHING, 68, "o".repeat(12));
    expect(rate(after(sure, 68, "f"), 68)).toBeGreaterThan(0.9);
    expect(weakest(after(sure, 68, "ff"))).toBeUndefined();
  });
  it("ne reproche pas une note au doigté quand c'est le souffle qui a manqué", () => {
    expect(after(NOTHING, 68, "olll").get(68)).toMatchObject({ rate: 1, times: 1 });
  });
  it("une note laissée passer compte une fois ; ensuite le joueur est perdu, ou parti, et rien ne compte", () => {
    expect(after(NOTHING, 68, "----------").size).toBe(0);
    const lost = learn(NOTHING, [...game(68, "oo"), ...game(70, "-"), ...game(72, "---")], midiOf);
    expect(lost.get(70)).toMatchObject({ rate: 0, times: 1 });
    expect(lost.has(72)).toBe(false);
    // Il se rattrape : on recommence à compter.
    expect(after(NOTHING, 68, "o---o-").get(68)!.times).toBe(4);
  });
  it("les couacs et les tenues ne changent rien", () => {
    expect(learn(NOTHING, [{ type: "couac", time: 1, pitch: 60 }, { type: "held", note: 68000, ratio: 0.2, time: 2 }], midiOf).size).toBe(0);
  });
  it("met en avant la note qui échappe le plus", () => {
    const known = learn(NOTHING, [...game(68, "ofo"), ...game(61, "ffff"), ...game(69, "o".repeat(12)), ...game(63, "foff")], midiOf);
    expect(weakest(known)).toBe(61);
    expect(weakest(after(NOTHING, 69, "oooooo"))).toBeUndefined();
    // Deux fautes ne prouvent rien.
    expect(weakest(after(NOTHING, 69, "ff"))).toBeUndefined();
  });
  it("le dit au joueur en quelques mots, sans rien affirmer d'une note trop peu jouée", () => {
    const said = (played: string): string => graspText(after(NOTHING, 68, played).get(68));
    expect(graspText(undefined)).toBe("Pas encore jouée.");
    expect([seen(undefined), seen({ rate: 0, times: 2 }), seen({ rate: 0, times: 3 })]).toEqual([false, false, true]);
    expect([said("f"), said("oo")]).toEqual(["À peine jouée.", "À peine jouée."]);
    expect(said("fff")).toBe("Elle t'échappe encore.");
    expect(said("off")).toBe("Réussie 3 fois sur 10.");
    expect(said("foooo")).toBe("Réussie 8 fois sur 10.");
    expect(said("oooooooo")).toBe("Réussie à chaque fois.");
    expect(said(`f${"o".repeat(26)}`)).toBe("Réussie presque à chaque fois.");
  });
  it("se garde et se relit, même abîmé", () => {
    const known = learn(NOTHING, [...game(68, "off"), ...game(69, "oooo")], midiOf);
    const read = readMastery(JSON.parse(JSON.stringify(writeMastery(known))));
    expect([...read.keys()]).toEqual([68, 69]);
    expect(read.get(68)!.rate).toBeCloseTo(1 / 3, 2);
    expect(read.get(68)!.times).toBe(3);
    for (const bad of [null, 3, "x", [], { 68: null }, { 68: [2, 3] }, { 68: [0.5, -1] }, { 68: ["a", "b"] }, { x: [1, 1] }, { 1e9: [1, 1] }, { 68: [NaN, 3] }]) expect(readMastery(bad).size, JSON.stringify(bad)).toBe(0);
  });
});
