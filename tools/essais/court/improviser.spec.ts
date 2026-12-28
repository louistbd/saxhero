/** « Improviser » : l'orchestre joue le morceau, et ce qu'invente le joueur s'écrit sur la page. */
import type { Page } from "@playwright/test";
import type { SoloRun } from "../../../src/ui/soloRun";
import { expect, lancer, ouvrir, phase, test } from "../aides";

/** Ce que la page montre : la hauteur et le temps où commence chaque note. */
const ecrit = (page: Page): Promise<{ midi: number; temps: number }[]> => page.evaluate(() =>
  (window.saxhero.run() as unknown as SoloRun).page.score.notes.map((n) => ({ midi: n.midi, temps: n.tick / 48 })));
const instant = (page: Page, t: number): Promise<unknown> => page.waitForFunction((t) => window.saxhero.run().time >= t, t, { polling: 10, timeout: 20_000 });
/** Tient ces touches à partir de cet instant du morceau, et rend ce qui était écrit pendant qu'elles sonnaient. */
async function tenir(page: Page, touches: readonly string[], de: number, a: number): Promise<{ midi: number; temps: number }[]> {
  await instant(page, de);
  for (const t of touches) await page.keyboard.down(t);
  await instant(page, a);
  const pendant = await ecrit(page);
  for (const t of touches) await page.keyboard.up(t);
  return pendant;
}

test("ce qu'on joue s'écrit, se réécoute, se garde et se rejoue comme un morceau", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "improviser");
  const titre = page.locator(".titre-jeu");
  await expect(titre).toHaveText("Morceau d'essaiImproviser, mesure 1 sur 4");
  await expect(page.locator(".parole")).toContainText("Invente la mélodie");
  expect(await ecrit(page)).toEqual([]);

  // S, c'est un si ; S et D, un la. Une note s'écrit pendant qu'elle sonne.
  expect((await tenir(page, ["KeyS"], 0.9, 1.5)).map((n) => n.midi)).toEqual([71]);
  await tenir(page, ["KeyS", "KeyD"], 2.4, 2.9);
  const notes = await ecrit(page);
  expect(notes.map((n) => n.midi)).toEqual([71, 69]);
  expect(notes[0]!.temps * 0.4).toBeGreaterThan(0.6);
  expect(notes[1]!.temps * 0.4).toBeLessThan(3.1);

  await page.keyboard.press("Escape");
  expect(await phase(page)).toBe("pause");
  await page.getByRole("button", { name: "Terminer" }).click();
  const bilan = page.locator(".etiquette");
  await expect(bilan).toContainText("Ton solo");
  await expect(bilan.locator(".total")).toContainText(/^2notes, dont \d avec l'accord$/);

  // Réécouté, il est écrit d'avance, et les touches du joueur n'y changent rien.
  await bilan.getByRole("button", { name: "Réécouter" }).click();
  await expect(titre).toContainText("Ton solo, mesure 1");
  await tenir(page, ["KeyF"], 0.2, 0.5);
  expect(await ecrit(page)).toEqual(notes);
  await expect(bilan.locator(".total")).toBeVisible({ timeout: 15_000 });

  const fichier = page.waitForEvent("download", { timeout: 60_000 });
  await bilan.getByRole("button", { name: "Garder le son" }).click();
  expect((await fichier).suggestedFilename()).toBe("morceau-d-essai-mon-solo.wav");

  await bilan.getByRole("button", { name: "Garder le solo" }).click();
  await expect(bilan).toContainText("« Morceau d'essai, mon solo » est maintenant dans « Mes partitions ».");
  await bilan.getByRole("button", { name: "Jouer ce solo" }).click();
  await expect(titre).toContainText("Morceau d'essai, mon solo");
  expect(await ecrit(page).catch(() => [])).toEqual([]);
  expect(await page.evaluate(() => window.saxhero.run().timeline.score.notes.map((n) => n.midi))).toEqual([71, 69]);
});

