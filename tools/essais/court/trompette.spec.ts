/** La trompette : choisir l'instrument, le souffle, les lèvres, et tous les écrans à son nom. */
import type { Page } from "@playwright/test";
import { bilan, commencer, expect, lancer, mains, ouvrir, preparer, robot, test } from "../aides";

const TROMPETTE = { instrument: "trompette", trumpetWelcomed: true };
const tenir = async (page: Page, ...codes: string[]): Promise<void> => { for (const c of codes) await page.keyboard.down(c); };
const lever = async (page: Page, ...codes: string[]): Promise<void> => { for (const c of codes) await page.keyboard.up(c); };

for (const autoLips of [true, false])
  test(`jouée juste à la trompette, ${autoLips ? "lèvres automatiques" : "avec les vraies lèvres"} : tout est bon`, async ({ page }) => {
    await ouvrir(page, { reglages: { ...TROMPETTE, autoLips } });
    await lancer(page, "jouer");
    await robot(page);
    expect(await bilan(page)).toMatchObject({ titre: "Magnifique !", justesse: 100, ratees: 0, couacs: 0 });
    // Chaque façon de jouer a son record.
    await page.getByRole("button", { name: "Autre morceau" }).click();
    const record = page.locator(".morceau.choisi .record");
    await expect(record).toContainText("Record :");
    await page.getByRole("button", { name: "Saxophone" }).click();
    await expect(record).toContainText("Pas encore de record");
  });

test("un mauvais piston coûte une seule note", async ({ page }) => {
  await ouvrir(page, { reglages: TROMPETTE });
  await lancer(page, "jouer");
  await robot(page, { fausses: [3] });
  expect(await bilan(page)).toMatchObject({ ratees: 1, couacs: 0 });
});

test("sans souffler, les pistons ne sonnent pas", async ({ page }) => {
  await ouvrir(page, { reglages: TROMPETTE });
  await lancer(page, "apprendre");
  await expect(page.locator(".lecon")).toContainText("Espace");
  await tenir(page, "KeyJ");
  expect(await mains(page)).toMatchObject({ cles: ["p1"], souffle: 0 });
  await expect(page.locator(".conseil")).toContainText("Souffle avec Espace");
  await tenir(page, "Space");
  await expect.poll(async () => (await mains(page)).souffle).toBeGreaterThan(0);
  // Fa se joue avec le premier piston : le jeu passe à la note suivante.
  await expect.poll(() => page.evaluate(() => window.saxhero.run().next)).toBe(1);
});

test("première visite à la trompette : quatre notes, puis le premier morceau", async ({ page }) => {
  await preparer(page, { reglages: { welcomed: false } });
  await page.goto("/");
  await commencer(page);
  await page.getByRole("button", { name: "Trompette" }).click();
  const consigne = page.locator(".pas h2");
  await expect(consigne).toContainText("Souffle avec Espace");
  await tenir(page, "Space");
  await expect(consigne).toContainText("ajoute J et K");
  await tenir(page, "KeyJ", "KeyK");
  await expect(consigne).toContainText("Lève J");
  await lever(page, "KeyJ");
  await expect(consigne).toContainText("Lève K");
  await lever(page, "KeyK", "Space");
  await tenir(page, "Space");
  await expect(consigne).toContainText("Quatre notes");
  await lever(page, "Space");
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu.jouer .piston")).toHaveCount(3, { timeout: 30_000 });
  await page.reload();
  await commencer(page);
  await expect(page.locator(".accueil")).toBeVisible();
  // Au sax, les premiers pas restent à voir.
  await page.getByRole("button", { name: "Saxophone" }).click();
  await expect(consigne).toContainText("Appuie sur S");
});

