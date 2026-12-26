/** Jouer de son vrai instrument, au micro. Un faux musicien souffle dans un faux micro ; tout le reste est vrai. */
import type { Page } from "@playwright/test";
import { bilan, expect, lancer, mains, NOTES, ouvrir, phase, RECORDS, REGLAGES, test } from "../aides";
import { fauxMicro, jouerLeMorceau, jouerUnSol, REPONSE, repondreAuxClics } from "../musicien";

const ALTO = -9;
/** Un instrument déjà réglé : le micro s'ouvre au premier clic. Le trajet du son compte la réponse du musicien, et un peu de navigateur. */
const regle = (id: string) => ({ id, lag: REPONSE + 0.02, cents: 0 });
const lire = <T>(page: Page, cle: string): Promise<T> => page.evaluate((c) => JSON.parse(localStorage.getItem(c) ?? "{}"), cle);
async function prendre(page: Page, nom = "Avec ton sax"): Promise<void> {
  await page.getByRole("button", { name: nom }).click();
  await expect(page.locator(".vrai-instrument")).toBeVisible();
}

test("un sol tenu et huit notes suffisent pour régler son alto ; le morceau se joue, et ses records sont à part", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page);
  await page.getByRole("button", { name: "Avec ton sax" }).click();
  // Le navigateur ne demande rien avant que le joueur ne le décide.
  expect(await page.evaluate(() => window.musicien.demandes)).toBe(0);
  await page.getByRole("button", { name: "Ouvrir le micro" }).click();
  await expect(page.getByRole("heading", { name: "Joue un sol, et tiens-le." })).toBeVisible();
  await jouerUnSol(page, ALTO, 69);
  await expect(page.locator(".aide-pas")).toContainText("ce n'est pas un sol");
  await page.waitForTimeout(900);
  await jouerUnSol(page, ALTO);
  await expect(page.getByRole("heading", { name: "Saxophone alto, c'est noté !" })).toBeVisible();
  await repondreAuxClics(page, ALTO);
  await expect(page.getByRole("heading", { name: "Tout est prêt." })).toBeVisible({ timeout: 15_000 });
  const { real } = await lire<{ real: { sax: { id: string; lag: number; cents: number } } }>(page, REGLAGES);
  expect(real.sax.id).toBe("alto");
  expect(Math.abs(real.sax.cents)).toBeLessThan(4);
  expect(real.sax.lag).toBeGreaterThan(REPONSE - 0.02);
  expect(real.sax.lag).toBeLessThan(REPONSE + 0.12);

  await page.getByRole("button", { name: "Choisir un morceau" }).click();
  await lancer(page, "jouer");
  await jouerLeMorceau(page, { fausses: [3] });
  const { justesse, ratees, parfaites } = await bilan(page);
  expect([justesse, ratees]).toEqual([90, 1]);
  expect(parfaites).toBeGreaterThanOrEqual(NOTES - 3);
  await expect(page.locator(".comptes")).not.toContainText("Couacs");
  expect(Object.keys(await lire(page, RECORDS))).toEqual(["essai/micro"]);
});

for (const [instrument, id, bouton, transposition] of [["sax", "tenor", "Avec ton sax", -14], ["trompette", "trompette", "Avec ta trompette", -2]] as const) {
  test(`${id} : les mêmes notes à lire, et l'orchestre dans son ton`, async ({ page }) => {
    await fauxMicro(page);
    await ouvrir(page, { reglages: { instrument, trumpetWelcomed: true, real: { [instrument]: regle(id) } } });
    await prendre(page, bouton);
    await lancer(page, "jouer");
    await jouerLeMorceau(page);
    const joue = await page.evaluate(() => ({ ton: window.saxhero.app.player.transposition, accords: window.saxhero.run().timeline.score.song.chords }));
    // Le morceau commence par un fa écrit : un la♭ à l'alto, un mi♭ au ténor comme à la trompette.
    expect(joue).toEqual({ ton: transposition, accords: "Eb | Eb | F7 | Eb" });
    const { justesse, ratees } = await bilan(page);
    expect([justesse, ratees]).toEqual([100, 0]);
  });
}

test("un micro refusé le dit, et se rouvre ; débranché en pleine partie aussi", async ({ page }) => {
  await fauxMicro(page, { refus: "NotAllowedError" });
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await page.getByRole("button", { name: "Avec ton sax" }).click();
  await expect(page.getByRole("heading", { name: "Le micro est bloqué." })).toBeVisible();
  await page.evaluate(() => { window.musicien.refus = undefined; });
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByRole("heading", { name: "Joue un sol, et tiens-le." })).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  // Quitté avant la fin du réglage : le micro ne reste pas ouvert.
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(0);

  await prendre(page);
  await lancer(page, "jouer");
  await expect.poll(() => phase(page)).toBe("joue");
  await page.evaluate(() => window.musicien.debrancher());
  await expect(page.getByRole("heading", { name: "Le micro s'est coupé." })).toBeVisible();
});

test("de retour au clavier, le micro se ferme et les touches jouent", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(1);
  // Au micro, le clavier ne joue pas.
  await page.keyboard.down("KeyS");
  expect((await mains(page)).cles).toEqual([]);
  await page.keyboard.up("KeyS");
  await page.getByRole("button", { name: "Au clavier" }).click();
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(0);
  await page.keyboard.down("KeyS");
  expect((await mains(page)).cles).toEqual(["g1"]);
  await page.keyboard.up("KeyS");
});

test("toujours en retard ? Un clic sur le bilan corrige le décalage", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  await lancer(page, "jouer");
  await jouerLeMorceau(page, { retard: 70 });
  expect((await bilan(page)).ecart).toBeGreaterThan(40);
  await page.getByRole("button", { name: "Corriger ce décalage" }).click();
  await expect(page.locator(".conseil")).toContainText("Décalage corrigé");
  await page.getByRole("button", { name: "Rejouer" }).click();
  await jouerLeMorceau(page, { retard: 70 });
  const { ecart, parfaites } = await bilan(page);
  expect(Math.abs(ecart)).toBeLessThan(30);
  expect(parfaites).toBeGreaterThanOrEqual(NOTES - 3);
});

test("la tablature et le jeu libre écoutent : la note, et si elle est juste", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  await page.getByRole("button", { name: "Tablature" }).click();
  await expect(page.locator(".cadran")).toBeVisible();
  await expect(page.locator(".clavier")).toHaveCount(0);
  await jouerUnSol(page, ALTO);
  await expect(page.locator(".poste .note-jouee")).toHaveText("sol : c'est la bonne note.");
  await page.waitForTimeout(1200);
  await jouerUnSol(page, ALTO, 69);
  await expect(page.locator(".poste .note-jouee")).toHaveText("Tu joues la grave.");
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await expect(page.locator(".cadran")).toBeVisible();
  await page.evaluate((transposition) => {
    const de = window.saxhero.app.audio.clock() + 0.1;
    window.musicien.jouer([67, 69, 71, 72, 74].map((midi, i) => ({ midi: midi + transposition, de: de + i * 0.35, a: de + i * 0.35 + 0.3 })));
  }, ALTO);
  // Cinq notes : de quoi se réécouter.
  await expect(page.getByRole("button", { name: "Réécouter" })).toBeVisible();
});
