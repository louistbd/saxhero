/** Jeu libre : le sax seul, puis avec l'orchestre qui tourne. */
import { expect, ouvrir, sonsPrets, test } from "../aides";

test("en jeu libre, l'orchestre tourne, la grille avance et les bonnes notes s'allument", async ({ page }) => {
  await ouvrir(page);
  await sonsPrets(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  const grille = page.locator(".grille");
  await expect(grille).toBeHidden();
  await page.evaluate(() => {
    const { audio } = window.saxhero.app;
    const vrai = audio.startBand.bind(audio);
    const suivi = window as unknown as { orchestres: { melody: boolean; arrete: boolean }[] };
    suivi.orchestres = [];
    audio.startBand = (demande) => {
      const ici = { melody: demande.melody, arrete: false };
      suivi.orchestres.push(ici);
      const main = vrai(demande);
      return { stop: () => { ici.arrete = true; main.stop(); } };
    };
  });
  const orchestres = (): Promise<{ melody: boolean; arrete: boolean }[]> => page.evaluate(() => (window as unknown as { orchestres: { melody: boolean; arrete: boolean }[] }).orchestres);

  await page.getByRole("button", { name: "Manouche", exact: true }).click();
  await expect(grille.locator(".accords li")).toHaveCount(16);
  await expect(grille.locator(".accords li").first()).toHaveText(/^la\sm6$/);
  // La grille suit ce qu'on entend, une mesure à la fois.
  await expect(grille.locator(".accords .ici")).toHaveCount(1);
  await expect(grille.locator(".accords li").nth(2)).toHaveClass("ici");
  await expect(grille.locator(".accords .ici")).toHaveCount(1);

  // Une des cinq notes s'allume, à l'octave aussi. Une autre note ne reproche rien.
  const la = grille.locator(".bonnes-notes li", { hasText: "la" });
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyD");
  await expect(la).toHaveClass("jouee");
  await page.keyboard.down("Space");
  await expect(page.locator(".note-jouee")).toContainText("médium");
  await expect(la).toHaveClass("jouee");
  await page.keyboard.up("Space");
  await page.keyboard.down("KeyF");
  await expect(page.locator(".note-jouee strong")).toHaveText("sol");
  await expect(grille.locator(".jouee")).toHaveCount(0);
  for (const code of ["KeyS", "KeyD", "KeyF"]) await page.keyboard.up(code);

  // Les flèches changent d'orchestre : l'ancien s'arrête, le nouveau part.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: "Funk", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(orchestres).toEqual([{ melody: false, arrete: true }, { melody: false, arrete: false }]);
  await page.getByRole("button", { name: "Seul", exact: true }).click();
  await expect(grille).toBeHidden();
  await expect.poll(orchestres).toEqual([{ melody: false, arrete: true }, { melody: false, arrete: true }]);

  // En quittant l'écran, la musique s'arrête.
  await page.getByRole("button", { name: "Bossa", exact: true }).click();
  await expect.poll(async () => (await orchestres()).length).toBe(3);
  await page.getByRole("button", { name: "Retour" }).click();
  await expect.poll(async () => (await orchestres()).every((o) => o.arrete)).toBe(true);
});

test("en jeu libre, on réécoute ce qu'on vient d'improviser, puis l'orchestre revient", async ({ page }) => {
  await ouvrir(page);
  await sonsPrets(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  const reecouter = page.getByRole("button", { name: "Réécouter" });
  await expect(reecouter).toBeHidden();
  await page.getByRole("button", { name: "Funk", exact: true }).click();
  await expect(page.locator(".accords .ici")).toHaveCount(1);
  for (const code of ["KeyS", "KeyD", "KeyS", "KeyD", "KeyS"]) {
    await page.keyboard.down(code);
    await page.waitForTimeout(220);
    await page.keyboard.up(code);
    await page.waitForTimeout(120);
  }
  await reecouter.click();
  await expect(reecouter).toBeHidden();
  // Les touches s'enfoncent et le canard joue, sans que personne ne touche au clavier.
  await expect(page.locator(".ecran.libre.souffle")).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(".note-jouee strong")).toHaveText(/^(si|do)$/);
  await expect(page.locator(".accords .ici")).toHaveCount(1);
  await page.getByRole("button", { name: "Arrêter" }).click();
  // L'orchestre compte une mesure et repart ; la prise reste là.
  await expect(page.locator(".accords .ici")).toHaveCount(0);
  await expect(page.locator(".accords li").first()).toHaveClass("ici", { timeout: 15_000 });
  await expect(reecouter).toBeVisible();
  const fichier = page.waitForEvent("download", { timeout: 60_000 });
  await page.getByRole("button", { name: "Garder le son" }).click();
  expect((await fichier).suggestedFilename()).toBe("mon-improvisation.wav");
});