test("à l'accueil, V change d'instrument, et le choix est gardé", async ({ page }) => {
  await ouvrir(page, { reglages: { trumpetWelcomed: true }, vraisMorceaux: true });
  const son = page.getByRole("region", { name: "Son" });
  await expect(son).toContainText("Alto chantant");
  await page.keyboard.press("KeyV");
  await expect(page.getByRole("button", { name: "Trompette", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(son).toContainText("Trompette chantante");
  await page.keyboard.press("KeyC");
  await expect(son).toContainText("Trompette de velours");
  await page.reload();
  await commencer(page);
  await expect(son).toContainText("Trompette de velours");
  await page.keyboard.press("KeyV");
  await expect(son).toContainText("Alto chantant");
});

test("tablature de trompette : 31 notes, leurs pistons, et on les essaie", async ({ page }) => {
  await ouvrir(page, { reglages: TROMPETTE });
  await page.getByRole("button", { name: "Tablature" }).click();
  await expect(page.locator(".note")).toHaveCount(31);
  await page.getByRole("button", { name: "ré médium" }).click();
  await expect(page.locator(".doigte-choix").first().locator(".baisse")).toHaveText(["1"]);
  await expect(page.locator(".fiche-note")).toContainText("Son réel : do.");
  await tenir(page, "KeyJ", "KeyS");
  await expect(page.locator(".note-jouee")).toHaveText("Tu joues si♭ médium.");
  await lever(page, "KeyS");
  await tenir(page, "KeyD");
  await expect(page.locator(".note-jouee")).toHaveText("ré : c'est la bonne note.");
  await page.getByRole("button", { name: "Fiche à relire" }).click();
  await expect(page.locator(".relecture-note")).toHaveCount(31);
});

test("on crée un air à la trompette, et on le rejoue au saxophone", async ({ page }) => {
  await ouvrir(page, { reglages: { ...TROMPETTE, welcomed: true } });
  await page.getByRole("button", { name: "Créer" }).click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.locator(".creer .atelier p")).toHaveText(/Joue ton air/, { timeout: 30_000 });
  // Sol à vide, la avec 1 et 2, do à vide : la main gauche choisit la hauteur.
  for (const codes of [["KeyA"], ["KeyJ", "KeyK", "KeyS"], ["KeyS"]]) {
    await tenir(page, ...codes);
    await page.waitForTimeout(500);
    await lever(page, ...codes);
    await page.waitForTimeout(80);
  }
  await page.keyboard.press("Enter");
  const place = page.locator(".titre-jeu p");
  await expect(place).toHaveText(/note 1 sur 3/);
  await expect(page.locator(".note-choisie strong")).toHaveText("sol");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".note-choisie strong")).toHaveText("la");
  await page.getByRole("button", { name: "Garder" }).click();
  await expect(page.locator(".morceau.choisi")).toContainText("Mon morceau");
  await page.getByRole("button", { name: "Saxophone" }).click();
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  const notes = (): Promise<number[]> => page.evaluate(() => window.saxhero.run().timeline.notes.slice(0, 3).map((n) => n.midi));
  await expect.poll(notes).toEqual([67, 69, 72]);
  await expect(page.locator(".pupitre .piston")).toHaveCount(0);
});

test("en jeu libre, la main gauche choisit la hauteur et les bonnes notes sont celles de la trompette", async ({ page }) => {
  await ouvrir(page, { reglages: TROMPETTE });
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await expect(page.locator(".indice")).toContainText("Ta main gauche souffle");
  const note = page.locator(".note-jouee");
  await tenir(page, "KeyD");
  await expect(note).toContainText("mi");
  await tenir(page, "KeyJ", "KeyK");
  await expect(note).toContainText("do♯");
  await lever(page, "KeyD", "KeyJ", "KeyK");
  await page.getByRole("button", { name: "Manouche", exact: true }).click();
  // La mineur 6 à l'alto est ré mineur 6 à la trompette : c'est le même accord.
  await expect(page.locator(".accords li").first()).toHaveText(/^ré\sm6$/);
});

test("les touches de la trompette se changent sans toucher à celles du sax", async ({ page }) => {
  await ouvrir(page, { reglages: { ...TROMPETTE, welcomed: true } });
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.locator(".reglage-touche")).toHaveCount(9);
  await page.getByRole("button", { name: "premier piston J" }).click();
  await page.keyboard.press("KeyU");
  await expect(page.getByRole("button", { name: "premier piston U" })).toBeVisible();
  await page.getByRole("button", { name: "Saxophone" }).click();
  await expect(page.getByRole("button", { name: "clé 1 J" })).toBeVisible();
});
