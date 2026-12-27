/** « L'écho » : l'orchestre joue une phrase, le joueur la rejoue. */
import type { Page } from "@playwright/test";
import { expect, ouvrir, RECORDS, robot, test } from "../aides";

/** Du jeu libre à « L'écho », avec l'orchestre le plus rapide. Une partie de douze phrases dure une minute et demie : ici, il y en a moins. */
async function entrer(page: Page, phrases = 3): Promise<void> {
  await page.route(/\/src\/core\/echo\.ts/, async (route) => {
    const reponse = await route.fetch();
    await route.fulfill({ response: reponse, body: (await reponse.text()).replace("EXCHANGES = 12", `EXCHANGES = ${phrases}`) });
  });
  await ouvrir(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await page.getByRole("button", { name: "Manouche", exact: true }).click();
  await page.getByRole("button", { name: /^L'écho/ }).click();
  await expect(page.locator(".jeu.echo")).toBeVisible();
}

test("juste, puis ratée, puis lue : la phrase ratée revient avec ses notes ; la partie se réécoute et se garde", async ({ page }) => {
  test.setTimeout(120_000);
  await entrer(page);
  const reponses = page.locator(".phrases li");
  const parole = page.locator(".parole");
  await expect(reponses).toHaveCount(3);
  await expect(parole).toContainText("La trompette joue 2 notes");
  await robot(page);
  await expect(reponses.nth(0)).toHaveClass("sue", { timeout: 20_000 });
  await expect(parole).toContainText("La suivante a 3 notes.");
  // On se tait : la phrase est ratée, et revient écrite.
  await page.evaluate(() => window.arreterRobot());
  await expect(reponses.nth(1)).toHaveClass("ratee", { timeout: 20_000 });
  await expect(parole).toContainText("cette fois, ses notes sont écrites");
  await robot(page);
  await expect(reponses.nth(2)).toHaveClass("lue", { timeout: 20_000 });
  await page.evaluate(() => window.arreterRobot());

  const bilan = page.locator(".etiquette");
  await expect(bilan).toContainText("1 sur 3", { timeout: 20_000 });
  await expect(bilan).toContainText("La plus longue : 2 notes.");
  await expect(reponses).toHaveClass(["sue", "ratee", "lue"]);
  const records = await page.evaluate((cle) => localStorage.getItem(cle), RECORDS);
  expect(records).toContain("echo-yeuxnoirs");

  // La réécoute rejoue tout toute seule, et ne change rien au bilan. Sur un petit écran, on voit encore toutes les touches.
  await page.setViewportSize({ width: 1024, height: 640 });
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(bilan).toBeHidden();
  await expect(page.locator(".titre-jeu")).toContainText("réécoute, phrase 1 sur 3");
  await expect(parole).toHaveText("Trompette");
  await expect(page.locator(".pupitre")).toBeInViewport({ ratio: 1 });
  await expect(parole).toHaveText("Toi", { timeout: 20_000 });
  await expect(reponses.nth(0)).toHaveClass("sue", { timeout: 20_000 });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Revenir au bilan" }).click();
  await expect(bilan).toContainText("1 sur 3");
  await expect(reponses).toHaveClass(["sue", "ratee", "lue"]);
  expect(await page.evaluate((cle) => localStorage.getItem(cle), RECORDS)).toBe(records);

  const fichier = page.waitForEvent("download", { timeout: 60_000 });
  await page.getByRole("button", { name: "Garder le son" }).click();
  expect((await fichier).suggestedFilename()).toBe("l-echo-manouche.wav");

  // On retrouve l'orchestre qu'on avait choisi.
  await page.getByRole("button", { name: "Changer d'orchestre" }).click();
  await expect(page.getByRole("button", { name: "Manouche", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("à l'oreille : la portée ne donne que la première note, et le jeu s'en souvient d'une fois à l'autre", async ({ page }) => {
  await entrer(page);
  const titre = page.locator(".titre-jeu");
  await expect(titre).toHaveText("L'échoManouche, phrase 1 sur 3");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Recommencer à l'oreille" }).click();
  await expect(titre).toHaveText("L'échoManouche, à l'oreille, phrase 1 sur 3");
  // Quand toute la phrase est passée, des deux notes de la trompette une seule est écrite. Un temps plus tard, il n'en reste rien.
  const secret = await page.waitForFunction(() => {
    const { timeline, hidden } = window.saxhero.echo!().shown;
    return timeline.notes.length === 4 && timeline.notes.map((n) => hidden!.has(n.index));
  }, undefined, { timeout: 20_000 });
  expect(await secret.jsonValue()).toEqual([false, true, true, true]);
  await expect(page.locator(".parole")).toContainText("À toi !");
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Quitter" }).click();
  const echo = page.getByRole("button", { name: /^L'écho/ });
  await expect(echo).toContainText("tu la rejoues à l'oreille");
  await echo.click();
  await expect(titre).toContainText("à l'oreille");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Recommencer avec les notes" }).click();
  await expect(titre).not.toContainText("à l'oreille");
});

test("toutes les phrases de mémoire : le canard met son casque de studio, et le garde", async ({ page }) => {
  await entrer(page, 1);
  await robot(page);
  const gain = page.locator(".gain");
  await expect(gain).toContainText("Tu gagnes le casque de studio.", { timeout: 30_000 });
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Changer d'orchestre" }).click();
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Vestiaire" }).click();
  await expect(page.getByRole("button", { name: "Casque de studio, gagné" })).toHaveAttribute("aria-pressed", "true");
});

for (const [width, height] of [[1024, 640], [1160, 700], [1280, 640], [1920, 1080]] as const)
  test(`écran ${width} × ${height} : « L'écho » s'atteint, seul ou avec un orchestre`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page);
    await page.getByRole("button", { name: "Jeu libre" }).click();
    const echo = page.getByRole("button", { name: /^L'écho/ });
    for (const orchestre of ["Seul", "Blues", "Manouche"]) {
      await page.getByRole("button", { name: orchestre, exact: true }).click();
      await expect(echo, orchestre).toBeInViewport({ ratio: 1 });
      // Rien ne passe par-dessus.
      await echo.click({ trial: true });
    }
  });

test("partir pendant que les sons arrivent, ou cliquer deux fois : « L'écho » n'arrache personne à son écran", async ({ page }) => {
  let ouvrirVanne = (): void => {};
  const vanne = new Promise<void>((r) => { ouvrirVanne = r; });
  await page.route("**/sons/trompette-*.mp3", async (route) => { await vanne; await route.continue(); });
  await ouvrir(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  const echo = page.getByRole("button", { name: /^L'écho/ });
  await echo.click();
  await expect(echo).toContainText("Les sons arrivent");
  await echo.click();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".ecran.accueil")).toBeVisible();
  ouvrirVanne();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await expect(page.locator(".ecran.accueil")).toBeVisible();
});

test("la phrase vient d'un autre instrument, à la hauteur de celui du joueur", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await page.waitForFunction(() => !!window.saxhero);
  const notes = await page.evaluate(async () => {
    const { audio } = window.saxhero.app;
    await audio.loadVoice("trompette");
    /** Un la écrit d'une seconde. Rend sa hauteur et la part de ses huit premières harmoniques. */
    const jouer = async (voice?: string) => {
      const sounds = [{ at: 0, breath: 1, pitch: 69 }, { at: 1, breath: 0, pitch: 69 }];
      const fichier = await audio.recordTake({ bands: [], takes: [{ sounds, zero: 0.2, ...(voice ? { voice } : {}) }], seconds: 1.5 });
      const octets = await fichier.arrayBuffer();
      const debit = new DataView(octets).getUint32(24, true);
      const gauche = Float32Array.from(new Int16Array(octets, 44).filter((_, i) => i % 2 === 0), (x) => x / 32768);
      const de = Math.round(0.7 * debit), long = Math.round(0.12 * debit);
      const force = (hertz: number): number => {
        let [a, b] = [0, 0];
        for (let i = 0; i < long; i++) {
          const x = (2 * Math.PI * hertz * i) / debit, w = gauche[de + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / long));
          a += w * Math.cos(x);
          b += w * Math.sin(x);
        }
        return Math.hypot(a, b);
      };
      let hauteur = 0;
      for (let h = 200, mieux = 0; h < 340; h += 0.5) { const f = force(h) + force(2 * h) + force(3 * h); if (f > mieux) [mieux, hauteur] = [f, h]; }
      const harmoniques = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => force(k * hauteur));
      const total = harmoniques.reduce((s, x) => s + x);
      return { hauteur, couleur: harmoniques.map((x) => x / total) };
    };
    return { joueur: await jouer(), pareil: await jouer(), autre: await jouer("trompette") };
  });
  // Un la écrit pour l'alto s'entend do : 261,6 Hz.
  for (const { hauteur } of Object.values(notes)) expect(Math.abs(hauteur - 261.6)).toBeLessThan(3);
  const ecart = (a: number[], b: number[]): number => a.reduce((s, x, i) => s + Math.abs(x - b[i]!), 0);
  const [pareil, autre] = [ecart(notes.joueur.couleur, notes.pareil.couleur), ecart(notes.joueur.couleur, notes.autre.couleur)];
  expect(pareil).toBeLessThan(0.03);
  expect(autre).toBeGreaterThan(5 * Math.max(pareil, 0.02));
});
