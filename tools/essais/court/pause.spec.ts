import { bilan, expect, lancer, NOTES, ouvrir, phase, robot, temps, test } from "../aides";

test("Échap met en pause, tout se fige, et la reprise ne coûte aucune note", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page);
  await expect.poll(() => temps(page), { timeout: 15_000, intervals: [30] }).toBeGreaterThan(2.9);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Pause" })).toBeVisible();
  const fige = await temps(page);
  await page.waitForTimeout(700);
  expect(await temps(page)).toBe(fige);
  await page.locator(".etiquette").getByRole("button", { name: "Reprendre" }).click();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  expect(await temps(page)).toBeLessThan(fige);
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});

test("les doigts posés pendant le décompte de reprise comptent", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: true } });
  await lancer(page, "jouer");
  await robot(page);
  // Pause pendant le deuxième temps de la mesure 2 (un la) ; le si bémol vient ensuite.
  await expect.poll(() => temps(page), { timeout: 15_000, intervals: [20] }).toBeGreaterThan(2.1);
  await page.evaluate(() => window.arreterRobot());
  await page.keyboard.press("Escape");
  const prochaine = await page.evaluate(() => window.saxhero.run().next);
  await page.keyboard.press("Escape");
  await expect.poll(() => phase(page)).toBe("joue");
  // Le joueur prépare tout de suite le doigté de la prochaine note, et ne bouge plus.
  await page.evaluate(async (i) => {
    const doigtes = "/src/core/fingerings.ts";
    const { primaryFingering } = (await import(doigtes)) as typeof import("../../../src/core/fingerings");
    const { app, run } = window.saxhero;
    for (const k of primaryFingering(run().timeline.notes[i]!.midi))
      dispatchEvent(new KeyboardEvent("keydown", { code: app.settings.bindings[k][0]!, cancelable: true }));
  }, prochaine);
  const issue = (): Promise<string | undefined> => page.evaluate((i) => window.saxhero.run().results.get(i)?.outcome, prochaine);
  await expect.poll(issue, { timeout: 15_000 }).toBeTruthy();
  expect(await issue()).toBe("parfait");
});

test("recommencer depuis la pause repart du début ; quitter revient à l'accueil", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await expect.poll(() => temps(page), { timeout: 15_000 }).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Recommencer" }).click();
  expect(await temps(page)).toBeLessThan(0);
  expect(await page.evaluate(() => window.saxhero.run().noteCount)).toBe(NOTES);
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Quitter" }).click();
  await expect(page.locator(".accueil")).toBeVisible();
});
