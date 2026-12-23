import { expect, lancer, mains, ouvrir, phase, robot, temps, test, tours } from "../aides";

test("Apprendre n'avance pas sur une mauvaise note, et le vrai clavier fait avancer", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "apprendre");
  const suivante = (): Promise<number> => page.evaluate(() => window.saxhero.run().next);
  // Un sol au lieu d'un fa.
  for (const c of ["KeyS", "KeyD", "KeyF", "KeyN"]) await page.keyboard.down(c);
  await page.waitForTimeout(300);
  expect((await mains(page)).note).toBe(67);
  expect(await suivante()).toBe(0);
  await page.keyboard.down("KeyJ");
  await expect.poll(suivante).toBe(1);
});

test("S'entraîner tourne en boucle, et le robot joue juste à chaque tour", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  // L'introduction sans notes n'est pas proposée ; on ne garde qu'une mesure.
  const [de, a] = [page.locator("select").nth(0), page.locator("select").nth(1)];
  await expect(de).toHaveValue("2");
  await a.selectOption("2");
  // Chaque tour efface les résultats du précédent : on les relève à chaque image.
  await page.evaluate(() => {
    const parTour: string[][] = [];
    Object.assign(window, { parTour });
    requestAnimationFrame(function relever() {
      const r = window.saxhero.run();
      parTour[r.laps] = [...r.results.values()].map((x) => x.outcome);
      requestAnimationFrame(relever);
    });
  });
  await robot(page);
  await expect.poll(() => tours(page), { timeout: 25_000 }).toBeGreaterThanOrEqual(2);
  const [premier, second] = await page.evaluate(() => (window as unknown as { parTour: string[][] }).parTour);
  for (const tour of [premier, second]) {
    expect(tour).toHaveLength(4);
    expect(tour).not.toContain("raté");
  }
  expect(await phase(page)).toBe("joue");
});

test("S'entraîner : la vitesse choisie change vraiment le tempo", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "entrainer");
  const duree = (): Promise<number> => page.evaluate(() => window.saxhero.run().timeline.duration);
  const avant = await duree();
  await page.locator(".atelier input[type=range]").fill("100");
  await expect.poll(duree).toBeCloseTo(avant * 0.7, 2);
});

test("Écouter joue tout seul, puis rend la main", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  const ecoute = (): Promise<boolean> => page.evaluate(() => window.saxhero.run().options.demo);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Écouter" }).click();
  expect(await ecoute()).toBe(true);
  await expect.poll(() => temps(page), { timeout: 15_000 }).toBeGreaterThan(2);
  const montre = await page.evaluate(() => {
    const r = window.saxhero.run();
    return { note: r.hands.state.pitch, voulue: r.timeline.notes.find((n) => r.time < n.end)!.midi };
  });
  expect(montre.note).toBe(montre.voulue);
  // À la fin de l'écoute, la partie commence pour de bon.
  await expect.poll(ecoute, { timeout: 15_000 }).toBe(false);
  expect(await temps(page)).toBeLessThan(0);
});
