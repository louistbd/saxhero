/** Le site construit, tel qu'il sera en ligne : il démarre, joue du son et reste léger. */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { SONGS } from "../../../src/songs";
import { commencer, expect, noter, REGLAGES, sonsPrets, test } from "../aides";

test("le site construit démarre, reste léger et lance une partie", async ({ page }) => {
  // Ce que le joueur télécharge vraiment : les morceaux sont du texte, compressé quatre fois en route.
  let poids = 0;
  page.on("requestfinished", (r) => void r.sizes().then((s) => { poids += s.responseBodySize; }, () => {}));
  await page.addInitScript((cle) => localStorage.setItem(cle, JSON.stringify({ welcomed: true })), REGLAGES);
  await page.goto("http://localhost:5198/");
  await sonsPrets(page);
  await commencer(page);
  await expect(page.locator(".morceau-tete")).toHaveCount(SONGS.length);
  noter(`poids du site au premier chargement : ${(poids / 1e6).toFixed(2)} Mo`);
  expect(poids, "la mesure compte bien les sons et les images").toBeGreaterThan(3e6);
  expect(poids).toBeLessThan(6.5e6);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  // Rien de ce qui sert aux essais ne part en ligne.
  expect(await page.evaluate(() => "saxhero" in window)).toBe(false);
});

test("le fichier unique s'ouvre d'un double-clic, sans internet, et garde les réglages", async ({ page }) => {
  const racine = resolve(import.meta.dirname, "../../..");
  execFileSync(process.execPath, ["tools/fichier-unique.mjs"], { cwd: racine });
  const reseau: string[] = [];
  await page.route(/^https?:/, (route) => { reseau.push(route.request().url()); return route.abort(); });
  await page.goto(pathToFileURL(resolve(racine, "dist-fichier/Sax Hero.html")).href);
  await commencer(page);
  await page.getByRole("button", { name: "Passer" }).click();
  await sonsPrets(page);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  await page.reload();
  await commencer(page);
  await expect(page.locator(".accueil")).toBeVisible();
  expect(reseau).toEqual([]);
});
