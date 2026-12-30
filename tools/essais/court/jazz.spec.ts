/** Le bouton « Jazz » de l'accueil : ne montrer que ces morceaux. */
import type { Page } from "@playwright/test";
import { MORCEAU, expect, ouvrir, test } from "../aides";

/** Quatre morceaux d'essai, dont deux de jazz, une bossa, et un seul que Parker a joué. */
const QUATRE = [undefined, "jazz", undefined, "jazz"].map((genre, i) => ({ ...MORCEAU, id: `essai${i + 1}`, title: `Morceau ${i + 1}`, genre, ...(i === 2 && { style: "bossa" }), ...(i === 3 && { playedBy: ["Charlie Parker"] }) }));

/** Un bouton de filtre. Son nombre est toujours là, mais il ne se voit que sur un grand écran. */
async function filtrer(page: Page, nom: string, nombre: number): Promise<void> {
  const bouton = page.getByRole("button", { name: new RegExp(`^${nom}`) });
  await expect(bouton).toHaveText(`${nom} (${nombre})`);
  await bouton.click();
}
const avecDuJazz = (page: Page): Promise<unknown> =>
  page.route(/\/src\/songs\/index\.ts/, (route) => route.fulfill({ contentType: "text/javascript", body: `export const SONGS = ${JSON.stringify(QUATRE)};` }));

test("« Jazz » ne montre que le jazz, au clic comme aux flèches", async ({ page }) => {
  await avecDuJazz(page);
  await ouvrir(page, { vraisMorceaux: true });
  const visibles = page.locator(".morceau:visible .morceau-tete b");
  const choisi = page.locator(".morceau.choisi .morceau-tete b");
  await expect(visibles).toHaveCount(4);
  await expect(choisi).toHaveText("Morceau 1");

  // Le morceau choisi n'est pas du jazz : on passe au premier qui en est.
  await filtrer(page, "Jazz", 2);
  await expect(visibles).toHaveText(["Morceau 2", "Morceau 4"]);
  await expect(choisi).toHaveText("Morceau 2");
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 4");
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 2");
  await page.keyboard.press("ArrowUp");
  await expect(choisi).toHaveText("Morceau 4");

  // Seul le quatrième est de Parker ; personne n'est de Coltrane, donc pas de bouton.
  await filtrer(page, "Parker", 1);
  await expect(visibles).toHaveText(["Morceau 4"]);
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 4");
  await expect(page.getByRole("button", { name: /Coltrane/ })).toHaveCount(0);

  await filtrer(page, "Tous", 4);
  await expect(visibles).toHaveCount(4);
  await expect(choisi).toHaveText("Morceau 4");
});

test("« Chercher » trouve un titre, un musicien, un style, et se vide avec Échap", async ({ page }) => {
  await avecDuJazz(page);
  await ouvrir(page, { vraisMorceaux: true });
  const visibles = page.locator(".morceau:visible .morceau-tete b");
  const choisi = page.locator(".morceau.choisi .morceau-tete b");
  const chercher = page.getByRole("searchbox");
  // Les lettres du sax et l'espace servent à écrire.
  await chercher.pressSequentially("MORCÉAU 3");
  await expect(visibles).toHaveText(["Morceau 3"]);
  await expect(choisi).toHaveText("Morceau 3");
  await chercher.fill("parker");
  await expect(choisi).toHaveText("Morceau 4");
  await chercher.fill("Bossa");
  await expect(visibles).toHaveText(["Morceau 3"]);
  // Un filtre choisi avant ne cache pas la réponse.
  await chercher.fill("");
  await filtrer(page, "Parker", 1);
  await expect(page.locator(".rien")).toContainText("encore protégés");
  await chercher.fill("Morceau 1");
  await expect(visibles).toHaveText(["Morceau 1"]);
  await expect(page.locator(".rien")).toBeHidden();
  await chercher.fill("rien de tel");
  await expect(visibles).toHaveCount(0);
  await expect(page.locator(".rien")).toContainText("Aucun morceau ne correspond.");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator(".accueil")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(visibles).toHaveCount(4);

  // Les flèches passent d'un résultat à l'autre, Entrée joue.
  await chercher.fill("morceau");
  await expect(choisi).toHaveText("Morceau 1");
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("Morceau 2");
  await page.keyboard.press("Enter");
  await expect(page.locator(".jeu")).toBeVisible();
});

test("sans morceau de jazz, le bouton n'est pas là", async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator(".morceau")).toHaveCount(1);
  await expect(page.locator(".filtres")).toHaveCount(0);
});

test("l'accueil s'ouvre sur les grands classiques, du plus connu au moins connu", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true });
  const visibles = page.locator(".morceau:visible .morceau-tete b");
  const choisi = page.locator(".morceau.choisi .morceau-tete b");
  await expect(page.getByRole("button", { name: /^Grands classiques/ })).toHaveAttribute("aria-current", "true");
  await expect(choisi).toHaveText("Georgia on My Mind");
  expect((await visibles.allInnerTexts()).slice(0, 3)).toEqual(["Georgia on My Mind", "When the Saints Go Marching In", "Dream a Little Dream of Me"]);
  await page.keyboard.press("ArrowDown");
  await expect(choisi).toHaveText("When the Saints Go Marching In");
  // « Tous » retrouve l'ordre du plus facile au plus difficile, et garde le morceau choisi.
  await page.getByRole("button", { name: /^Tous/ }).click();
  await expect(visibles.first()).toHaveText("Lumière basse");
  await expect(choisi).toHaveText("When the Saints Go Marching In");
});
