/** Le site construit, tel qu'il sera en ligne : il démarre, joue du son et reste léger. */
import { expect, REGLAGES, test } from "../aides";

test("le site construit démarre, reste léger et lance une partie", async ({ page }) => {
  let poids = 0;
  page.on("response", (r) => void r.body().then((b) => { poids += b.length; }, () => {}));
  await page.addInitScript((cle) => localStorage.setItem(cle, JSON.stringify({ welcomed: true })), REGLAGES);
  await page.goto("http://localhost:5198/");
  await expect(page.locator(".indice")).toContainText("Pose les doigts", { timeout: 30_000 });
  await expect(page.locator(".anche")).toHaveCount(3);
  console.log(`Poids du site au premier chargement : ${(poids / 1e6).toFixed(2)} Mo`);
  expect(poids).toBeLessThan(2.5e6);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  // Rien de ce qui sert aux essais ne part en ligne.
  expect(await page.evaluate(() => "saxhero" in window)).toBe(false);
});
