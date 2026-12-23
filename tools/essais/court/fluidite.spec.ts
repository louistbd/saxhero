/** Fluidité : combien d'images par seconde, et combien de temps le jeu lui-même prend pour dessiner. */
import { expect, lancer, noter, ouvrir, test } from "../aides";

test("le dessin d'une image laisse de la marge", async ({ page }) => {
  await page.addInitScript(() => {
    const code: number[] = [];
    const images: number[] = [];
    const couts = new Map<string, number>();
    Object.assign(window, { fluidite: { code, images, couts } });
    const demander = window.requestAnimationFrame.bind(window);
    let avant = 0;
    window.requestAnimationFrame = (dessin) => demander((t) => {
      const debut = performance.now();
      images.push(debut - avant);
      avant = debut;
      dessin(t);
      code.push(performance.now() - debut);
    });
    // Le temps passé dans chaque opération du Canvas, pour savoir laquelle coûte cher.
    const proto = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const nom of ["fill", "stroke", "fillText", "strokeText", "drawImage", "clearRect", "fillRect", "clip", "measureText"]) {
      const original = proto[nom]!;
      proto[nom] = function (this: unknown, ...a: unknown[]) {
        const debut = performance.now();
        const r = original.apply(this, a);
        couts.set(nom, (couts.get(nom) ?? 0) + performance.now() - debut);
        return r;
      };
    }
  });
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.waitForTimeout(1000);
  const mesurer = () => page.evaluate(async () => {
    const { code, images, couts } = (window as unknown as { fluidite: { code: number[]; images: number[]; couts: Map<string, number> } }).fluidite;
    code.length = images.length = 0;
    couts.clear();
    await new Promise((r) => setTimeout(r, 3000));
    const milieu = (t: number[]): number => [...t].sort((a, b) => a - b)[t.length >> 1]!;
    return {
      parSeconde: images.length / 3, image: milieu(images), code: milieu(code),
      couts: [...couts].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([nom, ms]) => `${nom} ${(ms / code.length).toFixed(1)}`).join(", "),
    };
  });
  const f = await mesurer();
  // Combien coûte le fond de velours, repeint par le navigateur derrière les canevas ?
  await page.addStyleTag({ content: "body { background-image: none !important; }" });
  const sansFond = await mesurer();
  noter(`fluidité : ${f.parSeconde.toFixed(0)} images par seconde ; ${f.image.toFixed(1)} ms par image, dont ${f.code.toFixed(1)} ms de code du jeu (${f.couts}) ; sans le fond de velours : ${sansFond.parSeconde.toFixed(0)} images par seconde`);
  // À 60 images par seconde, on a 16,7 ms. Firefox sans carte graphique dessine dans ce temps-là : environ 7 ms.
  expect(f.code).toBeLessThan(12);
});
