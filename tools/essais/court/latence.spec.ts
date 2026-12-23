import { expect, ouvrir, REGLAGES, test } from "../aides";

/** Relève l'heure de chaque son programmé et le contexte du jeu. */
const ecouter = (): void => {
  const releve = { clics: [] as number[], ctx: undefined as AudioContext | undefined };
  Object.assign(window, { releve });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at = 0, ...reste) {
    if (at > 0) releve.clics.push(at);
    releve.ctx = this.context as AudioContext;
    start.call(this, at, ...reste);
  };
};
type Releve = { releve: { clics: number[]; ctx: AudioContext | undefined } };

test("taper 60 ms après chaque clic : le réglage trouve environ 60 ms et le garde", async ({ page }) => {
  await page.addInitScript(ecouter);
  await ouvrir(page);
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Régler la latence" }).click();
  await page.evaluate(() => { (window as unknown as Releve).releve.clics.length = 0; });
  await page.getByRole("button", { name: "Lancer les clics" }).click();
  await page.evaluate(() => {
    const { releve } = window as unknown as Releve;
    let i = 4; // les quatre premiers clics s'écoutent
    const minuterie = setInterval(() => {
      const ctx = releve.ctx;
      const clic = releve.clics[i];
      if (i >= 16) return clearInterval(minuterie);
      if (!ctx || clic === undefined) return;
      const entendu = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
      if (entendu < clic + 0.06) return;
      i++;
      for (const t of ["keydown", "keyup"]) dispatchEvent(new KeyboardEvent(t, { code: "Space", cancelable: true }));
    }, 2);
  });
  await expect(page.locator(".consigne")).toContainText("Réglé", { timeout: 20_000 });
  const latence = await page.evaluate((cle) => (JSON.parse(localStorage.getItem(cle)!) as { latency: number }).latency, REGLAGES);
  expect(latence).toBeGreaterThan(0.035);
  expect(latence).toBeLessThan(0.1);
});

test("quitter le réglage de la latence arrête les clics", async ({ page }) => {
  await page.addInitScript(ecouter);
  await ouvrir(page);
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Régler la latence" }).click();
  await page.evaluate(() => { (window as unknown as Releve).releve.clics.length = 0; });
  await page.getByRole("button", { name: "Lancer les clics" }).click();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Retour" }).click();
  const reste = await page.evaluate(() => {
    const { ctx, clics } = (window as unknown as Releve).releve;
    return Math.max(...clics) - ctx!.currentTime;
  });
  expect(reste).toBeLessThan(1);
});

test("ne pas taper : le réglage le dit et ne change rien", async ({ page }) => {
  await ouvrir(page, { reglages: { latency: 0.05 } });
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Régler la latence" }).click();
  await page.getByRole("button", { name: "Lancer les clics" }).click();
  await expect(page.locator(".consigne")).toContainText("Trop peu de frappes", { timeout: 20_000 });
  expect(await page.evaluate((cle) => (JSON.parse(localStorage.getItem(cle)!) as { latency: number }).latency, REGLAGES)).toBe(0.05);
});
