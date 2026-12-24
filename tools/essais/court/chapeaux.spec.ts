/** Les chapeaux : gagnés en jouant bien, gardés, et portés au choix. */
import { NOTES, REGLAGES, commencer, expect, lancer, ouvrir, robot, test } from "../aides";

const chapeau = (page: import("@playwright/test").Page): Promise<string> =>
  page.evaluate((cle) => (JSON.parse(localStorage.getItem(cle) ?? "{}") as { hat?: string }).hat ?? "rose", REGLAGES);

test("une partie parfaite donne le chapeau, qui reste après un rechargement", async ({ page }) => {
  await ouvrir(page, { identifiant: "jingle" });
  await expect(page.locator(".morceau.choisi")).toContainText("Rang B pour gagner le bonnet de Noël");
  await lancer(page, "jouer");
  await robot(page);
  await expect(page.locator(".gain")).toContainText("Nouveau chapeau !", { timeout: 30_000 });
  expect(await chapeau(page)).toBe("jingle");

  await page.reload();
  await commencer(page);
  await page.getByRole("button", { name: "Vestiaire" }).click();
  await expect(page.getByRole("button", { name: "Bonnet de Noël, gagné" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".chapeau-case:not(.a-gagner)")).toHaveCount(2);
  // On peut revenir au premier, et celui qui n'est pas gagné ne se porte pas.
  await page.getByRole("button", { name: "Chapeau rose, gagné" }).click();
  expect(await chapeau(page)).toBe("rose");
  await page.getByRole("button", { name: "Haut-de-forme, à gagner" }).click();
  await expect(page.locator(".chapeau-texte")).toContainText("Haut-de-forme");
  expect(await chapeau(page)).toBe("rose");
  await page.keyboard.press("Escape");
  await expect(page.locator(".accueil")).toBeVisible();
});

test("une partie ratée ne donne rien, et dit ce qu'il faut réussir", async ({ page }) => {
  await ouvrir(page, { identifiant: "jingle" });
  await lancer(page, "jouer");
  await robot(page, { fausses: Array.from({ length: NOTES }, (_, i) => i) });
  await expect(page.locator(".gain")).toContainText("Rang B pour gagner le bonnet de Noël", { timeout: 30_000 });
  expect(await chapeau(page)).toBe("rose");
});
