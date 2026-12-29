/** Le pupitre du bas : ses couleurs disent vrai pendant toute une partie. */
import { bilan, expect, lancer, ouvrir, robot, test } from "../aides";

for (const instrument of ["sax", "trompette"] as const)
  test(`une partie sans faute ne montre jamais une touche de trop (${instrument})`, async ({ page }) => {
    await ouvrir(page, { reglages: { instrument, trumpetWelcomed: true } });
    await lancer(page, "jouer");
    // Chaque couleur que prend une touche pendant la partie. Si la machine se fige, le robot est en retard : ses touches sont alors vraiment de trop, et ne comptent pas.
    await page.evaluate(() => {
      const vues = new Map<string, number>();
      Object.assign(window, { vues });
      const relever = (): void => {
        for (const t of document.querySelectorAll(".pupitre .bouton")) for (const c of ["attendue", "enfoncee", "lever", "trop"])
          if (t.classList.contains(c) && (c !== "trop" || window.saxhero.run().leaving)) vues.set(c, (vues.get(c) ?? 0) + 1);
      };
      new MutationObserver(relever).observe(document.querySelector(".pupitre")!, { subtree: true, attributeFilter: ["class"] });
    });
    await robot(page);
    const { ratees } = await bilan(page);
    expect(ratees).toBe(0);
    const vues = await page.evaluate(() => Object.fromEntries((window as unknown as { vues: Map<string, number> }).vues));
    expect(vues).toEqual({ enfoncee: expect.any(Number), attendue: expect.any(Number), lever: expect.any(Number) });
  });

test("de mauvais doigts, eux, se voient", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.waitForFunction(() => window.saxhero.run().time > 0.2);
  // Au silence du début, on attend un fa : S, D, F et J. K est de trop.
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyK");
  await expect(page.locator(".pupitre .bouton.trop")).toHaveText("K");
  await expect(page.locator(".pupitre .bouton.enfoncee").first()).toHaveText("S");
});
