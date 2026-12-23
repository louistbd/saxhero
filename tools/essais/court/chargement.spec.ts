import { expect, preparer, sonsPrets, test } from "../aides";

test("échec du chargement des sons : message clair, puis nouvel essai réussi", async ({ page, erreurs }) => {
  let panne = true;
  await page.route("**/sons/sax-60.mp3", (route) => (panne ? route.abort() : route.continue()));
  await preparer(page);
  await page.goto("/");
  await expect(page.locator(".indice")).toContainText("n'ont pas pu être chargés", { timeout: 30_000 });
  // La panne dure : on reste sur l'accueil, sans écran cassé.
  await page.locator(".mode.jouer").click();
  await expect.poll(() => erreurs.filter((e) => e.includes("sax-60") || /fetch|network|load/i.test(e)).length).toBeGreaterThan(1);
  await expect(page.locator(".accueil")).toBeVisible();
  panne = false;
  await expect(page.locator(".indice")).toContainText("n'ont pas pu");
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
  await expect(page.locator(".indice")).toContainText("Les sons arrivent");
  await page.locator(".mode.jouer").click();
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
  await page.locator(".mode.jouer").click();
  await page.getByRole("button", { name: "Réglages" }).click();
  ouvrirVanne();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await sonsPrets(page);
});
