/** Le bouton « Jazz » de l'accueil : ne montrer que ces morceaux. */
import type { Page } from "@playwright/test";
import { MORCEAU, expect, ouvrir, test } from "../aides";

/** Quatre morceaux d'essai, dont deux de jazz, et un seul que Parker a joué. */
const QUATRE = [undefined, "jazz", undefined, "jazz"].map((genre, i) => ({ ...MORCEAU, id: `essai${i + 1}`, title: `Morceau ${i + 1}`, genre, ...(i === 3 && { playedBy: ["Charlie Parker"] }) }));

const avecDuJazz = (page: Page): Promise<unknown> =>
  page.route(/\/src\/songs\/index\.ts/, (route) => route.fulfill({ contentType: "text/javascript", body: `export const SONGS = ${JSON.stringify(QUATRE)};` }));

test("« Jazz » ne montre que le jazz, au clic comme aux flèches", async ({ page }) => {
  await avecDuJazz(page);
  await ouvrir(page, { vraisMorceaux: true });
  const visibles = page.locator(".morceau:visible .morceau-tete b");
  const choisi = page.locator(".morceau.choisi .morceau-tete b");
  await expect(visibles).toHaveCount(4);
  await expect(choisi).toHaveText("Morceau 1");

  // Le morceau choisi n'est pas du jazz : on passe au premier qui en est.
  await page.getByRole("button", { name: "Jazz (2)" }).click();
  await expect(visibles).toHaveText(["Morceau 2", "Morceau 4"]);
  await expect(choisi).toHaveText("Morceau 2");
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 4");
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 2");
  await page.keyboard.press("ArrowUp");
  await expect(choisi).toHaveText("Morceau 4");

  // Seul le quatrième est de Parker ; personne n'est de Coltrane, donc pas de bouton.
  await page.getByRole("button", { name: "Parker (1)" }).click();
  await expect(visibles).toHaveText(["Morceau 4"]);
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 4");
  await expect(page.getByRole("button", { name: /Coltrane/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Tous (4)" }).click();
  await expect(visibles).toHaveCount(4);
  await expect(choisi).toHaveText("Morceau 4");
});

test("sans morceau de jazz, le bouton n'est pas là", async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator(".morceau")).toHaveCount(1);
  await expect(page.locator(".filtres")).toHaveCount(0);
});
