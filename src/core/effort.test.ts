import { expect, it } from "vitest";
import { SONGS } from "../songs";
import { effortOf, factsOf, levelFor } from "./effort";
import { compileScore, makeTimeline } from "./notation";
import { songFor } from "./transpose";

const effort = (id: string): number => effortOf(SONGS.find((s) => s.id === id)!);

it("range les morceaux validés dans l'ordre où ils se jouent, du plus facile au plus difficile", () => {
  const order = ["lumiere", "trottoir", "saints", "joie", "aurevoir", "lac", "yeuxnoirs", "cancan", "montagne", "entertainer"];
  const efforts = order.map(effort);
  expect(efforts).toEqual([...efforts].sort((a, b) => a - b));
  expect(efforts.map(levelFor)).toEqual([...Array(5).fill("Facile"), "Moyen", "Moyen", ...Array(3).fill("Difficile")]);
});
it("monte avec la vitesse", () => {
  const song = SONGS.find((s) => s.id === "saints")!;
  expect(effortOf({ ...song, bpm: song.bpm * 2 })).toBeGreaterThan(effortOf(song) * 1.5);
});
it("mesure la trompette à la même échelle : un air créé avec elle a les bonnes étoiles", () => {
  const ratios = SONGS.map((s) => effortOf(songFor(s, "trompette")) / effortOf(s));
  const mean = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  expect(mean).toBeGreaterThan(0.9);
  expect(mean).toBeLessThan(1.1);
});
it("donne aussi la durée, et ne recommence pas le calcul pour le même morceau", () => {
  const song = SONGS.find((s) => s.id === "saints")!;
  expect(factsOf(song).seconds).toBe(makeTimeline(compileScore(song), 1).duration);
  expect(factsOf(song).effort).toBe(effortOf(song));
  expect(factsOf(song)).toBe(factsOf(song));
});
// « Boule à facettes » garde le niveau validé en jouant.
it.each(SONGS.filter((s) => s.id !== "facettes").map((s) => [s.title, s] as const))("a des étoiles qui disent vrai : %s", (_, song) => {
  const measured = effortOf(song);
  expect(song.level, `effort mesuré : ${measured.toFixed(1)}`).toBe(levelFor(measured));
});
