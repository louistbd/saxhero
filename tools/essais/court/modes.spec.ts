import type { Locator } from "@playwright/test";
import { eleve, expect, lancer, mains, ouvrir, phase, robot, temps, test, tours } from "../aides";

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
  // Sans quoi chaque tour réussi repartirait plus vite.
  await page.getByText("Accélère").click();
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

test("S'entraîner accélère après chaque tour sans faute, jusqu'à la vraie vitesse", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  await page.locator("select").nth(1).selectOption("2");
  const vitesse = page.locator(".atelier output").first();
  await expect(vitesse).toHaveText("70 %");
  await page.locator(".atelier input[type=range]").fill("85");
  await robot(page);
  await expect(page.locator(".tour")).toHaveText("Sans faute ! Vitesse : 95 %", { timeout: 15_000 });
  await expect(vitesse).toHaveText("95 %");
  await expect(vitesse).toHaveText("100 %", { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Passage réussi !" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Encore" }).click();
  await expect(page.locator(".etiquette")).toBeHidden();
  expect(await phase(page)).toBe("joue");
});

test("S'entraîner garde la vitesse tant qu'il reste une faute, et dit combien", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  await page.locator("select").nth(1).selectOption("2");
  await robot(page, { fausses: [1] });
  await expect(page.locator(".tour")).toHaveText("Une seule note ratée. On recommence !", { timeout: 15_000 });
  await expect(page.locator(".atelier output").first()).toHaveText("70 %");
  expect(await tours(page)).toBe(1);
});

test("S'entraîner : l'orchestre peut attendre, dit combien de fois il l'a fait, puis rend le tempo", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "entrainer");
  const reglage = (nom: string): Locator => page.getByText(nom, { exact: true });
  await expect(reglage("Vitesse")).toBeVisible();
  await reglage("L'orchestre t'attend").click();
  // Il prend l'allure du joueur : il n'y a plus de vitesse à régler.
  for (const nom of ["Vitesse", "Accélère", "Métronome"]) await expect(reglage(nom)).toBeHidden();
  await page.locator("select").nth(1).selectOption("2");
  await page.evaluate(() => { window.verdicts = []; });
  await eleve(page);
  const attendue = (): Promise<number> => page.evaluate(() => window.saxhero.run().next);
  // Deux notes, puis on cherche la troisième. Le jeu ne dit rien : elle n'est ni en retard, ni ratée.
  for (const note of [1, 2]) {
    await page.evaluate(() => window.eleve.poser(window.eleve.voulu()));
    await expect.poll(attendue).toBe(note);
  }
  await page.waitForTimeout(2000);
  expect(await attendue()).toBe(2);
  expect(await page.evaluate(() => window.verdicts)).toEqual([]);
  await page.evaluate(() => window.eleve.jouer(true));
  await expect(page.locator(".tour")).toHaveText(/^L'orchestre t'a attendu (une|\d+) fois\.$/, { timeout: 15_000 });
  // Au tour d'après, plus rien ne le fait attendre.
  await expect(page.getByRole("heading", { name: "Passage réussi !" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".etiquette p")).toHaveText(/^Mesure 2, d'une traite, à \d+ % de la vitesse\.$/);
  await page.getByRole("button", { name: "Sans m'attendre" }).click();
  await expect(reglage("Vitesse")).toBeVisible();
  expect(await page.evaluate(() => window.saxhero.run().options)).toMatchObject({ mode: "entrainer", loop: true, fromMeasure: 2, toMeasure: 2 });
});

test("S'entraîner retient que l'orchestre attend, mais pas quand il fait écouter, ni là où il joue seul", async ({ page }) => {
  await ouvrir(page, { reglages: { waits: true } });
  await lancer(page, "entrainer");
  const mode = (): Promise<string> => page.evaluate(() => window.saxhero.run().options.mode);
  expect(await mode()).toBe("apprendre");
  await page.getByRole("button", { name: "Écouter" }).click();
  expect(await mode()).toBe("entrainer");
  await page.getByRole("button", { name: "À moi de jouer" }).click();
  expect(await mode()).toBe("apprendre");
  // L'introduction : une mesure sans note.
  await page.locator("select").nth(0).selectOption("1");
  await page.locator("select").nth(1).selectOption("1");
  expect(await mode()).toBe("entrainer");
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

test("« Tous les tons » : chaque tour réussi monte le passage d'un demi-ton, jusqu'au douzième", async ({ page }) => {
  test.setTimeout(150_000);
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  await page.locator("select").nth(1).selectOption("2");
  await page.locator(".atelier input[type=range]").fill("100");
  await page.getByText("Tous les tons").click();
  await expect(page.getByText("Accélère")).toBeHidden();
  const ton = page.locator(".titre-jeu p");
  const notes = (): Promise<number[]> => page.evaluate(() => window.saxhero.run().timeline.score.notes.filter((n) => n.measure === 1).map((n) => n.midi));
  const debut = await notes();
  for (let n = 1; n <= 12; n++) {
    await expect(ton).toContainText(`ton ${n} sur 12`, { timeout: 20_000 });
    // Un demi-ton de plus à chaque fois, à l'octave près, et tout le passage ensemble.
    const ecarts = new Set((await notes()).map((m, i) => m - debut[i]!));
    expect([...ecarts].map((e) => (e + 12) % 12)).toEqual([n - 1]);
    if (n > 1) await page.evaluate(() => window.arreterRobot());
    await robot(page);
  }
  await expect(page.getByRole("heading", { name: "Les douze tons !" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".etiquette p")).toHaveText("Mesure 2, dans les douze tons, à 100 % de la vitesse.");
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Encore" }).click();
  await expect(ton).toContainText("ton 1 sur 12");
  expect(await notes()).toEqual(debut);
});

test("« Tous les tons » : une note ratée garde le ton, et l'interrupteur ramène au ton du morceau", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  await page.locator("select").nth(1).selectOption("2");
  await page.locator(".atelier input[type=range]").fill("100");
  await page.getByText("Tous les tons").click();
  const ton = page.locator(".titre-jeu p");
  await robot(page, { fausses: [1] });
  await expect(page.locator(".tour")).toHaveText("Une seule note ratée. On recommence !", { timeout: 15_000 });
  await expect(ton).toContainText("ton 1 sur 12");
  await page.evaluate(() => window.arreterRobot());
  await robot(page);
  await expect(ton).toContainText("ton 2 sur 12", { timeout: 20_000 });
  await page.evaluate(() => window.arreterRobot());
  await expect(page.locator(".atelier output").first()).toHaveText("100 %");
  await page.getByText("Tous les tons").click();
  await expect(ton).not.toContainText("sur 12");
  expect(await page.evaluate(() => window.saxhero.run().timeline.score.notes[0]!.midi)).toBe(65);
  await expect(page.locator("select").nth(1)).toHaveValue("2");
});
