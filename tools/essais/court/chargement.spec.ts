import { commencer, expect, preparer, sonsPrets, test } from "../aides";

test("échec du chargement des sons : message clair, puis nouvel essai réussi", async ({ page, erreurs }) => {
  let panne = true;
  let refus = 0;
  await page.route("**/sons/alto-77.mp3", (route) => {
    if (!panne) return route.continue();
    refus++;
    return route.abort();
  });
  await preparer(page);
  await page.goto("/");
  await commencer(page);
  await expect(page.locator(".etat")).toContainText("n'ont pas pu être chargés", { timeout: 30_000 });
  // Le message ne recouvre aucun bouton.
  expect(await page.evaluate(() => {
    const m = document.querySelector(".etat")!.getBoundingClientRect();
    return [...document.querySelectorAll("button")].filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.left < m.right && r.right > m.left && r.top < m.bottom && r.bottom > m.top;
    }).map((b) => b.textContent);
  })).toEqual([]);
  // La panne dure : on reste sur l'accueil, sans écran cassé.
  await page.locator(".mode.jouer").click();
  await expect.poll(() => refus).toBe(2);
  await expect(page.locator(".etat")).toContainText("n'ont pas pu");
  await expect(page.locator(".accueil")).toBeVisible();
  panne = false;
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible({ timeout: 30_000 });
  erreurs.length = 0; // la panne voulue a rempli la console
});

test("cliquer avant la fin du chargement : la partie part dès que les sons sont là", async ({ page }) => {
  let ouvrirVanne = (): void => {};
  const vanne = new Promise<void>((r) => { ouvrirVanne = r; });
  await page.route("**/sons/piano-*.mp3", async (route) => { await vanne; await route.continue(); });
  await preparer(page);
  await page.goto("/");
  await commencer(page);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".etat")).toContainText("Les sons arrivent");
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".accueil")).toBeVisible();
  ouvrirVanne();
  await expect(page.locator(".jeu.jouer")).toBeVisible({ timeout: 30_000 });
});

test("cliquer puis aller ailleurs pendant le chargement : le jeu n'arrache pas le joueur à son écran", async ({ page }) => {
  let ouvrirVanne = (): void => {};
  const vanne = new Promise<void>((r) => { ouvrirVanne = r; });
  await page.route("**/sons/piano-*.mp3", async (route) => { await vanne; await route.continue(); });
  await preparer(page);
  await page.goto("/");
  await commencer(page);
  await page.locator(".mode.jouer").click();
  await page.getByRole("button", { name: "Réglages" }).click();
  ouvrirVanne();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await sonsPrets(page);
});
