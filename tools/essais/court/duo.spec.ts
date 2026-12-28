/** « En duo » : l'autre instrument joue l'air, et le joueur la deuxième voix. */
import type { Page } from "@playwright/test";
import type { SoloRun } from "../../../src/ui/soloRun";
import { bilan, expect, lancer, MORCEAU, NOTES, ouvrir, RECORDS, robot, test } from "../aides";

/** Ce que le jeu demande au joueur, et ce que joue l'autre musicien. */
const partie = (page: Page): Promise<{ notes: number[]; air: string | undefined; voix: string | undefined }> => page.evaluate(() => {
  const { song, notes } = window.saxhero.run().timeline.score;
  return { notes: notes.map((n) => n.midi), air: song.lead?.melody, voix: song.lead?.voice };
});

test("la deuxième voix se joue et se garde, sans toucher au record de l'air", async ({ page }) => {
  await ouvrir(page, { reglages: { previews: false } });
  const choix = page.getByLabel("En duo");
  const quoi = page.locator(".quoi p");
  const record = page.locator(".morceau.choisi .record");
  await expect(choix).not.toBeChecked();
  await expect(quoi).toHaveText("À la vraie vitesse, pour le score.");
  await page.keyboard.press("d");
  await expect(choix).toBeChecked();
  await expect(quoi).toHaveText("La trompette joue l'air, et toi la deuxième voix.");

  await lancer(page, "jouer");
  await expect(page.locator(".titre-jeu p")).toHaveText(/^Jouer en duo, /);
  const duo = await partie(page);
  expect(duo).toMatchObject({ air: MORCEAU.melody, voix: "trompette" });
  expect(duo.notes).toHaveLength(NOTES);
  await robot(page);
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
  expect(await page.evaluate((cle) => Object.keys(JSON.parse(localStorage.getItem(cle) ?? "{}")), RECORDS)).toEqual([`${MORCEAU.id}/duo/auto`]);
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Autre morceau" }).click();

  // Le choix reste. Sans lui, on retrouve l'air, et son record à faire.
  await expect(record).toHaveText(/Record : \d/);
  await page.keyboard.press("d");
  await expect(record).toHaveText(/Pas encore de record/);
  await lancer(page, "jouer");
  await expect(page.locator(".titre-jeu p")).toHaveText(/^Jouer, /);
  const seul = await partie(page);
  expect(seul.air).toBeUndefined();
  expect(seul.notes).not.toEqual(duo.notes);
});

test("on l'apprend et on l'imprime ; un solo, lui, s'invente seul", async ({ page }) => {
  await ouvrir(page, { reglages: { previews: false, duo: true, instrument: "trompette", trumpetWelcomed: true } });
  await expect(page.locator(".quoi p")).toHaveText("Le saxophone joue l'air, et toi la deuxième voix.");
  await lancer(page, "apprendre");
  await expect(page.locator(".titre-jeu p")).toHaveText(/^Apprendre la 2e voix, /);
  expect((await partie(page)).voix).toBe("alto");
  await page.getByRole("button", { name: "Quitter" }).click();

  await page.getByRole("button", { name: "Imprimer la partition" }).click();
  await expect(page.locator(".feuille header")).toContainText("Trompette en si♭, 2e voix");
  await page.getByRole("button", { name: "Retour" }).click();

  await lancer(page, "improviser");
  expect(await page.evaluate(() => (window.saxhero.run() as unknown as SoloRun).options.song.lead)).toBeUndefined();
});
