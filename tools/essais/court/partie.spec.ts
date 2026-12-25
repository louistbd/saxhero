import { readFileSync } from "node:fs";
import { bilan, expect, lancer, NOTES, noter, ouvrir, RECORDS, robot, test } from "../aides";

test("jouée juste avec le vrai souffle : tout est bon, et le record est gardé", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await expect(page.locator(".morceau.choisi .record")).toContainText("Pas encore de record");
  await lancer(page, "jouer");
  await robot(page);
  const b = await bilan(page);
  expect(b).toMatchObject({ titre: "Magnifique !", justesse: 100, ratees: 0, couacs: 0 });
  expect(b.parfaites).toBeGreaterThanOrEqual(NOTES - 1);
  expect(b.tenue).toBeGreaterThan(90);
  expect(Math.abs(b.ecart)).toBeLessThan(35);
  await page.getByRole("button", { name: "Autre morceau" }).click();
  await expect(page.locator(".morceau.choisi .record")).toContainText("Record :");
  // Le souffle automatique a son propre record.
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByText("Souffle automatique").click();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".morceau.choisi .record")).toContainText("Pas encore de record");
});

test("jouée juste avec le souffle automatique : tout est bon", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: true } });
  await lancer(page, "jouer");
  await robot(page);
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});

test("jouée 80 ms en retard : le jeu le dit et propose de régler la latence", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page, { retard: 80 });
  const b = await bilan(page);
  expect(b).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
  expect(b.ecart).toBeGreaterThan(65);
  expect(b.ecart).toBeLessThan(115);
  expect(b.parfaites).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => window.verdicts)).toContain("Bien ! Trop tard");
  await page.getByRole("button", { name: "Régler la latence" }).click();
  await expect(page.getByRole("heading", { name: "Régler la latence" })).toBeVisible();
});

test("le même retard, une fois la latence réglée, ne compte plus", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false, latency: 0.08 } });
  await lancer(page, "jouer");
  await robot(page, { retard: 80 });
  const b = await bilan(page);
  expect(b).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
  expect(Math.abs(b.ecart)).toBeLessThan(35);
});

for (const autoBreath of [false, true])
  test(`un mauvais doigté coûte une seule note (${autoBreath ? "souffle automatique" : "vrai souffle"})`, async ({ page }) => {
    await ouvrir(page, { reglages: { autoBreath } });
    await lancer(page, "jouer");
    await robot(page, { fausses: [3] });
    expect(await bilan(page)).toMatchObject({ ratees: 1, couacs: 0 });
    const run = await page.evaluate(() => [...window.saxhero.run().results].filter(([, r]) => r.outcome === "raté").map(([i]) => i));
    expect(run).toEqual([3]);
    expect(await page.evaluate(() => window.verdicts)).toContain("Mauvais doigté");
  });

test("le bilan montre où ça a coincé, et s'entraîner s'ouvre sur ce passage", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  // Deux notes ratées dans la troisième mesure.
  await robot(page, { fausses: [4, 6] });
  await bilan(page);
  await expect(page.locator(".relief figcaption")).toHaveText("Mesures 2 à 4 : 2 notes ratées.");
  await expect(page.locator(".relief i")).toHaveCount(4);
  await page.getByRole("button", { name: "Travailler ce passage" }).click();
  await expect(page.locator("select").nth(0)).toHaveValue("2");
  await expect(page.locator("select").nth(1)).toHaveValue("4");
  expect(await page.evaluate(() => window.saxhero.run().options)).toMatchObject({ mode: "entrainer", fromMeasure: 2, toMeasure: 4 });
});

test("Réécouter rejoue la partie telle quelle, puis revient au même bilan", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page, { fausses: [4] });
  const avant = await bilan(page);
  await page.evaluate(() => window.arreterRobot());
  const records = await page.evaluate((cle) => localStorage.getItem(cle), RECORDS);
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.locator(".titre-jeu")).toContainText("Réécoute, mesure");
  await expect(page.locator(".etiquette")).toBeHidden();
  // Les doigts et le souffle de la partie reviennent, sans que personne ne touche au clavier.
  await page.waitForFunction(() => { const r = window.saxhero.run(); return r.blowing && r.hands.keys.size > 0 && window.saxhero.app.fingers.keys.size === 0; });
  await page.waitForFunction(() => window.saxhero.run().results.get(4)?.outcome === "raté", undefined, { timeout: 15_000 });
  expect(await bilan(page)).toEqual(avant);
  expect(await page.evaluate((cle) => localStorage.getItem(cle), RECORDS)).toBe(records);
  // Échap, puis retour au bilan sans attendre la fin.
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.locator(".etiquette")).toBeHidden();
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Revenir au bilan" }).click();
  expect(await bilan(page)).toEqual(avant);
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.locator(".titre-jeu")).toContainText("Jouer, mesure");
});

