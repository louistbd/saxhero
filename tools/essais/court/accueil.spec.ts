/** L'accueil avec tous les vrais morceaux : rien ne déborde, et on retrouve le morceau qu'on vient de jouer. */
import type { Page } from "@playwright/test";
import { expect, ouvrir, quitter, test } from "../aides";

/** Le morceau choisi est entier dans la liste, et la page ne défile pas. */
const enPlace = (page: Page): Promise<void> => expect.poll(() => page.evaluate(() => {
  const liste = document.querySelector(".morceaux")!.getBoundingClientRect();
  const choisi = document.querySelector(".morceau.choisi")!.getBoundingClientRect();
  const page = document.documentElement;
  return { visible: choisi.top >= liste.top && choisi.bottom <= liste.bottom, deborde: page.scrollWidth > innerWidth || page.scrollHeight > innerHeight };
})).toEqual({ visible: true, deborde: false });

for (const [width, height] of [[1024, 600], [1280, 720], [1440, 810]] as const)
  test(`l'accueil avec tous les morceaux, en ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page, { vraisMorceaux: true });
    const choisi = page.locator(".morceau.choisi .morceau-tete b");
    await enPlace(page);
    const premier = await choisi.innerText();

    // La flèche du haut, sur le premier, mène au dernier ; celle du bas en revient.
    await page.keyboard.press("ArrowUp");
    await expect(choisi).toHaveText(await page.locator(".morceau:visible .morceau-tete b").last().innerText());
    await enPlace(page);
    await page.keyboard.press("ArrowDown");
    await expect(choisi).toHaveText(premier);
    await enPlace(page);

    // Chaque filtre montre des morceaux, et le morceau choisi en fait partie. Sur un petit écran, le nombre disparaît.
    for (const filtre of [/^Parker/, /^Coltrane/, /^Tous/]) {
      await page.getByRole("button", { name: filtre }).click();
      expect(await page.locator(".morceau:visible").count()).toBeGreaterThan(1);
      await enPlace(page);
    }

    // Au milieu du jazz, on joue puis on quitte : même morceau, même filtre.
    await page.getByRole("button", { name: /^Jazz/ }).click();
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowDown");
    await enPlace(page);
    const joue = await choisi.innerText();
    const visibles = await page.locator(".morceau:visible").count();
    await page.keyboard.press("Enter");
    await expect(page.locator(".jeu")).toBeVisible();
    await quitter(page);
    await expect(choisi).toHaveText(joue);
    await expect(page.locator(".morceau:visible")).toHaveCount(visibles);
    await enPlace(page);
  });
