import { expect, lancer, mains, ouvrir, preparer, REGLAGES, sonsPrets, test } from "../aides";

test("les réglages sont gardés après un rechargement", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: true } });
  await page.getByText("Souffle automatique").click();
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByText("Nom des notes sous la portée").click();
  await page.getByLabel("Orchestre").fill("0.25");
  await page.getByRole("button", { name: "souffle N ou B" }).click();
  await expect(page.locator(".consigne")).toContainText("nouvelle touche pour : souffle");
  await page.keyboard.press("KeyV");
  await expect(page.getByRole("button", { name: "souffle V" })).toBeVisible();

  await page.reload();
  await sonsPrets(page);
  await expect(page.locator(".indice")).toContainText("Souffle avec V");
  await page.getByRole("button", { name: "Réglages" }).click();
  await expect(page.getByLabel("Nom des notes sous la portée")).not.toBeChecked();
  await expect(page.getByLabel(/^Souffle automatique/)).not.toBeChecked();
  await expect(page.getByLabel("Orchestre")).toHaveValue("0.25");

  // La nouvelle touche souffle, l'ancienne non.
  await page.getByRole("button", { name: "Retour" }).click();
  await lancer(page, "jouer");
  await page.keyboard.down("KeyN");
  expect((await mains(page)).souffle).toBe(0);
  await page.keyboard.down("KeyV");
  expect((await mains(page)).souffle).toBeGreaterThan(0);
});

test("une touche prise à une clé est signalée, puis remise d'origine", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "souffle N ou B" }).click();
  await page.keyboard.press("KeyS");
  await expect(page.locator(".consigne")).toContainText("Sans touche");
  await page.getByRole("button", { name: "Remettre les touches d'origine" }).click();
  await expect(page.getByRole("button", { name: "souffle N ou B" })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("Clique sur une ligne");
});

test("les touches enregistrées avant la nouvelle disposition sont remplacées", async ({ page }) => {
  await ouvrir(page, { reglages: { bindings: { octave: ["KeyC"], g1: ["KeyF"], g2: ["KeyD"], g3: ["KeyS"], souffle: ["Space"] } } });
  await page.keyboard.down("KeyS");
  await expect(page.locator(".note-jouee strong")).toHaveText("si");
  await page.keyboard.up("KeyS");
  await page.keyboard.down("KeyX");
  await expect(page.locator(".note-jouee strong")).toHaveText("si♭");
});

test("le joueur choisit les lettres QWERTY ou AZERTY, et son choix est gardé", async ({ page }) => {
  await ouvrir(page, { reglages: { layout: "qwerty" } });
  const touches = page.locator(".clavier .case b");
  await expect(touches.first()).toHaveText("Q");
  await page.getByRole("button", { name: "Passer en AZERTY" }).click();
  await expect(touches.first()).toHaveText("A");
  await page.reload();
  await sonsPrets(page);
  await expect(touches.first()).toHaveText("A");
  await page.getByRole("button", { name: "Réglages" }).click();
  await page.getByRole("button", { name: "QWERTY" }).click();
  await expect(page.getByRole("button", { name: "clé de do grave '" })).toBeVisible();
});

test("des réglages abîmés n'empêchent pas de jouer", async ({ page }) => {
  await preparer(page);
  await page.addInitScript((cle) => localStorage.setItem(cle, "{pas du json"), REGLAGES);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bienvenue" })).toBeVisible();
});

test("première visite : le test du clavier passe avec de vraies touches et mène à l'accueil", async ({ page }) => {
  await preparer(page, { reglages: { welcomed: false } });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bienvenue" })).toBeVisible();
  const mainsPosees = ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"];
  const essais = [
    [...mainsPosees, "KeyN"], [...mainsPosees, "Space", "KeyN"],
    ["Space", "KeyR", "KeyE", "KeyW", "KeyI", "KeyN"], [...mainsPosees, "Quote", "KeyN"],
  ];
  for (const [i, codes] of essais.entries()) {
    await expect(page.locator(".credit")).toContainText(`Essai ${i + 1} sur 4`);
    await expect(page.locator(".consigne")).toContainText("garde-les");
    for (const c of codes) await page.keyboard.down(c);
    await expect(page.locator(".consigne")).toContainText(i < 3 ? "C'est noté" : "accepte toutes");
    for (const c of codes) await page.keyboard.up(c);
  }
  await expect(page.getByRole("heading", { name: "Ton clavier est prêt" })).toBeVisible();
  await page.getByRole("button", { name: /^Vrai souffle/ }).click();
  await expect(page.locator(".accueil")).toBeVisible();
  await expect(page.getByLabel("Souffle automatique")).not.toBeChecked();
  await page.reload();
  await expect(page.locator(".accueil")).toBeVisible();
});

test("un clavier qui bloque une touche reçoit un conseil", async ({ page }) => {
  await preparer(page, { reglages: { welcomed: false } });
  await page.goto("/");
  const essais = [
    ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"], ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL", "KeyN"],
    ["Space", "KeyR", "KeyE", "KeyW", "KeyI"], ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL", "Quote"],
  ];
  for (const codes of essais) {
    await expect(page.locator(".consigne")).toContainText("garde-les");
    for (const c of codes) await page.keyboard.down(c);
    await expect(page.locator(".consigne")).not.toContainText("garde-les");
    for (const c of codes) await page.keyboard.up(c);
  }
  await expect(page.getByRole("heading", { name: "Ton clavier a une limite" })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("souffle automatique");
});
