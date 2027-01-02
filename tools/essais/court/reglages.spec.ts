import type { Page } from "@playwright/test";
import { commencer, expect, lancer, mains, menu, ouvrir, preparer, REGLAGES, sonsPrets, test } from "../aides";

test("les réglages sont gardés après un rechargement", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: true } });
  await menu(page, "Réglages");
  await page.getByText("Souffle automatique").click();
  await page.getByText("Nom des notes").click();
  await page.getByLabel("Orchestre").fill("0.25");
  await page.getByRole("button", { name: "souffle N ou B" }).click();
  await expect(page.locator(".consigne")).toContainText("nouvelle touche pour : souffle");
  await page.keyboard.press("KeyV");
  await expect(page.getByRole("button", { name: "souffle V" })).toBeVisible();

  await page.reload();
  await commencer(page);
  await sonsPrets(page);
  await menu(page, "Jeu libre");
  await expect(page.locator(".indice")).toContainText("Souffle avec V");
  await page.getByRole("button", { name: "Retour" }).click();
  await menu(page, "Réglages");
  await expect(page.getByLabel("Nom des notes")).not.toBeChecked();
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

test("les crédits des sons se lisent dans le jeu", async ({ page }) => {
  await ouvrir(page);
  await menu(page, "Réglages");
  await page.getByRole("button", { name: "Crédits" }).click();
  await expect(page.locator(".credits")).toContainText("Jeffrey Learman");
  await expect(page.getByRole("link", { name: "CC BY 4.0" }).first()).toHaveAttribute("href", /creativecommons/);
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
});

test("une touche prise à une clé est signalée, puis remise d'origine", async ({ page }) => {
  await ouvrir(page);
  await menu(page, "Réglages");
  await page.getByRole("button", { name: "souffle N ou B" }).click();
  await page.keyboard.press("KeyS");
  await expect(page.locator(".consigne")).toContainText("Sans touche");
  await page.getByRole("button", { name: "Remettre les touches d'origine" }).click();
  await expect(page.getByRole("button", { name: "souffle N ou B" })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("Clique sur une ligne");
});

test("les touches enregistrées avant la nouvelle disposition sont remplacées", async ({ page }) => {
  await ouvrir(page, { reglages: { bindings: { octave: ["KeyC"], g1: ["KeyF"], g2: ["KeyD"], g3: ["KeyS"], souffle: ["Space"] } } });
  await menu(page, "Jeu libre");
  await page.keyboard.down("KeyS");
  await expect(page.locator(".note-jouee strong")).toHaveText("si");
  await page.keyboard.up("KeyS");
  await page.keyboard.down("KeyX");
  await expect(page.locator(".note-jouee strong")).toHaveText("si♭");
});

test("le joueur choisit les lettres QWERTY ou AZERTY, et son choix est gardé", async ({ page }) => {
  await ouvrir(page, { reglages: { layout: "qwerty" } });
  const touches = page.locator(".clavier .case b");
  await menu(page, "Jeu libre");
  await expect(touches.first()).toHaveText("Q");
  await page.getByRole("button", { name: "Passer en AZERTY" }).click();
  await expect(touches.first()).toHaveText("A");
  await page.reload();
  await commencer(page);
  await menu(page, "Jeu libre");
  await expect(touches.first()).toHaveText("A");
  await page.getByRole("button", { name: "Retour" }).click();
  await menu(page, "Réglages");
  await page.getByRole("button", { name: "QWERTY" }).click();
  await expect(page.getByRole("button", { name: "clé de do grave '" })).toBeVisible();
});

test("des réglages abîmés n'empêchent pas de jouer", async ({ page }) => {
  await preparer(page);
  await page.addInitScript((cle) => localStorage.setItem(cle, "{pas du json"), REGLAGES);
  await page.goto("/");
  await commencer(page);
  await expect(page.locator(".premiers-pas")).toBeVisible();
});

/** La première visite au sax, jusqu'aux quatre notes trouvées. */
async function quatreNotes(page: Page, vraisMorceaux = false): Promise<void> {
  await preparer(page, { vraisMorceaux, reglages: { welcomed: false } });
  await page.goto("/");
  await commencer(page);
  const consigne = page.locator(".pas h2");
  await expect(consigne).toHaveText("Quel instrument ?");
  await page.getByRole("button", { name: "Saxophone" }).click();
  await expect(consigne).toContainText("Appuie sur S");
  await page.keyboard.down("KeyS");
  await expect(consigne).toContainText("ajoute D");
  await page.keyboard.down("KeyD");
  await expect(consigne).toContainText("ajoute F");
  await page.keyboard.down("KeyF");
  await expect(consigne).toContainText("D tout seul");
  await page.keyboard.up("KeyS");
  await page.keyboard.up("KeyF");
  await expect(consigne).toContainText("Quatre notes");
  await page.keyboard.up("KeyD");
}

test("première visite : quatre notes sous les doigts, puis le premier morceau", async ({ page }) => {
  await quatreNotes(page);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu.jouer")).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await commencer(page);
  await expect(page.locator(".accueil")).toBeVisible();
});

test("après les quatre notes, on peut partir en tournée", async ({ page }) => {
  await quatreNotes(page, true);
  await page.getByRole("button", { name: "Partir en tournée" }).click();
  await expect(page.locator(".affiche h2")).toHaveAccessibleName("La Nouvelle-Orléans");
  // La visite est finie : elle ne recommence pas.
  await page.reload();
  await commencer(page);
  await expect(page.locator(".accueil")).toBeVisible();
});

test("à l'accueil, les flèches changent de morceau et Entrée le lance", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true });
  const titre = page.locator(".morceau.choisi b").first();
  const premier = await titre.innerText();
  await page.keyboard.press("ArrowDown");
  await expect(titre).not.toHaveText(premier);
  await expect(page.locator(".morceau-tete").nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowUp");
  await expect(titre).toHaveText(premier);
  await page.keyboard.press("Enter");
  await expect(page.locator(".jeu.jouer h1")).toHaveText(premier);
});

test("le test du clavier passe avec de vraies touches et mène à l'accueil", async ({ page }) => {
  await ouvrir(page);
  await menu(page, "Réglages");
  await page.getByRole("button", { name: "Tester le clavier" }).click();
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
  await menu(page, "Jeu libre");
  await expect(page.getByLabel("Souffle automatique")).not.toBeChecked();
});

test("un clavier qui bloque une touche reçoit un conseil", async ({ page }) => {
  await ouvrir(page);
  await menu(page, "Réglages");
  await page.getByRole("button", { name: "Tester le clavier" }).click();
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
  await expect(page.getByRole("heading", { name: "Ton clavier fera l'affaire" })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("souffle automatique");
});
