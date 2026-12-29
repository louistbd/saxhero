/** Jouer de son vrai instrument, au micro. Un faux musicien souffle dans un faux micro ; tout le reste est vrai. */
import type { Page } from "@playwright/test";
import { wav } from "../../../src/audio/wav";
import type { SongSource } from "../../../src/core/notation";
import { RATE } from "../../../src/core/pulse";
import { band } from "../../../src/core/sound.fixture";
import type { Tune } from "../../../src/core/tune";
import type { SoloRun } from "../../../src/ui/soloRun";
import { bilan, expect, lancer, mains, noter, NOTES, ouvrir, phase, quitter, RECORDS, REGLAGES, test } from "../aides";
import { entendu, fauxMicro, gestes, jouerLeMorceau, jouerUnAir, jouerUnSol, REPONSE, repondreAuxClics } from "../musicien";

const ALTO = -9;
/** Un instrument déjà réglé : le micro s'ouvre au premier clic. Le trajet du son compte la réponse du musicien, et un peu de navigateur. */
const regle = (id: string) => ({ id, lag: REPONSE + 0.02, cents: 0 });
const lire = <T>(page: Page, cle: string): Promise<T> => page.evaluate((c) => JSON.parse(localStorage.getItem(c) ?? "{}"), cle);
async function prendre(page: Page, nom = "Avec ton sax"): Promise<void> {
  await page.getByRole("button", { name: nom }).click();
  await expect(page.locator(".vrai-instrument")).toBeVisible();
}

test("un sol tenu et huit notes suffisent pour régler son alto ; le morceau se joue, et ses records sont à part", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page);
  await page.getByRole("button", { name: "Avec ton sax" }).click();
  // Le navigateur ne demande rien avant que le joueur ne le décide.
  expect(await page.evaluate(() => window.musicien.demandes)).toBe(0);
  await page.getByRole("button", { name: "Ouvrir le micro" }).click();
  await expect(page.getByRole("heading", { name: "Joue un sol, et tiens-le." })).toBeVisible();
  await jouerUnSol(page, ALTO, 69);
  await expect(page.locator(".aide-pas")).toContainText("ce n'est pas un sol");
  await page.waitForTimeout(900);
  await jouerUnSol(page, ALTO);
  await expect(page.getByRole("heading", { name: "Saxophone alto, c'est noté !" })).toBeVisible();
  await repondreAuxClics(page, ALTO);
  await expect(page.getByRole("heading", { name: "Tout est prêt." })).toBeVisible({ timeout: 15_000 });
  const { real } = await lire<{ real: { sax: { id: string; lag: number; cents: number } } }>(page, REGLAGES);
  expect(real.sax.id).toBe("alto");
  expect(Math.abs(real.sax.cents)).toBeLessThan(4);
  expect(real.sax.lag).toBeGreaterThan(REPONSE - 0.02);
  expect(real.sax.lag).toBeLessThan(REPONSE + 0.12);

  await page.getByRole("button", { name: "Choisir un morceau" }).click();
  await lancer(page, "jouer");
  await jouerLeMorceau(page, { fausses: [3] });
  const { justesse, ratees, parfaites } = await bilan(page);
  const recit = await entendu(page);
  expect([justesse, ratees], recit).toEqual([90, 1]);
  expect(parfaites, recit).toBeGreaterThanOrEqual(NOTES - 3);
  await expect(page.locator(".comptes")).not.toContainText("Couacs");
  expect(Object.keys(await lire(page, RECORDS))).toEqual(["essai/micro"]);
});

for (const [instrument, id, bouton, transposition] of [["sax", "tenor", "Avec ton sax", -14], ["trompette", "trompette", "Avec ta trompette", -2]] as const) {
  test(`${id} : les mêmes notes à lire, et l'orchestre dans son ton`, async ({ page }) => {
    await fauxMicro(page);
    await ouvrir(page, { reglages: { instrument, trumpetWelcomed: true, real: { [instrument]: regle(id) } } });
    await prendre(page, bouton);
    await lancer(page, "jouer");
    await jouerLeMorceau(page);
    const joue = await page.evaluate(() => ({ ton: window.saxhero.app.player.transposition, accords: window.saxhero.run().timeline.score.song.chords }));
    // Le morceau commence par un fa écrit : un la♭ à l'alto, un mi♭ au ténor comme à la trompette.
    expect(joue).toEqual({ ton: transposition, accords: "Eb | Eb | F7 | Eb" });
    const { justesse, ratees } = await bilan(page);
    const recit = await entendu(page);
    noter(`micro, ${id} : ${recit}`);
    expect([justesse, ratees], recit).toEqual([100, 0]);
  });
}

