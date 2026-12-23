/** L'horloge du son est la seule référence du jeu : elle doit avancer droit, sans saut. */
import { expect, lancer, noter, ouvrir, test } from "../aides";

test("l'heure entendue avance régulièrement pendant une partie", async ({ page }) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      Object.assign(window, { ctx: this.context });
      start.apply(this, args);
    };
  });
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.waitForTimeout(1000);
  const releve = await page.evaluate(async () => {
    const { audio } = window.saxhero.app;
    const { ctx } = window as unknown as { ctx: AudioContext };
    const points: { ms: number; entendu: number; calcul: number }[] = [];
    let avant = performance.now();
    const images: number[] = [];
    while (points.length < 180) {
      await new Promise(requestAnimationFrame);
      const ms = performance.now();
      images.push(ms - avant);
      avant = ms;
      points.push({ ms, entendu: audio.heardAt(ms), calcul: ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) });
    }
    const trier = (t: number[]): number[] => t.sort((a, b) => a - b);
    // Écart entre l'heure du son et celle de l'ordinateur : constant si tout va bien.
    const derive = trier(points.map((p) => p.entendu * 1000 - p.ms));
    const milieu = derive[90]!;
    const desaccord = trier(points.map((p) => (p.entendu - p.calcul) * 1000));
    trier(images);
    return {
      gigue: Math.max(derive.at(-1)! - milieu, milieu - derive[0]!), gigue90: Math.max(derive[171]! - milieu, milieu - derive[9]!),
      desaccord: [desaccord[0]!, desaccord[90]!, desaccord.at(-1)!].map((v) => Math.round(v)),
      sortie: Math.round((ctx.outputLatency ?? 0) * 1000), base: Math.round(ctx.baseLatency * 1000),
      image: images[90]!, image99: images[178]!,
    };
  });
  noter(`horloge : gigue ${releve.gigue.toFixed(1)} ms (90 % : ${releve.gigue90.toFixed(1)}), heure du jeu moins calcul ${releve.desaccord.join(" / ")} ms, latence de sortie ${releve.sortie} ms, de base ${releve.base} ms ; image ${releve.image.toFixed(1)} ms, 99 % ${releve.image99.toFixed(1)} ms`);
  // Au-delà, le jugement « parfait » (55 ms) n'aurait plus de sens.
  expect(releve.gigue90).toBeLessThan(25);
  // Ce que le jeu croit entendu suit la latence de sortie annoncée.
  expect(Math.abs(releve.desaccord[1]!)).toBeLessThan(20);
});
