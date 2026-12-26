/** La tournée : de ville en ville, les morceaux réussis, le rappel, la suite. Ses règles sont essayées dans src/core/tour.test.ts. */
import type { Page } from "@playwright/test";
import { STOPS } from "../../../src/core/tour";
import { bilan, expect, ouvrir, robot, test } from "../aides";

const TOUS = STOPS.flatMap(({ songs, encore }) => [...songs, encore]);

/** Ouvre la tournée, avec des morceaux déjà joués. */
async function tournee(page: Page, rangs: Record<string, number> = {}): Promise<void> {
  await page.addInitScript((r) => { if (!localStorage.getItem("saxhero.rangs")) localStorage.setItem("saxhero.rangs", r); }, JSON.stringify(rangs));
  await ouvrir(page, { identifiants: TOUS });
  await page.getByRole("button", { name: "La tournée" }).click();
  await expect(page.locator(".affiche")).toBeVisible();
}
const ville = (page: Page, nom: string) => page.getByRole("button", { name: new RegExp(`^${nom},`) });

test("au début, une seule ville est ouverte, et son rappel attend", async ({ page }) => {
  await tournee(page);
  await expect(page.getByRole("heading", { name: "La Nouvelle-Orléans" })).toBeVisible();
  await expect(page.locator(".etape.ouverte")).toHaveCount(1);
  await expect(page.locator(".etape.fermee")).toHaveCount(7);
  await page.locator(".numero.rappel .numero-tete").click();
  await expect(page.locator(".mode")).toHaveCount(0);
  // Une ville fermée se regarde, elle ne se joue pas, même avec Entrée.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".pied")).toHaveText("Gagne d'abord La Nouvelle-Orléans.");
  await page.keyboard.press("Enter");
  await expect(page.locator(".affiche")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".ecran.accueil")).toBeVisible();
});

test("trois morceaux réussis, un rappel, et la ville suivante s'ouvre", async ({ page }) => {
  await tournee(page, { saints: 2, aintshesweet: 4 });
  await expect(page.locator(".numero.choisi")).toContainText("carelesslove");
  await page.keyboard.press("Enter");
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  await robot(page);
  await bilan(page);
  await expect(page.locator(".gain")).toContainText("Le public en redemande !");
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Jouer le rappel" }).click();
  await expect(page.locator(".jeu.jouer h1")).toContainText("tigerrag");
  await robot(page);
  await bilan(page);
  await expect(page.locator(".gain")).toContainText("La Nouvelle-Orléans est à toi !");
  await page.getByRole("button", { name: "En route" }).click();
  await expect(page.getByRole("heading", { name: "Memphis" })).toBeVisible();
  await expect(ville(page, "La Nouvelle-Orléans")).toHaveClass(/gagnee/);
  await expect(page.locator(".etape.ouverte")).toHaveCount(1);
});

test("la tournée gagnée en entier s'ouvre toujours, et affiche complet", async ({ page }) => {
  await tournee(page, Object.fromEntries(TOUS.map((id) => [id, 3])));
  await expect(page.getByRole("heading", { name: "Paris" })).toBeVisible();
  await expect(page.locator(".bande")).toHaveText("Complet");
  await expect(page.locator(".etape.gagnee")).toHaveCount(8);
});
