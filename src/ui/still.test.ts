import { describe, expect, it } from "vitest";
import { createStill, write } from "./still";

describe("un écran immobile", () => {
  it("ne se redessine que si quelque chose a changé", () => {
    let now = 0;
    const changed = createStill(() => now);
    expect(changed("sol", 800, true)).toBe(true);
    now = 16;
    expect(changed("sol", 800, true)).toBe(false);
    now = 32;
    expect(changed("la", 800, true)).toBe(true);
    now = 48;
    expect(changed("la", 800, false)).toBe(true);
    now = 64;
    expect(changed("la", 800, false)).toBe(false);
  });
  it("se redessine quand même une fois par seconde, au cas où le navigateur aurait perdu l'image", () => {
    let now = 0;
    const changed = createStill(() => now);
    const drawn = Array.from({ length: 301 }, (_, i) => { now = i * 10; return changed("sol"); });
    expect(drawn.flatMap((d, i) => (d ? [i * 10] : []))).toEqual([0, 1000, 2000, 3000]);
  });
});

it("un texte n'est écrit que s'il change : réécrire le même refait la mise en page", () => {
  const written: string[] = [];
  let content = "";
  const el = { get textContent() { return content; }, set textContent(text: string) { content = text; written.push(text); } };
  for (const text of ["", "do", "do", "do", "ré", ""]) write(el, text);
  expect(written).toEqual(["do", "ré", ""]);
});