test("sans une note, le bilan le dit simplement ; perdre la fenêtre met en pause", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "improviser");
  await instant(page, 0.3);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  expect(await phase(page)).toBe("pause");
  await page.getByRole("button", { name: "Reprendre" }).click();
  await expect(page.locator(".decompte")).toHaveText(/[1-4]/);
  const bilan = page.locator(".etiquette");
  await expect(bilan).toContainText("pas une note de toi", { timeout: 25_000 });
  await expect(bilan.getByRole("button", { name: "Garder le solo" })).toHaveCount(0);
  await bilan.getByRole("button", { name: "Quitter" }).click();
  await expect(page.locator(".morceaux")).toBeVisible();
});

test("à la trompette, la main gauche souffle ses notes et le solo gardé se relit au saxophone", async ({ page }) => {
  await ouvrir(page, { reglages: { instrument: "trompette", trumpetWelcomed: true } });
  await lancer(page, "improviser");
  const accord = (): Promise<string> => page.evaluate(() => (window.saxhero.run() as unknown as SoloRun).page?.score.chords[0]!.symbol ?? window.saxhero.run().timeline.score.chords[0]!.symbol);
  expect(await accord()).toBe("Eb");
  // S souffle un do, sans piston.
  expect((await tenir(page, ["KeyS"], 0.9, 1.5)).map((n) => n.midi)).toEqual([72]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Terminer" }).click();
  await page.getByRole("button", { name: "Garder le solo" }).click();
  await page.getByRole("button", { name: "Quitter" }).click();
  await page.getByRole("button", { name: "Saxophone", exact: true }).click();
  await lancer(page, "jouer", "Morceau d'essai, mon solo");
  // Comme partout dans le jeu, on lit les mêmes notes : c'est l'orchestre qui change de ton.
  expect(await page.evaluate(() => window.saxhero.run().timeline.score.notes.map((n) => n.midi))).toEqual([72]);
  expect(await accord()).toBe("Ab");
});

test("un solo de seize notes donne l'ampoule des bonnes idées, un plus court dit ce qu'il manque", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "improviser");
  await tenir(page, ["KeyS"], 0.2, 0.6);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Terminer" }).click();
  await expect(page.locator(".gain")).toHaveText("Improvise un solo de seize notes pour gagner l'ampoule des bonnes idées.");
  await page.locator(".etiquette").getByRole("button", { name: "Recommencer" }).click();
  // Si, la, si, la… quatre notes par seconde, sans lever le doigt du si.
  await page.evaluate(() => {
    const touche = (type: string, code: string): void => { dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
    let fait = -1;
    const minuterie = setInterval(() => {
      const run = window.saxhero.run();
      if (run.phase === "fini") { clearInterval(minuterie); return; }
      const pas = Math.floor(run.time * 4);
      if (run.phase !== "joue" || pas < 0 || pas === fait) return;
      if (fait < 0) touche("keydown", "KeyS");
      fait = pas;
      touche(pas % 2 ? "keydown" : "keyup", "KeyD");
    }, 4);
  });
  const gain = page.locator(".gain");
  await expect(gain).toContainText("Nouveau chapeau !Tu gagnes l'ampoule des bonnes idées.", { timeout: 30_000 });
  expect(await page.evaluate(() => window.saxhero.app.settings.hat)).toBe("idee");
  // Il ne se gagne qu'une fois ; le bilan dit alors comment le faire briller.
  await page.locator(".etiquette").getByRole("button", { name: "Quitter" }).click();
  await page.getByRole("button", { name: "Vestiaire" }).click();
  await expect(page.getByRole("button", { name: "Ampoule des bonnes idées, gagné" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".chapeau-texte")).toContainText("Improvise un solo de seize notes sur cinq morceaux pour faire briller l'ampoule des bonnes idées. Encore quatre.");
});
