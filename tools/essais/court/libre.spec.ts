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

test("en jeu libre, le riff qu'on vient de jouer tourne avec l'orchestre, puis s'enlève", async ({ page }) => {
  await ouvrir(page);
  await sonsPrets(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await page.evaluate(() => {
    const { audio } = window.saxhero.app;
    const vrai = audio.startTake.bind(audio);
    const suivi = window as unknown as { riffs: { voix: string | undefined; notes: number[]; arrete: boolean }[] };
    suivi.riffs = [];
    audio.startTake = (prise) => {
      const ici = { voix: prise.voice, notes: prise.sounds.filter((s) => s.breath).map((s) => s.pitch), arrete: false };
      suivi.riffs.push(ici);
      const main = vrai(prise);
      return { stop: () => { ici.arrete = true; main.stop(); } };
    };
  });
  const riffs = (): Promise<{ voix: string | undefined; notes: number[]; arrete: boolean }[]> => page.evaluate(() => (window as unknown as { riffs: { voix: string | undefined; notes: number[]; arrete: boolean }[] }).riffs);
  const phrase = page.locator(".grille > p");
  const carte = page.getByRole("button", { name: /^Le riff/ });

  // Sans orchestre, la carte en fait venir un.
  await carte.click();
  await expect(page.getByRole("button", { name: "Blues mineur" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Funk", exact: true }).click();
  await expect(page.locator(".accords .ici")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(phrase).toHaveText("Joue d'abord une phrase, puis Entrée : l'orchestre la répétera.");
  expect(await riffs()).toEqual([]);

  const jouer = async (...codes: string[]): Promise<void> => {
    for (const code of codes) {
      await page.keyboard.down(code);
      await page.waitForTimeout(240);
      await page.keyboard.up(code);
      await page.waitForTimeout(120);
    }
  };
  // Si, do, si : trois notes, une mesure.
  await jouer("KeyS", "KeyD", "KeyS");
  await page.keyboard.press("Enter");
  await expect(phrase).toHaveText("Ton riff revient à chaque mesure. Joue par-dessus !");
  await expect(carte).toContainText("1 sur 4");
  const [premier] = await riffs();
  expect([premier!.voix, premier!.arrete]).toEqual(["alto", false]);
  expect(new Set(premier!.notes)).toEqual(new Set([71, 72]));
  expect(premier!.notes.length).toBeGreaterThan(20);
  // Rien de neuf à reprendre.
  await page.keyboard.press("Enter");
  await expect(phrase).toHaveText("Joue une autre phrase, puis Entrée : l'orchestre la répétera.");

  // Un deuxième, avec un autre son ; puis on l'enlève.
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".choix-sax")).not.toContainText("Alto chantant");
  await jouer("KeyD", "KeyS", "KeyD", "KeyS");
  await page.keyboard.press("Enter");
  await expect(carte).toContainText("2 sur 4");
  // Le temps de l'entendre revenir : une mesure dure 2,4 secondes.
  await page.waitForTimeout(2600);
  await page.keyboard.press("Backspace");
  await expect(carte).toContainText("1 sur 4");
  expect((await riffs()).map((r) => [r.voix === "alto", r.arrete])).toEqual([[true, false], [false, true]]);

  // La réécoute les fait entendre aussi, puis l'orchestre et le riff qui reste repartent ensemble.
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect.poll(async () => (await riffs()).length).toBe(5);
  await page.getByRole("button", { name: "Arrêter" }).click();
  await expect.poll(async () => (await riffs()).filter((r) => !r.arrete).map((r) => r.voix), { timeout: 15_000 }).toEqual(["alto"]);
  await expect(carte).toContainText("1 sur 4");

  // Un autre orchestre part sans eux.
  await page.getByRole("button", { name: "House", exact: true }).click();
  await expect(page.getByRole("button", { name: "Enlever" })).toBeHidden();
  expect((await riffs()).every((r) => r.arrete)).toBe(true);
});