test("Garder le son donne un fichier de toute la partie, sax et orchestre", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page);
  await bilan(page);
  await page.getByRole("button", { name: "Réécouter" }).click();
  const fichier = page.waitForEvent("download", { timeout: 60_000 });
  await page.getByRole("button", { name: "Garder le son" }).click();
  const recu = await fichier;
  expect(recu.suggestedFilename()).toBe("morceau-d-essai.wav");
  const son = readFileSync(await recu.path());
  const debit = son.readUInt32LE(28);
  // Quatre mesures à 150 à la noire, entre un court silence et la résonance.
  expect((son.length - 44) / debit).toBeCloseTo(0.3 + 6.4 + 2.5, 1);
  const fort = (de: number, a: number): number => {
    let max = 0;
    for (let i = 44 + Math.round(de * debit / 4) * 4; i < 44 + a * debit; i += 2) max = Math.max(max, Math.abs(son.readInt16LE(i)));
    return max / 32767;
  };
  expect(fort(0, 0.25)).toBeLessThan(0.001);
  expect(fort(2, 6)).toBeGreaterThan(0.5);
  expect(fort(0, 9.2)).toBeCloseTo(0.89, 2);
  await expect(page.getByRole("button", { name: "C'est dans tes téléchargements" })).toBeVisible();
});

test("ne rien jouer rate tout, sans couac ni record", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  expect(await bilan(page)).toMatchObject({ titre: "Aïe, les oreilles !", justesse: 0, ratees: NOTES, couacs: 0 });
  await page.getByRole("button", { name: "Autre morceau" }).click();
  await expect(page.locator(".morceau.choisi .record")).toContainText("Pas encore de record");
});

test("rejouer repart de zéro", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page);
  await bilan(page);
  await page.getByRole("button", { name: "Rejouer" }).click();
  await expect(page.locator(".etiquette")).toBeHidden();
  await expect(page.locator(".compteurs")).toContainText("0");
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});

test("ce qu'on entend tombe sur ce qui est jugé", async ({ page }) => {
  // On relève l'heure de tous les sons programmés : les quatre premiers clics sont le décompte. L'extrait de l'accueil
  // et les bruits des boutons n'ont rien à voir avec la partie : on les coupe.
  await page.addInitScript(() => {
    const debuts: number[] = [];
    Object.assign(window, { debuts });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (at = 0, ...reste) {
      if (at > 0) debuts.push(at);
      start.call(this, at, ...reste);
    };
  });
  await ouvrir(page, { reglages: { autoBreath: false, previews: false } });
  await page.evaluate(() => { (window as unknown as { debuts: number[] }).debuts.length = 0; window.saxhero.app.audio.effect = () => {}; });
  await lancer(page, "jouer");
  const { ecart, relecture } = await page.evaluate(async () => {
    const { app, run } = window.saxhero;
    // L'heure que le jeu a lue pour juger cette image, et non une seconde lecture plus tard : sur une machine
    // lente, le temps passé entre les deux se compterait comme un décalage.
    const lire = app.audio.heard.bind(app.audio);
    let lue = NaN;
    app.audio.heard = () => (lue = lire());
    const milieu = (t: number[]): number => t.sort((x, y) => x - y)[t.length >> 1]!;
    const releves: number[] = [];
    const relectures: number[] = [];
    for (let i = 0; i < 60; i++) {
      await new Promise(requestAnimationFrame);
      if (Number.isNaN(lue)) continue;
      releves.push(lue - run().time);
      relectures.push(lire() - lue);
    }
    const premier = Math.min(...(window as unknown as { debuts: number[] }).debuts);
    return { ecart: premier + (4 * 60) / 150 - milieu(releves), relecture: milieu(relectures) }; // quatre temps à 150 à la minute
  });
  noter(`son et jugement : ${(ecart * 1000).toFixed(1)} ms d'écart ; horloge relue ${(relecture * 1000).toFixed(1)} ms après le jeu`);
  expect(Math.abs(ecart)).toBeLessThan(0.015);
});
