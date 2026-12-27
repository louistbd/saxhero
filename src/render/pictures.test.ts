import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { HATS, HERO, TRUMPETER } from "./heros-data";
import { createPictures, posesOf } from "./pictures";

/** Une fausse image de `width` × `height` pixels, qui sait si on l'a jetée. */
const fake = (width: number, height: number) => ({ width, height, close: vi.fn() }) as unknown as ImageBitmap;
const settled = (): Promise<void> => new Promise((r) => { setTimeout(r, 0); });

describe("images prêtes à dessiner", () => {
  it("la première demande lance le chargement, une seule fois ; ensuite l'image est là", async () => {
    const image = fake(10, 10);
    const open = vi.fn(() => Promise.resolve(image));
    const pictures = createPictures(open);
    expect(pictures.get("a.webp")).toBeUndefined();
    expect(pictures.settled("a.webp")).toBe(false);
    expect(await pictures.load("a.webp")).toBe(image);
    expect(pictures.get("a.webp")).toBe(image);
    expect(pictures.settled("a.webp")).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });
  it("une image absente n'est attendue qu'une fois : il n'y a plus rien à espérer", async () => {
    const open = vi.fn(() => Promise.reject(new Error("404")));
    const pictures = createPictures(open);
    expect(await pictures.load("a.webp")).toBeUndefined();
    expect(pictures.get("a.webp")).toBeUndefined();
    expect(pictures.settled("a.webp")).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });
  it("pas de nom, pas d'image, et rien à charger", async () => {
    const open = vi.fn(() => Promise.resolve(fake(1, 1)));
    const pictures = createPictures(open);
    expect(pictures.get("")).toBeUndefined();
    expect(pictures.settled("")).toBe(true);
    expect(await pictures.load("")).toBeUndefined();
    expect(open).not.toHaveBeenCalled();
  });
  it("chaque arrivée se compte, réussie ou non : un écran immobile sait qu'il doit se redessiner", async () => {
    const pictures = createPictures((path) => (path === "a" ? Promise.resolve(fake(1, 1)) : Promise.reject(new Error("404"))));
    expect(pictures.arrivals).toBe(0);
    await Promise.all([pictures.load("a"), pictures.load("b")]);
    expect(pictures.arrivals).toBe(2);
  });
  it("au-delà de la place prévue, la plus ancienne s'en va, jamais celle qu'on vient de dessiner", async () => {
    const images: Record<string, ImageBitmap> = { a: fake(100, 100), b: fake(100, 100), c: fake(100, 100) };
    // De la place pour deux images de 100 × 100, à quatre octets par pixel.
    const pictures = createPictures((path) => Promise.resolve(images[path]!), 80_000);
    await pictures.load("a");
    await pictures.load("b");
    pictures.get("a");
    await pictures.load("c");
    expect(images["b"]!.close).toHaveBeenCalled();
    expect(images["a"]!.close).not.toHaveBeenCalled();
    expect(pictures.get("a")).toBe(images["a"]);
    expect(pictures.get("c")).toBe(images["c"]);
  });
  it("une image oubliée revient dès qu'on la redemande", async () => {
    const open = vi.fn(() => Promise.resolve(fake(100, 100)));
    const pictures = createPictures(open, 40_000);
    await pictures.load("a");
    await pictures.load("b");
    expect(pictures.get("a")).toBeUndefined();
    await settled();
    expect(pictures.get("a")).toBeDefined();
    expect(open).toHaveBeenCalledTimes(3);
  });
  it("plus grande à elle seule que la place prévue, une image reste quand même", async () => {
    const pictures = createPictures(() => Promise.resolve(fake(1000, 1000)), 40_000);
    await pictures.load("a");
    expect(pictures.get("a")).toBeDefined();
  });
});

/** Largeur et hauteur d'une image WebP avec transparence, lues dans son en-tête. */
function sizeOf(path: string): readonly [number, number] {
  const d = readFileSync(path);
  expect(d.toString("latin1", 12, 16), path).toBe("VP8X");
  return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)];
}

describe("petites planches du jeu calme", () => {
  const acts = Object.keys(HERO.acts).length;
  it("existent pour les deux canards et tous les chapeaux, une case par geste", () => {
    const sheets = [HERO, { ...TRUMPETER, width: HERO.width, height: HERO.height }, ...Object.values(HATS)];
    for (const { file, width, height } of sheets) {
      const path = `public/${posesOf(file)}`;
      expect(existsSync(path), path).toBe(true);
      expect(sizeOf(path), path).toEqual([width * acts, height]);
    }
  });
  it("sont bien plus légères que les grandes", () => {
    const weight = (file: string): number => readFileSync(`public/${file}`).length;
    for (const { file } of [HERO, TRUMPETER, ...Object.values(HATS)]) expect(weight(posesOf(file)), file).toBeLessThan(weight(file) / 2);
  });
});
