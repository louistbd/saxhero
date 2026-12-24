/** La partition fixe : les notes ne bougent pas, la barre avance, et le jeu juge pareil. */
import type { Page } from "@playwright/test";
import { bilan, expect, lancer, ouvrir, robot, temps, test } from "../aides";

/** La fin de la première ligne, loin de la barre jaune pendant la première mesure. */
async function finDeLigne(page: Page): Promise<Buffer> {
  const { width, height } = page.viewportSize()!;
  return page.screenshot({ clip: { x: width * 0.7, y: height * 0.2, width: width * 0.28, height: height * 0.4 } });
}

for (const stillPage of [true, false])
  test(stillPage ? "partition fixe : les notes ne bougent pas quand la barre avance" : "partition qui défile : les notes avancent", async ({ page }) => {
    await ouvrir(page, { reglages: { autoBreath: true, stillPage } });
    await lancer(page, "jouer");
    const jusqu = (t: number): Promise<void> => expect.poll(() => temps(page), { timeout: 15_000, intervals: [20] }).toBeGreaterThan(t);
    // Le décompte est au milieu de la partition : on attend qu'il soit parti.
    await jusqu(0.15);
    const avant = await finDeLigne(page);
    await jusqu(0.6);
    expect((await finDeLigne(page)).equals(avant)).toBe(stillPage);
  });

test("partition fixe : on la choisit dans les réglages, et jouée juste, tout est bon", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await page.getByRole("button", { name: "Réglages" }).click();
  const bouton = page.getByLabel("Partition fixe");
  await expect(bouton).not.toBeChecked();
  await page.getByText("Partition fixe").click();
  await expect(bouton).toBeChecked();
  await page.getByRole("button", { name: "Retour" }).click();
  await lancer(page, "jouer");
  await robot(page);
  expect(await page.evaluate(() => window.saxhero.app.settings.stillPage)).toBe(true);
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});
