/** L'accueil avec tous les vrais morceaux : rien ne déborde, et on retrouve le morceau qu'on vient de jouer. */
import type { Page } from "@playwright/test";
import { expect, ouvrir, preparer, quitter, test } from "../aides";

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

test("dans le menu, une souris posée ne choisit rien : il faut la bouger", async ({ page }) => {
  await preparer(page);
  await page.goto("/");
  const vestiaire = page.getByRole("button", { name: "Vestiaire" });
  const choisie = page.locator(".entree.choisi");
  await expect(choisie).toHaveText(/^Jouer/);
  await vestiaire.hover();
  await expect(choisie).toHaveText("Vestiaire");

  // Le menu s'ouvre sous la souris, sans qu'on y touche.
  await page.reload();
  await expect(choisie).toBeVisible();
  await page.waitForTimeout(300);
  await expect(choisie).toHaveText(/^Jouer/);
  await page.keyboard.press("Space");
  await expect(page.locator(".accueil")).toBeVisible();
});

test("à la première visite non plus : la trompette posée sous la souris ne se choisit pas toute seule", async ({ page }) => {
  await preparer(page, { reglages: { welcomed: false } });
  await page.goto("/");
  const joue = (): Promise<unknown> => page.evaluate(() => (JSON.parse(localStorage.getItem("saxhero.reglages")!) as { instrument?: string }).instrument ?? "sax");
  const trompette = page.getByRole("button", { name: "Trompette" });
  const choisie = page.locator(".entree.choisi");
  await expect(choisie).toBeVisible();
  await page.keyboard.press("Space");
  await expect(trompette).toBeVisible();
  const { x, y, width, height } = (await trompette.boundingBox())!;

  await page.reload();
  await expect(choisie).toBeVisible();
  await page.mouse.move(x + width / 2, y + height / 2);
  for (let i = 0; i < 9 && !(await choisie.innerText()).startsWith("Jouer"); i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expect(trompette).toBeVisible();
  await page.waitForTimeout(300);
  expect(await joue()).toBe("sax");
  await page.mouse.move(x + width / 2 + 4, y + height / 2);
  await expect.poll(joue).toBe("trompette");
});
