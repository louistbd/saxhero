/** Fluidité : combien d'images par seconde, et combien de temps le jeu lui-même prend pour dessiner. */
import type { Page } from "@playwright/test";
import { expect, lancer, noter, ouvrir, test } from "../aides";

test("le dessin d'une image laisse de la marge", async ({ page }) => {
  await page.addInitScript(() => {
    const code: number[] = [];
    const images: number[] = [];
    const couts = new Map<string, number>();
    Object.assign(window, { fluidite: { code, images, couts } });
    const demander = window.requestAnimationFrame.bind(window);
    let avant = 0;
    window.requestAnimationFrame = (dessin) => demander((t) => {
      const debut = performance.now();
      images.push(debut - avant);
      avant = debut;
      dessin(t);
      code.push(performance.now() - debut);
    });
    // Le temps passé dans chaque opération du Canvas, pour savoir laquelle coûte cher.
    const proto = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const nom of ["fill", "stroke", "fillText", "strokeText", "drawImage", "clearRect", "fillRect", "clip", "measureText"]) {
      const original = proto[nom]!;
      proto[nom] = function (this: unknown, ...a: unknown[]) {
        const debut = performance.now();
        const r = original.apply(this, a);
        couts.set(nom, (couts.get(nom) ?? 0) + performance.now() - debut);
        return r;
      };
    }
  });
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.waitForTimeout(1000);
  const mesurer = () => page.evaluate(async () => {
    const { code, images, couts } = (window as unknown as { fluidite: { code: number[]; images: number[]; couts: Map<string, number> } }).fluidite;
    code.length = images.length = 0;
    couts.clear();
    await new Promise((r) => setTimeout(r, 3000));
    const milieu = (t: number[]): number => [...t].sort((a, b) => a - b)[t.length >> 1]!;
    return {
      parSeconde: images.length / 3, image: milieu(images), code: milieu(code),
      couts: [...couts].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([nom, ms]) => `${nom} ${(ms / code.length).toFixed(1)}`).join(", "),
    };
  });
  const f = await mesurer();
  noter(`fluidité : ${f.parSeconde.toFixed(0)} images par seconde ; ${f.image.toFixed(1)} ms par image, dont ${f.code.toFixed(1)} ms de code du jeu (${f.couts})`);
  // À 60 images par seconde, on a 16,7 ms. Firefox sans carte graphique dessine dans ce temps-là : environ 7 ms.
  expect(f.code).toBeLessThan(12);
});

test("la partition défile sans à-coups, même quand l'heure du son en a", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.waitForTimeout(1500);
  const sauts = await page.evaluate(async () => {
    const { app, run } = window.saxhero;
    const partie = run();
    const dessiner = partie.frame.bind(partie);
    const images: { ms: number; montree: number; entendue: number }[] = [];
    partie.frame = (ms) => {
      dessiner(ms);
      images.push({ ms, montree: partie.time, entendue: app.audio.heard() });
    };
    await new Promise((r) => setTimeout(r, 3000));
    // D'une image à l'autre, la musique doit avancer d'autant que l'écran. En millisecondes.
    const ecarts = (heure: "montree" | "entendue"): number[] => images.slice(1)
      .map((im, i) => Math.abs((im[heure] - images[i]![heure]) * 1000 - (im.ms - images[i]!.ms))).sort((a, b) => a - b);
    const resumer = (l: number[]) => ({ milieu: l[l.length >> 1]!, presque: l[Math.floor(l.length * 0.95)]! });
    return { montree: resumer(ecarts("montree")), entendue: resumer(ecarts("entendue")), images: images.length };
  });
  const dire = (r: { milieu: number; presque: number }): string => `${r.milieu.toFixed(2)} ms, 95 % sous ${r.presque.toFixed(2)} ms`;
  noter(`à-coups d'une image à l'autre : heure du son ${dire(sauts.entendue)} ; partition ${dire(sauts.montree)} (${sauts.images} images)`);
  expect(sauts.images).toBeGreaterThan(30);
  expect(sauts.montree.presque).toBeLessThan(0.7);
});

/** Compte les images posées sur les canevas pendant `ms`. */
const dessins = (page: Page, ms: number): Promise<number> => page.evaluate(async (ms) => {
  const fenetre = window as unknown as { dessins?: number };
  if (fenetre.dessins === undefined) {
    const proto = CanvasRenderingContext2D.prototype;
    const dessiner = proto.drawImage;
    proto.drawImage = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      fenetre.dessins!++;
      return (dessiner as (...a: unknown[]) => void).apply(this, a);
    } as typeof proto.drawImage;
  }
  fenetre.dessins = 0;
  await new Promise((r) => setTimeout(r, ms));
  return fenetre.dessins;
}, ms);

test("quand rien ne bouge, l'accueil ne se redessine pas ; dès qu'on choisit un morceau, si", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true });
  await page.waitForTimeout(1500);
  // Une image par seconde au plus, de trois dessins : le décor, le canard, son chapeau. Il y en avait cent quatre-vingts.
  expect(await dessins(page, 3000)).toBeLessThanOrEqual(12);
  const change = dessins(page, 1000);
  await page.keyboard.press("ArrowDown");
  expect(await change).toBeGreaterThanOrEqual(3);
  expect(await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.decor")!;
    const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
    // Ni vide, ni le fond uni d'attente : un vrai décor.
    return new Set(Array.from({ length: 400 }, (_, i) => data.slice(i * 4000, i * 4000 + 3).join())).size;
  })).toBeGreaterThan(50);
});

test("la tablature se repose, elle aussi, tant qu'on ne touche à rien", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Tablature", exact: true }).click();
  await page.waitForTimeout(1500);
  // L'ombre et l'instrument, une fois par seconde. Il y en avait cent vingt.
  expect(await dessins(page, 3000)).toBeLessThanOrEqual(8);
  const change = dessins(page, 1000);
  await page.keyboard.down("KeyD");
  expect(await change).toBeGreaterThanOrEqual(3);
  await page.keyboard.up("KeyD");
});

test("le décor animé, lui, vit à chaque image", async ({ page }) => {
  await ouvrir(page, { reglages: { motion: true } });
  await page.waitForTimeout(1500);
  expect(await dessins(page, 2000)).toBeGreaterThan(90);
});
