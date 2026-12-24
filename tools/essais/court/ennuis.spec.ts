/** Les cas qui fâchent : focus perdu, touches fantômes, fenêtre qui change, petits écrans. */
import { bilan, expect, lancer, mains, ouvrir, phase, quitter, robot, temps, test } from "../aides";

const cacher = (cachee: boolean): void => {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => cachee });
  document.dispatchEvent(new Event("visibilitychange"));
};

test("changer d'onglet met en pause et lève les doigts ; on reprend sans rien perdre", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page);
  await expect.poll(() => temps(page), { timeout: 15_000, intervals: [30] }).toBeGreaterThan(2.5);
  await page.evaluate(cacher, true);
  await expect(page.getByRole("heading", { name: "Pause" })).toBeVisible();
  expect(await mains(page)).toMatchObject({ cles: [], souffle: 0 });
  await page.waitForTimeout(500);
  await page.evaluate(cacher, false);
  expect(await phase(page)).toBe("pause");
  await page.locator(".etiquette").getByRole("button", { name: "Reprendre" }).click();
  expect(await bilan(page)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
});

test("perdre le focus (autre fenêtre) lève les doigts et met en pause", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyN");
  expect((await mains(page)).cles).toEqual(["g1"]);
  await page.evaluate(() => dispatchEvent(new Event("blur")));
  expect(await mains(page)).toMatchObject({ cles: [], souffle: 0 });
  // Le clavier n'arrive plus au jeu : continuer ferait rater toutes les notes.
  expect(await phase(page)).toBe("pause");
});

test("touche fantôme : une touche relâchée pendant un autre écran ne reste pas enfoncée", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: true } });
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await page.keyboard.down("KeyS");
  await expect(page.locator(".libre.souffle")).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "Tester le clavier" }).click();
  await page.keyboard.up("KeyS");
  await page.getByRole("button", { name: "Passer le test" }).click();
  await expect(page.locator(".accueil")).toBeVisible();
  await page.getByRole("button", { name: "Jeu libre" }).click();
  // Une autre touche réveille le jeu libre : le si ne doit pas être encore là.
  await page.keyboard.down("KeyD");
  await expect(page.locator(".note-jouee strong")).toHaveText("do");
  await page.keyboard.up("KeyD");
  await expect(page.locator(".libre.souffle")).toHaveCount(0);
});

test("touche fantôme : sur Mac, Cmd avale le relâchement des autres touches", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await page.evaluate(() => {
    const e = (type: string, code: string, metaKey = false): void => void dispatchEvent(new KeyboardEvent(type, { code, metaKey, cancelable: true }));
    e("keydown", "KeyC"); e("keydown", "MetaLeft", true); /* pas de keyup pour C */ e("keyup", "MetaLeft");
  });
  expect((await mains(page)).cles).toEqual([]);
});

test("les raccourcis du navigateur ne jouent pas de note", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  const garde = await page.evaluate(() => ["ctrlKey", "metaKey", "altKey"].map((m) =>
    dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF", [m]: true, cancelable: true }))));
  expect(garde).toEqual([true, true, true]); // rien d'annulé
  expect((await mains(page)).cles).toEqual([]);
});

test("après avoir touché à une liste de mesures, le clavier joue encore", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "entrainer");
  // Ouvrir la liste et reprendre la même mesure ne déclenche aucun changement : la liste garde le focus.
  await page.locator("select").first().focus();
  // L'octave en premier : Espace ne doit pas ouvrir la liste au lieu de jouer.
  for (const c of ["Space", "KeyS", "KeyD", "KeyN"]) await page.keyboard.down(c);
  expect(await mains(page)).toMatchObject({ cles: ["g1", "g2", "octave"] });
  expect((await mains(page)).souffle).toBeGreaterThan(0);
});

test("la barre d'espace, qui tient l'octave, ne déclenche pas les boutons", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await page.keyboard.press("Escape");
  await expect(page.locator(".etiquette .mode.jouer")).toBeFocused();
  await page.keyboard.press("Space");
  expect(await phase(page)).toBe("pause");
  await page.keyboard.press("Enter");
  expect(await phase(page)).toBe("joue");
});

test("redimensionner en pleine partie : la piste suit et rien n'est perdu", async ({ page, browserName }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "jouer");
  await robot(page);
  for (const [width, height] of [[1024, 600], [1920, 1080], [800, 560], [1366, 768]] as const) {
    await page.waitForTimeout(600);
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() =>
      [...document.querySelectorAll<HTMLCanvasElement>("canvas:not(.tete)")].filter((c) => c.checkVisibility()).every((c) => Math.abs(c.width - c.clientWidth * devicePixelRatio) <= 1 && Math.abs(c.height - c.clientHeight * devicePixelRatio) <= 1 && c.clientHeight > 100),
    )).toBe(true);
  }
  const b = await bilan(page);
  // Le robot vit dans la page : s'il est figé pendant le redessin, il peut manquer une note, pas le morceau.
  // WebKit sous Linux dessine sans carte graphique, à 16 images par seconde : là, le score mesurerait la machine.
  if (!(browserName === "webkit" && process.platform === "linux")) expect(b.justesse).toBeGreaterThanOrEqual(80);
});

for (const [width, height] of [[1024, 600], [1280, 640], [1280, 720]] as const)
  test(`petit écran ${width} × ${height} : tout tient, tous les boutons s'atteignent`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page);
    const debord = (): Promise<{ large: number; haut: number }> => page.evaluate(() => ({
      large: document.documentElement.scrollWidth - innerWidth, haut: document.documentElement.scrollHeight - innerHeight,
    }));
    expect(await debord()).toEqual({ large: 0, haut: 0 });
    for (const mode of ["apprendre", "entrainer", "jouer"] as const) {
      await lancer(page, mode);
      expect(await debord(), mode).toEqual({ large: 0, haut: 0 });
      for (const c of await page.locator("canvas:not(.tete)").all()) expect((await c.boundingBox())!.height, mode).toBeGreaterThan(150);
      for (const bouton of await page.locator("button:visible").all()) await expect(bouton, mode).toBeInViewport({ ratio: 1 });
      await quitter(page);
    }
  });
