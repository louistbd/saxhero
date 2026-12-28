/** « Imprimer la partition » : le morceau sur de vraies pages, pour le jouer sur son instrument. */
import type { Page } from "@playwright/test";
import type { SongSource } from "../../../src/core/notation";
import { SONGS } from "../../../src/songs";
import { expect, ouvrir, test } from "../aides";
import { fauxMicro } from "../musicien";

/** `print` ouvre la fenêtre du navigateur : on compte seulement les demandes. */
async function accueil(page: Page, instrument: "sax" | "trompette", vrai?: string): Promise<void> {
  await page.addInitScript(() => { window.print = () => { document.body.dataset["impressions"] = String(Number(document.body.dataset["impressions"] ?? 0) + 1); }; });
  await ouvrir(page, { vraisMorceaux: true, reglages: { instrument, trumpetWelcomed: true, previews: false, ...(vrai && { real: { [instrument]: { id: vrai, lag: 0.1, cents: 0 } } }) } });
  if (vrai) {
    await page.getByRole("button", { name: "Avec ton sax" }).click();
    await expect(page.locator(".vrai-instrument")).toBeVisible();
  }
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
/** Le vrai nombre de pages. Chromium est le seul à fabriquer un PDF ici. */
const pages = async (page: Page): Promise<number> => (await page.pdf({ preferCSSPageSize: true })).toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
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
  if (browserName === "chromium") expect(await pages(page), "tout tient sur une page").toBe(1);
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

/** Le morceau du joueur, une ligne après l'autre : la note la plus haute de ses quatre mesures, et la plus basse. Ce sont elles qui font la hauteur d'une ligne. */
const sien = (title: string, rangees: readonly (readonly [haut: string, bas: string])[]): SongSource => ({
  ...SONGS.find((s) => s.id === "georgia")!, id: "partition-swing-essai", title, credit: "Moi", swing: 0.5, fifths: 0, preview: { from: 1, to: 4 }, arrangement: "",
  sections: [{ name: "Thème", from: 1, to: rangees.length * 4 }], chords: Array(rangees.length * 4).fill("C").join(" | "),
  melody: rangees.map(([haut, bas]) => Array(4).fill(`${haut}:4 G4:4 ${bas}:4 G4:4`).join(" | ")).join(" | "),
});

for (const [nom, morceau] of [
  // Le jeu y comptait une page, et le navigateur deux : la dernière était vide.
  ["une page remplie au millimètre", sien("Tout en bas, tout en haut", [["E5", "Bb3"], ["C5", "G4"], ["B5", "Bb3"], ["G5", "Bb3"], ["D6", "G4"], ["G5", "C4"]])],
  // Pour tenir sur une page, elle se resserre ; le titre n'a plus assez de place, et passe sur deux lignes.
  ["un titre coupé en deux quand la page se resserre", sien("Petit matin sur la Loire, encore", [["D6", "Bb3"], ["C5", "C4"], ["D6", "E4"], ["G5", "E4"], ["D6", "C4"], ["F6", "C4"]])],
] as const) test(`${nom} : tout tient sur la page`, async ({ page, browserName }) => {
  await page.addInitScript((partitions) => localStorage.setItem("saxhero.partitions", partitions), JSON.stringify([morceau]));
  await ouvrir(page, { vraisMorceaux: true });
  await page.getByRole("button", { name: /^À moi/ }).click();
  await page.getByRole("button", { name: "Imprimer la partition" }).click();
  await expect(page.locator(".feuille h2")).toHaveText(morceau.title);
  expect((await lignes(page)).map((l) => l.encre)).toEqual(Array(6).fill(true));
  if (browserName === "chromium") expect(await pages(page)).toBe(1);
});

test("avec son vrai ténor, la feuille est celle du ténor", async ({ page }) => {
  await fauxMicro(page);
  await accueil(page, "sax", "tenor");
  await expect(page.locator(".feuille")).toContainText("Saxophone ténor");
  await expect(page).toHaveTitle("Georgia on My Mind, Saxophone ténor");
  expect((await lignes(page)).every((l) => l.encre)).toBe(true);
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
