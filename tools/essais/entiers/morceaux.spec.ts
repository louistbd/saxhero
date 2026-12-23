/** Les vrais morceaux, du début à la fin, à leur vitesse : environ une minute chacun. */
import { SONGS } from "../../../src/songs";
import { bilan, expect, lancer, ouvrir, robot, test } from "../aides";

for (const [i, morceau] of SONGS.entries())
  for (const autoBreath of [false, true])
    test(`${morceau.title}, ${autoBreath ? "souffle automatique" : "vrai souffle"}`, async ({ page }) => {
      test.setTimeout(150_000);
      await ouvrir(page, { vraisMorceaux: true, reglages: { autoBreath } });
      await lancer(page, "jouer", i);
      await page.evaluate(() => {
        const images: number[] = [];
        Object.assign(window, { images });
        let avant = performance.now();
        requestAnimationFrame(function image(t) { images.push(t - avant); avant = t; requestAnimationFrame(image); });
      });
      await robot(page);
      const b = await bilan(page, 120_000);
      const fluidite = await page.evaluate(() => {
        const t = (window as unknown as { images: number[] }).images.slice(5).sort((a, c) => a - c);
        return `image médiane ${t[t.length >> 1]!.toFixed(1)} ms, 99 % sous ${t[Math.floor(t.length * 0.99)]!.toFixed(1)} ms, pire ${t.at(-1)!.toFixed(0)} ms`;
      });
      console.log(`${morceau.title} (${autoBreath ? "auto" : "souffle"}) : justesse ${b.justesse} %, rythme ${b.rythme} %, tenue ${b.tenue} %, écart ${b.ecart} ms ; ${fluidite}`);
      expect(b).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
    });
