/** Beaucoup de claviers, dont ceux des Mac, s'arrêtent à six touches à la fois. Or le ré médium en demande sept. */
import type { Page } from "@playwright/test";
import { bilan, brancherEtroit, expect, lancer, mains, NOTES, ouvrir, REGLAGES, robot, test } from "../aides";

/** Les six doigts. */
const DOIGTS = ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"];
/** Les doigts se posent ou se lèvent l'un après l'autre, à quelques millisecondes d'écart. */
const bouger = (page: Page, down: boolean, codes: readonly string[]): Promise<void> => page.evaluate(async ({ down, codes }) => {
  for (const code of codes) {
    window.clavier.move(code, down, performance.now());
    await new Promise((fin) => setTimeout(fin, 12));
  }
}, { down, codes });
const regle = (page: Page, nom: string): Promise<unknown> => page.evaluate(([cle, nom]) => JSON.parse(localStorage.getItem(cle!) ?? "{}")[nom!], [REGLAGES, nom]);

test("un morceau entier se joue sans faute sur un clavier qui s'arrête à six touches", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page, { etroit: true });
  // Le ré médium du morceau d'essai demande les six doigts et l'octave.
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0, parfaites: NOTES });
});

test("Apprendre ne reste pas bloqué au ré médium, et le jeu dit ce qu'il a compris du clavier", async ({ page }) => {
  await ouvrir(page);
  await brancherEtroit(page);
  await lancer(page, "apprendre");
  await page.getByRole("button", { name: "Notes nouvelles : do, do♯, ré" }).click();
  // L'élève joue ce qu'on lui demande, jusqu'au premier ré médium.
  await page.evaluate(async () => {
    const { app, run } = window.saxhero;
    for (let note = run().timeline.notes[run().next]!; note.midi !== 74; note = run().timeline.notes[run().next]!) {
      const codes = [...app.fingering(note.midi)].map((cle) => app.settings.bindings[cle][0]!);
      for (const c of codes) window.clavier.move(c, true, performance.now());
      while (run().next === note.index) await new Promise(requestAnimationFrame);
      for (const c of codes) window.clavier.move(c, false, performance.now());
    }
  });
  const suivante = (): Promise<number> => page.evaluate(() => window.saxhero.run().next);
  const avant = await suivante();
  const conseil = page.locator(".conseil");
  await bouger(page, true, [...DOIGTS, "Space"]);
  await expect(conseil).toHaveText("Il manque Espace (octave). Tu la tiens déjà ? Relève tes doigts, puis repose-les.");
  expect(await suivante()).toBe(avant);
  await bouger(page, false, [...DOIGTS, "Space"]);
  await expect(conseil).toHaveText("Ton clavier s'arrête à six touches à la fois : le jeu complète celles qui manquent.");
  await bouger(page, true, [...DOIGTS, "Space"]);
  await expect.poll(suivante).toBe(avant + 1);
  expect(await regle(page, "narrow")).toBe(true);
});

test("Tablature : le jeu dit ce qui manque, puis reconnaît la note", async ({ page }) => {
  await ouvrir(page);
  await brancherEtroit(page);
  await page.getByRole("button", { name: "Tablature" }).click();
  await page.getByRole("button", { name: "ré médium" }).click();
  const jouee = page.locator(".note-jouee");
  await bouger(page, true, [...DOIGTS, "Space"]);
  await expect(jouee).toHaveText("Il manque Espace. Si tu la tiens déjà, c'est ton clavier qui s'arrête à six touches.");
  await bouger(page, false, [...DOIGTS, "Space"]);
  await bouger(page, true, [...DOIGTS, "Space"]);
  await expect(jouee).toHaveText("ré : c'est la bonne note.");
  await expect(jouee).toHaveClass(/bonne/);
});

test("Jeu libre : l'octave se fait aussi avec Maj, que ces claviers ne comptent pas", async ({ page }) => {
  await ouvrir(page, { reglages: { narrow: true } });
  await brancherEtroit(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await expect(page.locator(".indice")).toContainText("fais l'octave avec Maj g.");
  for (const c of [...DOIGTS, "ShiftLeft"]) await page.keyboard.down(c);
  expect(await mains(page)).toMatchObject({ note: 74 });
  await expect(page.locator(".note-jouee")).toContainText("ré");
  await expect(page.locator(".note-jouee")).toContainText("médium");
  for (const c of [...DOIGTS, "ShiftLeft"]) await page.keyboard.up(c);
  // Maj seule sert à revenir au bouton d'avant : elle ne joue rien.
  await page.keyboard.down("ShiftLeft");
  expect(await mains(page)).toMatchObject({ cles: [] });
  await page.keyboard.up("ShiftLeft");
});

test("le test du clavier mesure la limite, rassure, et le jeu s'en souvient", async ({ page }) => {
  await ouvrir(page);
  await brancherEtroit(page);
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Tester le clavier" }).click();
  const essais = [[...DOIGTS, "KeyN"], [...DOIGTS, "Space", "KeyN"], ["Space", "KeyR", "KeyE", "KeyW", "KeyI", "KeyN"], [...DOIGTS, "Quote", "KeyN"]];
  for (const codes of essais) {
    await expect(page.locator(".consigne")).toContainText("garde-les");
    await bouger(page, true, codes);
    await expect(page.locator(".consigne")).not.toContainText("garde-les");
    await bouger(page, false, codes);
  }
  await expect(page.getByRole("heading", { name: "Ton clavier fera l'affaire" })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("s'arrête à six touches à la fois");
  await page.getByRole("button", { name: /^Souffle automatique/ }).click();
  await expect(page.locator(".accueil")).toBeVisible();
  expect(await regle(page, "room")).toBe(6);
  await page.reload();
  await expect(page.locator(".ecran.titre")).toBeVisible();
  expect(await page.evaluate(() => window.saxhero.app.fingers.narrow)).toBe(true);
});
