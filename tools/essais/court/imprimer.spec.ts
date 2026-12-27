/** « Imprimer la partition » : le morceau sur de vraies pages, pour le jouer sur son instrument. */
import type { Page } from "@playwright/test";
import { expect, ouvrir, test } from "../aides";

/** `print` ouvre la fenêtre du navigateur : on compte seulement les demandes. */
async function accueil(page: Page, instrument: "sax" | "trompette"): Promise<void> {
  await page.addInitScript(() => { window.print = () => { document.body.dataset["impressions"] = String(Number(document.body.dataset["impressions"] ?? 0) + 1); }; });
  await ouvrir(page, { vraisMorceaux: true, reglages: { instrument, trumpetWelcomed: true, previews: false } });
  await page.locator(".morceau-tete").filter({ has: page.getByText("Georgia on My Mind", { exact: true }) }).click();
  await page.getByRole("button", { name: "Imprimer la partition" }).click();
  await expect(page.getByRole("heading", { name: "La partition", level: 1 })).toBeVisible();
}
/** La hauteur de chaque ligne, et la part de noir : une ligne vide n'en a pas. */
const lignes = (page: Page): Promise<{ hauteur: number; encre: boolean }[]> => page.locator(".feuille canvas").evaluateAll((toutes) => (toutes as HTMLCanvasElement[]).map((c) => {
  const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
  let points = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 200) points++;
  return { hauteur: c.height, encre: points > c.width * 4 };
}));
const total = async (page: Page): Promise<number> => (await lignes(page)).reduce((h, l) => h + l.hauteur, 0);

test("la partition du sax s'imprime : le morceau, ses accords et ses doigtés, et rien d'autre", async ({ page, browserName }) => {
  await accueil(page, "sax");
  const feuille = page.locator(".feuille");
  await expect(feuille).toContainText("Georgia on My Mind");
  await expect(feuille).toContainText("Hoagy Carmichael, 1930");
  await expect(feuille).toContainText("Saxophone alto");
  await expect(feuille).toContainText("noire = 76, croches swing");
  // Le nom d'un PDF.
  await expect(page).toHaveTitle("Georgia on My Mind, Saxophone alto");

  // 2 mesures à compter, puis 24 mesures par quatre.
  const pleines = await lignes(page);
  expect(pleines).toHaveLength(7);
  expect(pleines.every((l) => l.encre)).toBe(true);

  await page.getByRole("button", { name: "Imprimer", exact: true }).click();
  await expect(page.locator("body")).toHaveAttribute("data-impressions", "1");
  if (browserName === "chromium") {
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g), "tout tient sur une page").toHaveLength(1);
  }
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Imprimer", exact: true })).toBeHidden();
  await expect(feuille.locator("canvas").last()).toBeVisible();
  await page.emulateMedia({ media: null });

  // Sans les doigtés, puis sans les noms, puis sans les accords : chaque ligne perd sa place.
  let avant = await total(page);
  for (const option of ["Doigtés", "Noms des notes", "Accords"]) {
    await page.locator(".bascule", { hasText: option }).click();
    await expect.poll(() => total(page), option).toBeLessThan(avant);
    avant = await total(page);
  }
  await expect(feuille.getByText("clé d'octave")).toBeHidden();

  await page.keyboard.press("Escape");
  await expect(page.locator(".morceaux")).toBeVisible();
  await expect(page).toHaveTitle("Sax Hero");
});

test("la partition de la trompette montre ses pistons", async ({ page }) => {
  await accueil(page, "trompette");
  const feuille = page.locator(".feuille");
  await expect(feuille).toContainText("Trompette en si♭");
  await expect(feuille.getByText("pistons 1, 2 et 3")).toBeVisible();
  expect((await lignes(page)).every((l) => l.encre)).toBe(true);
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".morceaux")).toBeVisible();
});
