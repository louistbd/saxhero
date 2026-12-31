/** Un autre orchestre pour le même morceau : Georgia en bossa. */
import { RECORDS, commencer, expect, lancer, ouvrir, quitter, robot, sonsPrets, test } from "../aides";

test("un morceau se joue avec un autre orchestre, qui garde ses propres records", async ({ page }) => {
  await ouvrir(page, { reglages: { previews: false } });
  const carte = page.locator(".vitrine");
  const orchestre = page.getByLabel("Orchestre");
  // Celui du morceau d'abord, puis les autres.
  await expect(orchestre.locator("option")).toHaveText(["Swing", "Bossa", "Manouche", "Nouvelle-Orléans", "Soul", "Funk", "House"]);
  await expect(carte).toContainText("Essai. 0 min 06.");

  await lancer(page, "jouer");
  await robot(page);
  await expect(page.locator(".etiquette h2")).toHaveText("Magnifique !", { timeout: 30_000 });
  await page.getByRole("button", { name: "Autre morceau" }).click();
  await expect(carte).toContainText("Record :");

  // La touche O passe au suivant, et revient au premier après le dernier.
  await page.keyboard.press("o");
  await expect(orchestre).toHaveValue("bossa");
  for (let i = 0; i < 6; i++) await page.keyboard.press("o");
  await expect(orchestre).toHaveValue("swing");
  await orchestre.selectOption("Funk");
  await expect(carte).toContainText("Essai. 0 min 09. Pas encore de record.");
  await lancer(page, "jouer");
  await expect(page.locator(".titre-jeu h1")).toHaveText("Morceau d'essai en funk");
  expect(await page.evaluate(() => { const { style, bpm } = window.saxhero.run().timeline.score.song; return [style, bpm]; })).toEqual(["funk", 112]);
  await robot(page);
  await expect(page.locator(".etiquette h2")).toHaveText("Magnifique !", { timeout: 30_000 });
  expect(Object.keys(await page.evaluate((cle) => JSON.parse(localStorage.getItem(cle) ?? "{}") as object, RECORDS)).sort()).toEqual(["essai/auto", "essai/funk/auto"]);

  // Le choix reste, même après avoir fermé le jeu ; l'orchestre du morceau est toujours là.
  await page.reload();
  await sonsPrets(page);
  await commencer(page);
  await expect(orchestre).toHaveValue("funk");
  await expect(carte).toContainText("Record :");
  await orchestre.selectOption("Swing");
  await expect(carte).toContainText("Essai. 0 min 06. Record :");
});

test("les étoiles suivent la vitesse de l'orchestre", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true, reglages: { previews: false } });
  await page.getByRole("searchbox").fill("I Got Rhythm");
  const carte = page.locator(".vitrine");
  await expect(page.locator(".morceau.choisi .etoiles")).toHaveAttribute("aria-label", "Difficile");
  await page.getByLabel("Orchestre").selectOption("Soul");
  await expect(page.locator(".morceau.choisi .etoiles")).toHaveAttribute("aria-label", "Moyen");
  // Une valse n'a que son orchestre.
  await page.getByRole("searchbox").fill("valse");
  await expect(carte.locator(".mode.jouer")).toBeVisible();
  await expect(page.getByLabel("Orchestre")).toBeHidden();
});

test("on improvise et on imprime avec l'orchestre choisi", async ({ page }) => {
  await ouvrir(page, { reglages: { previews: false, bands: { essai: "bossa" } } });
  await page.getByRole("button", { name: "Imprimer la partition" }).click();
  await expect(page.locator(".feuille h2")).toHaveText("Morceau d'essai en bossa");
  await expect(page.locator(".feuille")).toContainText("noire = 144");
  await page.getByRole("button", { name: "Retour" }).click();
  await lancer(page, "improviser");
  await expect(page.locator(".titre-jeu h1")).toHaveText("Morceau d'essai en bossa");
  await quitter(page);
  await expect(page.locator(".accueil")).toBeVisible();
});
