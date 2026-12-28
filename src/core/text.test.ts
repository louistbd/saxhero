import { describe, expect, it } from "vitest";
import { shortTitle } from "./text";

describe("un titre trop long", () => {
  it("garde tel quel un titre qui a la place", () => {
    expect(shortTitle("  Georgia on My Mind ")).toBe("Georgia on My Mind");
    expect(shortTitle("a".repeat(60))).toBe("a".repeat(60));
  });
  it("s'arrête au bout d'un mot, et le dit", () => {
    expect(shortTitle("Un titre vraiment très très long, celui qu'on n'ose pas donner à une chanson")).toBe("Un titre vraiment très très long, celui qu'on n'ose pas…");
    // Le mot qui finit pile au bord reste entier, et la virgule ne traîne pas devant les points.
    expect(shortTitle("Le bal, ce soir, sur le port", 16)).toBe("Le bal, ce soir…");
  });
  it("coupe quand même un seul mot sans fin, sans casser un signe en deux", () => {
    expect(shortTitle("b".repeat(80))).toBe(`${"b".repeat(59)}…`);
    expect(shortTitle(`${"b".repeat(58)}🎷🎷🎷`)).toBe(`${"b".repeat(58)}…`);
    expect(shortTitle(`Le ${"b".repeat(80)}`)).toBe(`Le ${"b".repeat(56)}…`);
  });
  it("ne change plus un titre déjà raccourci", () => {
    const once = shortTitle("Une chanson dont le titre raconte déjà toute l'histoire, du début à la fin");
    expect(once.length).toBeLessThanOrEqual(60);
    expect(shortTitle(once)).toBe(once);
  });
});
