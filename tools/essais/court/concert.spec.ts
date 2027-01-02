/** Le concert : trois morceaux d'affilée, le rappel, le chapeau. Ses règles sont essayées dans src/core/concert.test.ts. */
import type { Page } from "@playwright/test";
import { bilan, expect, menu, ouvrir, quitter, robot, test } from "../aides";

const MORCEAUX = Array.from({ length: 9 }, (_, i) => `morceau${i + 1}`);
const titres = (page: Page): Promise<string[]> => page.locator(".programme .numero-tete b").allInnerTexts();

async function concert(page: Page): Promise<void> {
  await ouvrir(page, { identifiants: MORCEAUX });
  await menu(page, "Le concert");
  await expect(page.locator(".affiche")).toBeVisible();
}

test("trois morceaux d'affilée, un rappel surprise, et le gramophone", async ({ page }) => {
  await concert(page);
  const programme = await titres(page);
  expect(programme).toHaveLength(4);
  expect(programme[3]).toBe("Surprise");
  await page.keyboard.press("Enter");
  for (const [i, titre] of programme.slice(0, 3).entries()) {
    await expect(page.locator(".jeu.jouer h1")).toHaveText(titre);
    await robot(page);
    await bilan(page);
    await page.evaluate(() => window.arreterRobot());
    await expect(page.getByRole("button", { name: "Rejouer" })).toHaveCount(0);
    if (i < 2) {
      await expect(page.locator(".gain.a-venir")).toHaveText(`Et maintenant : ${programme[i + 1]}.`);
      await page.getByRole("button", { name: "Suivant" }).click();
    }
  }
  await expect(page.locator(".gain")).toContainText("Le public en redemande !");
  // On peut repasser par l'affiche : le concert attend.
  await page.getByRole("button", { name: "Le concert" }).click();
  await expect(page.locator(".programme .medaille:not(.vide)")).toHaveCount(3);
  const rappel = (await titres(page))[3]!;
  expect(MORCEAUX.filter((m) => !programme.includes(m))).toContain(rappel);
  await page.getByRole("button", { name: "Jouer le rappel" }).click();
  await expect(page.locator(".jeu.jouer h1")).toHaveText(rappel);
  await robot(page);
  await bilan(page);
  await expect(page.locator(".gain").first()).toContainText("le gramophone");
  await expect(page.locator(".gain").last()).toContainText("Quel concert !");
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Saluer" }).click();
  await expect(page.locator(".pied")).toContainText("Quel concert !");
  await expect(page.locator(".bande")).toHaveText("Complet");
  await page.getByRole("button", { name: "Un autre concert" }).click();
  await expect(page.locator(".programme .medaille:not(.vide)")).toHaveCount(0);
});

test("trois morceaux ratés : pas de rappel, et rien n'est perdu", async ({ page }) => {
  await concert(page);
  await page.keyboard.press("Enter");
  for (const suite of ["Suivant", "Suivant", "Saluer"]) {
    await expect(page.locator(".jeu.jouer")).toBeVisible();
    await bilan(page);
    await page.getByRole("button", { name: suite }).click();
  }
  await expect(page.locator(".pied")).toContainText("Rang C de moyenne pour un rappel, la prochaine fois.");
  await expect(page.locator(".numero.rappel")).toContainText("Surprise");
  await expect(page.getByRole("button", { name: "Un autre concert" })).toBeVisible();
});

test("le programme change au clavier, et un morceau quitté se reprend", async ({ page }) => {
  await concert(page);
  const avant = await titres(page);
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => titres(page)).not.toEqual(avant);
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Moyen" })).toHaveAttribute("aria-pressed", "true");
  const [premier] = await titres(page);
  await page.getByRole("button", { name: "Commencer" }).click();
  await expect(page.locator(".jeu.jouer h1")).toHaveText(premier!);
  await quitter(page);
  await expect(page.locator(".numero.choisi")).toContainText(premier!);
  await page.keyboard.press("Escape");
  await expect(page.locator(".ecran.titre")).toBeVisible();
});
