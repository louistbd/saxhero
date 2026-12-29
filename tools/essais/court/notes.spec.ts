import type { Page } from "@playwright/test";
import { bilan, expect, lancer, ouvrir, quitter, robot, test } from "../aides";

const NOTES = "saxhero.notes";
const gardees = (page: Page): Promise<Record<string, Record<string, [number, number]>>> => page.evaluate((cle) => JSON.parse(localStorage.getItem(cle) ?? "{}"), NOTES);

test("la Tablature s'ouvre sur la note qui échappe, et la fait travailler dans un vrai morceau", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(([cle, notes]) => { if (!localStorage.getItem(cle)) localStorage.setItem(cle, notes); }, [NOTES, '{"souffle":{"74":[0.4,5]},"auto":{"60":[0,9]}}'] as const);
  await ouvrir(page, { reglages: { autoBreath: false } });
  await page.getByRole("button", { name: "Tablature" }).click();
  const [choisie, fiche] = [page.locator('.registre .note[aria-pressed="true"]'), page.locator(".fiche-note")];
  await expect(choisie).toHaveAttribute("aria-label", "ré médium");
  await expect(fiche).toContainText("Réussie 4 fois sur 10.");
  await expect(page.locator(".note .part")).toHaveCount(1);

  const sol = page.getByRole("button", { name: "sol grave", exact: true });
  await sol.click();
  await expect(fiche).toContainText("Pas encore jouée.");
  await page.getByRole("button", { name: "Travailler cette note" }).click();
  await expect(page.locator(".jeu .tour")).toHaveText("Le sol grave revient 2 fois dans ces mesures.");
  expect(await page.evaluate(() => window.saxhero.run().options)).toMatchObject({ mode: "entrainer", fromMeasure: 2, toMeasure: 4, loop: true });
  // Un tour où tous les sol sont des la.
  await robot(page, { fausses: [3, 7, 8] });
  await expect(page.locator(".tour")).toHaveText("3 notes ratées. On recommence !", { timeout: 20_000 });
  await page.evaluate(() => window.arreterRobot());
  await quitter(page);

  // On revient à la même note, avec ce que le jeu vient d'en apprendre.
  await expect(choisie).toHaveAttribute("aria-label", "sol grave");
  await expect(fiche).toContainText("Elle t'échappe encore.");
  await expect(sol.locator(".part")).toHaveAttribute("style", "--part: 0;");
  await expect(page.getByRole("button", { name: "la grave", exact: true }).locator(".part")).toHaveCount(0);

  // Un tour sans faute à la vraie vitesse, puis le morceau entier.
  await page.getByRole("button", { name: "Travailler cette note" }).click();
  await expect(page.locator(".jeu")).toBeVisible();
  await page.locator('.atelier input[type="range"]').fill("100");
  await robot(page);
  await expect(page.getByRole("heading", { name: "Passage réussi !" })).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Jouer le morceau" }).click();
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  await robot(page);
  expect((await bilan(page)).ratees).toBe(0);
  await page.locator(".etiquette").getByRole("button", { name: "Tablature" }).click();
  await expect(choisie).toHaveAttribute("aria-label", "sol grave");
  // Trois fautes, puis six réussites.
  await expect(fiche).toContainText("Réussie 7 fois sur 10.");
  // L'autre façon de jouer garde son propre compte.
  expect((await gardees(page))["auto"]).toEqual({ "60": [0, 9] });
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".morceaux")).toBeVisible();
});

test("la démonstration et la réécoute n'apprennent rien au jeu", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page);
  await bilan(page);
  await page.evaluate(() => window.arreterRobot());
  const avant = await gardees(page);
  expect(avant).toEqual({ auto: { "65": [1, 2], "67": [1, 3], "69": [1, 1], "70": [1, 1], "72": [1, 1], "73": [1, 1], "74": [1, 1] } });
  await page.getByRole("button", { name: "Réécouter" }).click();
  await page.waitForFunction(() => window.saxhero.run().results.size > 3, undefined, { timeout: 20_000 });
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Revenir au bilan" }).click();
  await page.getByRole("button", { name: "Rejouer" }).click();
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Écouter" }).click();
  await page.waitForFunction(() => window.saxhero.run().time > 5, undefined, { timeout: 20_000 });
  await quitter(page);
  expect(await gardees(page)).toEqual(avant);
});
