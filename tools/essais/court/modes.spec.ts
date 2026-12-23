import { expect, lancer, mains, ouvrir, phase, robot, temps, test, tours } from "../aides";

test("Apprendre n'avance pas sur une mauvaise note, et le vrai clavier fait avancer", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "apprendre");
  const suivante = (): Promise<number> => page.evaluate(() => window.saxhero.run().next);
  // Un sol au lieu d'un fa.
  for (const c of ["KeyF", "KeyD", "KeyS", "Space"]) await page.keyboard.down(c);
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
  await robot(page);
  for (const tour of [0, 1]) {
    await expect.poll(() => page.evaluate(() => window.saxhero.run().results.size), { timeout: 15_000 }).toBe(4);
    const issues = await page.evaluate(() => [...window.saxhero.run().results.values()].map((r) => r.outcome));
    expect(issues).not.toContain("raté");
    await expect.poll(() => tours(page), { timeout: 15_000 }).toBe(tour + 1);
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
  await page.getByRole("button", { name: "Écouter" }).click();
  await expect(page.getByRole("button", { name: "Reprendre la main" })).toBeVisible();
  await expect.poll(() => temps(page), { timeout: 15_000 }).toBeGreaterThan(2);
  const montre = await page.evaluate(() => {
    const r = window.saxhero.run();
    return { note: r.hands.state.pitch, voulue: r.timeline.notes.find((n) => r.time < n.end)!.midi };
  });
  expect(montre.note).toBe(montre.voulue);
  // À la fin de l'écoute, la partie commence pour de bon.
  await expect(page.getByRole("button", { name: "Écouter" })).toBeVisible({ timeout: 15_000 });
  expect(await temps(page)).toBeLessThan(0);
});