test("au micro, l'orchestre n'attend pas : sans casque, il ferait entendre la note attendue", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { waits: true, real: { sax: regle("alto") } } });
  await prendre(page);
  await lancer(page, "entrainer");
  await expect(page.getByText("Vitesse", { exact: true })).toBeVisible();
  await expect(page.getByText("L'orchestre t'attend")).toBeHidden();
  expect(await page.evaluate(() => window.saxhero.run().options.mode)).toBe("entrainer");
  await quitter(page);
  await lancer(page, "apprendre");
  await page.getByRole("button", { name: /^Phrase 1 sur/ }).click();
  expect(await page.evaluate(() => { const { options, follower } = window.saxhero.run(); return [options.mode, follower]; })).toEqual(["apprendre", undefined]);
});

test("un micro refusé le dit, et se rouvre ; débranché en pleine partie aussi", async ({ page }) => {
  await fauxMicro(page, { refus: "NotAllowedError" });
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await page.getByRole("button", { name: "Avec ton sax" }).click();
  await expect(page.getByRole("heading", { name: "Le micro est bloqué." })).toBeVisible();
  await page.evaluate(() => { window.musicien.refus = undefined; });
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(page.getByRole("heading", { name: "Joue un sol, et tiens-le." })).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  // Quitté avant la fin du réglage : le micro ne reste pas ouvert.
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(0);

  await prendre(page);
  await lancer(page, "jouer");
  await expect.poll(() => phase(page)).toBe("joue");
  await page.evaluate(() => window.musicien.debrancher());
  await expect(page.getByRole("heading", { name: "Le micro s'est coupé." })).toBeVisible();
});

test("de retour au clavier, le micro se ferme et les touches jouent", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(1);
  // Au micro, le clavier ne joue pas.
  await page.keyboard.down("KeyS");
  expect((await mains(page)).cles).toEqual([]);
  await page.keyboard.up("KeyS");
  await page.getByRole("button", { name: "Au clavier" }).click();
  expect(await page.evaluate(() => window.musicien.ouverts())).toBe(0);
  await page.keyboard.down("KeyS");
  expect((await mains(page)).cles).toEqual(["g1"]);
  await page.keyboard.up("KeyS");
});

test("toujours en retard ? Un clic sur le bilan corrige le décalage", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  await lancer(page, "jouer");
  await jouerLeMorceau(page, { retard: 70 });
  const { ecart: retard } = await bilan(page);
  const premier = await entendu(page);
  noter(`micro, 70 ms de retard : ${premier}`);
  expect(retard, premier).toBeGreaterThan(40);
  await page.getByRole("button", { name: "Corriger ce décalage" }).click();
  await expect(page.locator(".conseil")).toContainText("Décalage corrigé");
  await page.getByRole("button", { name: "Rejouer" }).click();
  await jouerLeMorceau(page, { retard: 70 });
  const { ecart, parfaites } = await bilan(page);
  const ensuite = await entendu(page);
  noter(`micro, le même retard corrigé : ${ensuite}`);
  expect(Math.abs(ecart), ensuite).toBeLessThan(30);
  expect(parfaites, ensuite).toBeGreaterThanOrEqual(NOTES - 3);
});

test("la tablature et le jeu libre écoutent : la note, et si elle est juste", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  await page.getByRole("button", { name: "Tablature" }).click();
  await expect(page.locator(".cadran")).toBeVisible();
  await expect(page.locator(".clavier")).toHaveCount(0);
  await jouerUnSol(page, ALTO);
  await expect(page.locator(".poste .note-jouee")).toHaveText("sol : c'est la bonne note.");
  await page.waitForTimeout(1200);
  await jouerUnSol(page, ALTO, 69);
  await expect(page.locator(".poste .note-jouee")).toHaveText("Tu joues la grave.");
  await page.getByRole("button", { name: "Retour" }).click();
  await page.getByRole("button", { name: "Jeu libre" }).click();
  await expect(page.locator(".cadran")).toBeVisible();
  // Cinq notes : de quoi se réécouter. Un ordinateur encore occupé à ouvrir l'écran en perd ; le joueur, lui, continue de jouer.
  await expect(async () => {
    await page.evaluate((transposition) => {
      const de = window.saxhero.app.audio.clock() + 0.1;
      window.musicien.jouer([67, 69, 71, 72, 74].map((midi, i) => ({ midi: midi + transposition, de: de + i * 0.35, a: de + i * 0.35 + 0.3 })));
    }, ALTO);
    await expect(page.getByRole("button", { name: "Réécouter" })).toBeVisible({ timeout: 4000 });
  }).toPass({ timeout: 15_000 });
});

