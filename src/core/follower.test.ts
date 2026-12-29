import { describe, expect, it } from "vitest";
import { Follower } from "./follower";

/** Des noires écrites toutes les demi-secondes, jouées aux heures données. */
function noires(follower: Follower, times: readonly number[], from = 0): void {
  times.forEach((now, i) => follower.play(now, (from + i) * 0.5, (from + i + 1) * 0.5));
}
const every = (seconds: number, count: number, first = 10): number[] => Array.from({ length: count }, (_, i) => first + i * seconds);

describe("l'orchestre qui attend", () => {
  it("attend la première note, part avec elle, avance à la vitesse demandée, puis attend la suivante", () => {
    const follower = new Follower(0.5, 2);
    expect(follower.at(500)).toBe(2);
    follower.play(10, 2, 3);
    expect(follower.at(10)).toBe(2);
    expect(follower.at(11)).toBeCloseTo(2.5);
    expect(follower.at(11.99)).toBeLessThan(3);
    expect(follower.at(12)).toBeCloseTo(3);
    expect(follower.at(60)).toBe(3);
  });
  it("ne recule jamais avant la note, même si l'heure entendue est en retard", () => {
    const follower = new Follower(1, 0);
    follower.play(10, 2, 3);
    expect(follower.at(9.9)).toBe(2);
  });
  it("sait à quelle heure la note suivante doit venir : avant, personne n'est en retard", () => {
    const follower = new Follower(0.5, 2);
    expect(follower.due).toBe(-Infinity);
    follower.play(10, 2, 3);
    expect(follower.due).toBeCloseTo(12);
  });
  it("prend l'allure du joueur en quelques notes, plus vite ou plus lentement", () => {
    const follower = new Follower(0.6, 0);
    noires(follower, every(0.6, 6));
    expect(follower.pace).toBeCloseTo(1.2, 1);
    const [slow, from] = [every(1.2, 12, 14), 6];
    noires(follower, slow, from);
    // Il arrive un peu avant le joueur, et l'attend : jamais après lui.
    expect(follower.due - slow.at(-1)!).toBeGreaterThan(0.9);
    expect(follower.due - slow.at(-1)!).toBeLessThanOrEqual(1.2);
  });
  it("si le joueur attend de voir arriver la note pour jouer, il garde son allure : les deux ne s'endorment pas ensemble", () => {
    const follower = new Follower(0.6, 0);
    let now = 10;
    for (let i = 0; i < 60; i++) {
      follower.play(now, i * 0.5, (i + 1) * 0.5);
      now = follower.due + 0.13;
    }
    expect(follower.pace).toBeCloseTo(1 / 0.6);
  });
  it("une hésitation n'est pas une allure : il repart presque comme avant", () => {
    const follower = new Follower(0.6, 0);
    noires(follower, every(0.7, 8));
    const before = follower.pace;
    follower.play(30, 4, 4.5);
    expect(follower.pace).toBeLessThan(before * 1.2);
    expect(follower.pace).toBeGreaterThanOrEqual(before);
  });
  it("un joueur qui cherche souvent ses notes le ralentit un peu ; dès qu'il les trouve, l'allure du début revient", () => {
    const follower = new Follower(0.6, 0);
    const home = follower.pace;
    let now = 10, i = 0;
    /** Joue cette note si longtemps après l'arrivée de l'orchestre. */
    const late = (seconds: number): void => { now = Math.max(now, follower.due) + seconds; follower.play(now, i * 0.5, ++i * 0.5); };
    // Une note sur trois se fait chercher.
    for (let k = 0; k < 60; k++) late(k % 3 ? 0.1 : 2.5);
    expect(follower.pace).toBeGreaterThan(home * 1.05);
    expect(follower.pace).toBeLessThan(home * 1.4);
    for (let k = 0; k < 12; k++) late(0.1);
    expect(follower.pace).toBeCloseTo(home, 1);
  });
  it("un joueur plus rapide que l'allure du début garde la sienne", () => {
    const follower = new Follower(0.6, 0);
    noires(follower, every(0.55, 10));
    const quick = follower.pace;
    expect(quick).toBeLessThan(1.2);
    let now = 14.95;
    for (let i = 9; i < 20; i++) follower.play((now = follower.due + 0.05), i * 0.5 + 0.5, i * 0.5 + 1);
    expect(now).toBeGreaterThan(15);
    expect(follower.pace).toBe(quick);
  });
  it("jamais plus vite que le vrai morceau, ni au point de s'endormir", () => {
    const fast = new Follower(0.6, 0);
    noires(fast, every(0.2, 20));
    expect(fast.pace).toBe(1);
    const slow = new Follower(0.6, 0);
    noires(slow, every(5, 30));
    expect(slow.pace).toBeGreaterThan(2);
    expect(slow.pace).toBeLessThanOrEqual(3);
  });
  it("compte la longueur des notes : une blanche tenue deux fois plus longtemps qu'une noire ne ralentit rien", () => {
    const follower = new Follower(1, 0);
    follower.play(10, 0, 0.5);
    follower.play(10.5, 0.5, 1.5);
    follower.play(11.5, 1.5, 2);
    follower.play(12, 2, 2.25);
    follower.play(12.25, 2.25, 3);
    expect(follower.pace).toBeCloseTo(1);
  });
  it("compte les fois où il a attendu le joueur. Le temps de réagir ne compte pas, la première note non plus", () => {
    const follower = new Follower(0.6, 0);
    let i = 0;
    const late = (seconds: number): void => follower.play(follower.due === -Infinity ? 100 : follower.due + seconds, i * 0.5, ++i * 0.5);
    for (const seconds of [0, 0.1, 0.4, -0.3, 0]) late(seconds);
    expect(follower.waits).toBe(0);
    for (const seconds of [0.8, 0.1, 6]) late(seconds);
    expect(follower.waits).toBe(2);
    follower.rest();
    late(0);
    expect(follower.waits).toBe(2);
  });
  it("dit à quelle vitesse le passage a été joué, hésitations comprises, pauses exclues", () => {
    const follower = new Follower(0.6, 0);
    expect(follower.speed).toBeUndefined();
    follower.play(10, 0, 0.5);
    expect(follower.speed).toBeUndefined();
    noires(follower, every(1, 4, 11), 1);
    expect(follower.speed).toBeCloseTo(0.5);
    follower.rest();
    noires(follower, every(1, 5, 900), 5);
    expect(follower.speed).toBeCloseTo(0.5);
    follower.play(909, 5, 5.5); // une noire qui se fait attendre cinq secondes
    expect(follower.speed).toBeCloseTo(4.5 / 13);
  });
  it("après une pause, reprend à la note attendue, à la même allure : la pause ne compte pas", () => {
    const follower = new Follower(0.6, 0);
    noires(follower, every(0.6, 8));
    const before = follower.pace;
    follower.rest();
    expect(follower.at(500)).toBe(4);
    expect(follower.due).toBe(-Infinity);
    follower.play(500, 4, 4.5);
    expect(follower.pace).toBe(before);
  });
});
