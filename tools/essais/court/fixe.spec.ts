/** La partition fixe : les notes ne bougent pas, la barre avance, et le jeu juge pareil. */
import type { Page } from "@playwright/test";
import { bilan, expect, lancer, ouvrir, robot, temps, test } from "../aides";

/** La fin de la première ligne, loin de la barre jaune pendant la première mesure. */
async function finDeLigne(page: Page): Promise<Buffer> {
  const { width, height } = page.viewportSize()!;
  return page.screenshot({ clip: { x: width * 0.7, y: height * 0.2, width: width * 0.28, height: height * 0.4 } });
}

for (const fixedPage of [true, false])
  test(fixedPage ? "partition fixe : les notes ne bougent pas quand la barre avance" : "partition qui défile : les notes avancent", async ({ page }) => {
    await ouvrir(page, { reglages: { autoBreath: true, fixedPage } });
    await lancer(page, "jouer");
    const jusqu = (t: number): Promise<void> => expect.poll(() => temps(page), { timeout: 15_000, intervals: [20] }).toBeGreaterThan(t);
    // Le décompte est au milieu de la partition : on attend qu'il soit parti.
    await jusqu(0.15);
    const avant = await finDeLigne(page);
    await jusqu(0.6);
    expect((await finDeLigne(page)).equals(avant)).toBe(fixedPage);
  });

test("partition fixe : jouée juste, tout est bon, et on change de partition en pause", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false, fixedPage: true } });
  await lancer(page, "jouer");
  await robot(page);
  await expect.poll(() => temps(page), { timeout: 15_000, intervals: [30] }).toBeGreaterThan(2);
  await page.keyboard.press("Escape");
  const bouton = page.getByLabel("Partition fixe");
  await expect(bouton).toBeChecked();
  await page.locator(".etiquette .bascule").click();
  await expect(bouton).not.toBeChecked();
  expect(await page.evaluate(() => window.saxhero.app.settings.fixedPage)).toBe(false);
  await page.locator(".etiquette .bascule").click();
  await page.keyboard.press("Escape");
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});
