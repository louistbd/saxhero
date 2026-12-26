import { beforeEach, expect, it, vi } from "vitest";
import { firstChoice, songFromSheet } from "../core/sheetSong";
import { readMusicXml } from "../core/musicxml";
import { exampleSheet } from "./exampleSheet";
import { addSong, allSongs, draft, mySongs, removeSong } from "./library";

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
  return () => vi.unstubAllGlobals();
});
const sheet = readMusicXml(exampleSheet());
const song = songFromSheet(sheet, firstChoice(sheet));

it("ajoute une partition, la retrouve, la retire", () => {
  expect(addSong(song)).toBe(true);
  expect(mySongs()).toEqual([song]);
  expect(allSongs().at(-1)).toEqual(song);
  removeSong(song.id);
  expect(mySongs()).toEqual([]);
});
it("une partition abîmée n'empêche pas de voir les autres", () => {
  const broken = [null, 7, "x", {}, { ...song, title: { toString: "x" } }, { ...song, credit: undefined }, { ...song, mood: 3 }, { ...song, melody: "zut" }, { ...song, chords: 4 }, { ...song, bpm: "vite" }, { ...song, bpm: 0 },
    { ...song, sections: "aucune" }, { ...song, sections: [{ name: 4, from: 1, to: 2 }] }, { ...song, preview: null }, { ...song, level: "Impossible" }, { ...song, style: "constructor" }, { ...song, id: "saints" }];
  localStorage.setItem("saxhero.partitions", JSON.stringify([...broken, song]));
  expect(mySongs().map((s) => s.id)).toEqual([song.id]);
  localStorage.setItem("saxhero.partitions", "{ce n'est pas une liste");
  expect(mySongs()).toEqual([]);
});
it("un brouillon abîmé est oublié", () => {
  localStorage.setItem("saxhero.brouillon", '{"title":"Air","notes":[{"midi":1e9}]}');
  expect(draft()).toBeUndefined();
});