test("improviser avec son vrai saxophone : ses notes s'écrivent à leur place", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("alto") } } });
  await prendre(page);
  await lancer(page, "improviser");
  // Un temps du morceau d'essai dure 0,4 seconde. Hauteur, premier temps, durée en temps.
  const air = [[67, 1, 1], [71, 3, 2], [69, 6, 1], [78, 9, 2]] as const;
  await jouerLeMorceau(page, { air: air.map(([midi, a, duree], index) => ({ index, midi, start: a * 0.4, end: (a + duree) * 0.4 })) });
  await expect(page.locator(".etiquette .total")).toContainText(/^\d+notes?, dont/, { timeout: 25_000 });
  const ecrites = await page.evaluate(() => (window.saxhero.run() as unknown as SoloRun).page.score.notes.map((n) => `${n.midi}@${n.tick / 48}+${n.ticks / 48}`).join(" "));
  expect(ecrites, await gestes(page)).toBe("67@1+1 71@3+2 69@6+1 78@9+2");
});

test("un ténor écrit son air, puis change une note en la jouant", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("tenor") } } });
  await prendre(page);
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await page.getByLabel("Vitesse").fill("120");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  const air = [[67, 0, 1], [69, 1, 1], [71, 2, 2], [74, 4, 2], [72, 6, 1]] as const;
  await jouerUnAir(page, air, 120);
  await page.waitForTimeout(4200);
  await page.getByRole("button", { name: "J'ai fini" }).click();
  await expect(page.locator(".etabli")).toBeVisible();
  const notes = (): Promise<string> => page.evaluate(() => (JSON.parse(localStorage.getItem("saxhero.brouillon")!) as Tune).notes.map((n) => `${n.midi}@${n.tick / 48}+${n.ticks / 48}`).join(" "));
  expect(await notes()).toBe("67@0+1 69@1+1 71@2+2 74@4+2 72@6+1");

  // La note choisie s'entend ; la tenir ne change rien, en tenir une autre la remplace.
  const choisie = page.locator(".note-choisie");
  await page.keyboard.press("ArrowRight");
  await expect(choisie).toContainText("la");
  await page.waitForTimeout(1000);
  await jouerUnSol(page, -14, 76);
  await expect(choisie).toContainText("mi");
  expect(await notes()).toBe("67@0+1 76@1+1 71@2+2 74@4+2 72@6+1");
});

test("sur sa musique, un ténor lit ses notes, et l'air garde les bons sons", async ({ page }) => {
  await fauxMicro(page);
  await ouvrir(page, { reglages: { real: { sax: regle("tenor") } } });
  await prendre(page);
  await page.getByRole("button", { name: "Ta musique" }).click();
  const son = band({ bpm: 120, beats: 4, bars: 6, melody: [64, 67, 72, 71, 67, 69, 65, 69].map((midi, i) => ({ midi, tick: (4 + i) * 48, ticks: 44 })) });
  await page.locator(".depot input").setInputFiles({ name: "Rue du port.wav", mimeType: "audio/wav", buffer: Buffer.from(wav([son.left, son.right], RATE, 0.8)) });
  await expect(page.getByRole("heading", { name: "Ta partition" })).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: "Le jouer moi-même" }).click();
  // Un ré, puis un mi du ténor : un do et un ré réels, que l'alto écrit la et si.
  await jouerUnAir(page, [[74, 0, 2], [76, 2, 2]], 120);
  await page.waitForTimeout(2800);
  await page.getByRole("button", { name: "J'ai fini" }).click();
  await expect(page.locator(".note-choisie")).toContainText("ré");
  await page.getByRole("button", { name: "Garder" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  const { tune } = await page.evaluate(() => (JSON.parse(localStorage.getItem("saxhero.partitions")!) as SongSource[])[0]!);
  expect(tune!.notes.map((n) => n.midi)).toEqual([69, 71]);
  // Au jeu, il relit bien les notes qu'il a jouées.
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  expect(await page.evaluate(() => window.saxhero.run().timeline.notes.map((n) => n.midi))).toEqual([74, 76]);
});
