/** Une longue séance : des dizaines de tours de boucle ne doivent ni ralentir le jeu ni remplir la mémoire. */
import { expect, lancer, ouvrir, robot, test, tours } from "../aides";

test("vingt tours de boucle, puis trente parties relancées : la mémoire ne gonfle pas", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "la mesure de mémoire n'existe que dans Chromium");
  test.setTimeout(180_000);
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  await page.locator("select").nth(1).selectOption("2");
  await page.locator(".atelier input[type=range]").fill("100");
  await robot(page);
  const mesurer = async (): Promise<{ memoire: number; noeuds: number; ecouteurs: number }> => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("HeapProfiler.collectGarbage");
    await cdp.send("Performance.enable");
    const { metrics } = await cdp.send("Performance.getMetrics");
    const lire = (nom: string): number => metrics.find((m) => m.name === nom)!.value;
    await cdp.detach();
    return { memoire: lire("JSHeapUsedSize") / 1e6, noeuds: lire("Nodes"), ecouteurs: lire("JSEventListeners") };
  };
  await expect.poll(() => tours(page), { timeout: 20_000 }).toBeGreaterThanOrEqual(2);
  const debut = await mesurer();
  await expect.poll(() => tours(page), { timeout: 100_000 }).toBeGreaterThanOrEqual(20);
  const boucles = await mesurer();
  await page.evaluate(() => window.arreterRobot());
  for (let i = 0; i < 30; i++) {
    await page.getByRole("button", { name: "Quitter" }).click();
    await lancer(page, "entrainer");
  }
  const fin = await mesurer();
  console.log("mémoire (Mo), nœuds, écouteurs :", JSON.stringify([debut, boucles, fin]));
  expect(boucles.memoire - debut.memoire).toBeLessThan(5);
  expect(fin.memoire - debut.memoire).toBeLessThan(10);
  expect(fin.ecouteurs - debut.ecouteurs).toBeLessThan(200);
});
