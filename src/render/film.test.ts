import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SOUND_CREDIT } from "./film";

describe("Une vidéo sort du jeu : elle emporte ses crédits", () => {
  const names = /^Sons du jeu : (.+) \(CC BY, modifiés\)$/.exec(SOUND_CREDIT)![1]!.split(", ").map((name) => name.split(" ").at(-1)!);
  const sections = readFileSync("CREDITS.md", "utf8").split(/^## /m).slice(1);

  it("nomme l'auteur de chaque son sous licence CC BY", () => {
    // Avant chaque licence CC BY des crédits, il y a le nom de celui qui l'a donnée.
    const authors = sections.flatMap((s) => s.split("licenses/by/").slice(0, -1).map((before) => names.findLast((name) => before.includes(name))));
    expect(authors).toEqual(["MTG", "kinwie", "Brosowsky", "Learman"]);
  });

  it("ne nomme personne d'autre", () => {
    expect(names).toEqual(["MTG", "kinwie", "Brosowsky", "Learman"]);
  });
});
