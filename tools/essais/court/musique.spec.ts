/** « Ta musique » : un fichier son devient un morceau à jouer par-dessus, gardé dans ce navigateur et nulle part ailleurs. */
import type { Page } from "@playwright/test";
import { wav } from "../../../src/audio/wav";
import type { SongSource } from "../../../src/core/notation";
import { RATE } from "../../../src/core/pulse";
import { band } from "../../../src/core/sound.fixture";
import type { SoloRun } from "../../../src/ui/soloRun";
import { bilan, expect, ouvrir, robot, test } from "../aides";

/** Huit mesures à nous, à 120 : le petit orchestre des tests, et un air en hauteurs réelles. */
const AIR = [64, 67, 72, 71, 67, 69, 65, 69, 71, 67, 74, 71, 72, 67, 64, 67, 72].map((midi, i) => ({ midi, tick: (4 + i) * 48, ticks: 44 }));
const son = band({ bpm: 120, beats: 4, bars: 6, melody: AIR });
const FICHIER = { name: "Rue du port (Official Video).wav", mimeType: "audio/wav", buffer: Buffer.from(wav([son.left, son.right], RATE, 0.8)) };

const deposer = (page: Page): Promise<void> => page.locator(".depot input").setInputFiles(FICHIER);
async function ecouter(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Ta musique" }).click();
  await deposer(page);
  await expect(page.getByRole("heading", { name: "Ta partition" })).toBeVisible({ timeout: 40_000 });
}
/** Ce qui est rangé dans le navigateur : la taille de chaque fichier. */
const rangees = (page: Page): Promise<number[]> => page.evaluate(() => new Promise<number[]>((ok, non) => {
  const demande = indexedDB.open("saxhero", 1);
  demande.onerror = () => non(demande.error);
  demande.onsuccess = () => {
    const tout = demande.result.transaction("musiques").objectStore("musiques").getAll() as IDBRequest<ArrayBuffer[]>;
    tout.onsuccess = () => { demande.result.close(); ok(tout.result.map((b) => b.byteLength)); };
  };
}));
const garde = (page: Page): Promise<SongSource> => page.evaluate(() => (JSON.parse(localStorage.getItem("saxhero.partitions")!) as SongSource[])[0]!);
const retour = async (page: Page): Promise<void> => {
  await page.reload();
  await page.locator(".ecran.titre").waitFor();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: /^À moi/ }).click();
};

test("une chanson déposée s'écoute, s'écrit, se joue, et reste là après rechargement", async ({ page }) => {
  await ouvrir(page);
  await ecouter(page);
  await expect(page.getByLabel("Titre")).toHaveValue("Rue du port");
  await expect(page.getByRole("button", { name: /= 120$/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "4 temps", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Toutes" }).click();
  await expect(page.locator(".resume")).toContainText("17 notes");
  await page.getByRole("button", { name: "Écouter" }).click();
  await expect(page.getByRole("button", { name: "Arrêter" })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  await expect(page.locator(".morceau.choisi .mode.improviser")).toBeVisible();

  // Le morceau n'emporte que les temps et les notes ; le son est rangé à part, entier.
  const { recording, tune } = await garde(page);
  expect(tune!.notes.map((n) => n.midi - 9)).toEqual(AIR.map((n) => n.midi));
  expect(recording!.beats.slice(1).every((b, i) => Math.abs(b - recording!.beats[i]! - 0.5) < 0.03)).toBe(true);
  expect(await rangees(page)).toEqual([FICHIER.buffer.length]);
  // Do, fa, sol, do, do, fa : ce que joue le petit orchestre, puis une mesure de silence.
  expect((await garde(page)).chords.replaceAll("7", "")).toBe("C | F | G | C | C | F | F");

  // Une autre visite : le robot joue à l'heure de la musique, et tout tombe juste.
  await retour(page);
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  expect(await page.evaluate(() => window.saxhero.app.audio.music === window.saxhero.run().timeline.score.song.recording!.id)).toBe(true);
  await robot(page);
  const { justesse, ratees } = await bilan(page, 40_000);
  expect([justesse, ratees]).toEqual([100, 0]);
});

test("sur sa musique aussi : en duo, un solo qui s'invente et se garde, et les accords sur la feuille", async ({ page }) => {
  await ouvrir(page, { reglages: { previews: false } });
  await ecouter(page);
  await expect(page.locator(".resume")).toContainText("et les accords pour improviser");
  await page.getByRole("button", { name: "Toutes" }).click();
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();

  // La chanson garde son air : aucun autre musicien ne vient.
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  await page.keyboard.press("d");
  await expect(page.getByLabel("En duo")).toBeChecked();
  await expect(page.locator(".quoi p")).toHaveText("Ta musique garde l'air, et toi la deuxième voix.");
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".titre-jeu p")).toHaveText(/^Jouer en duo, /);
  const { song, notes } = await page.evaluate(() => { const { song, notes } = window.saxhero.run().timeline.score; return { song, notes: notes.map((n) => n.midi) }; });
  expect(song.lead!.voice).toBeUndefined();
  expect(notes).toHaveLength(AIR.length);
  expect(notes.map((midi, i) => Math.abs(midi - 9 - AIR[i]!.midi)).every((ecart) => ecart >= 3 && ecart <= 16)).toBe(true);
  await robot(page);
  expect(await bilan(page, 40_000)).toMatchObject({ justesse: 100, ratees: 0, couacs: 0 });
  await page.evaluate(() => window.arreterRobot());
  await page.getByRole("button", { name: "Autre morceau" }).click();

  // Un solo : l'accord du moment, ce qu'on joue, puis le solo posé sur la même musique.
  await page.locator(".morceau.choisi .mode.improviser").click();
  await expect(page.locator(".jeu.improviser")).toBeVisible();
  const solo = (): Promise<{ accord: string; notes: number[] }> => page.evaluate(() => {
    const run = window.saxhero.run() as unknown as SoloRun;
    return { accord: run.harmony.name, notes: run.page.score.notes.map((n) => n.midi) };
  });
  await page.waitForFunction(() => window.saxhero.run().time > 2.2, undefined, { polling: 10, timeout: 20_000 });
  expect((await solo()).accord).toBe("ré");
  await page.keyboard.press("KeyS", { delay: 400 });
  await expect.poll(async () => (await solo()).notes).toEqual([71]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Terminer" }).click();
  await page.locator(".etiquette").getByRole("button", { name: "Garder le solo" }).click();
  await expect(page.locator(".etiquette")).toContainText("« Rue du port, mon solo » est maintenant dans « Mes partitions ».");
  await page.locator(".etiquette").getByRole("button", { name: "Jouer ce solo" }).click();
  await expect(page.locator(".jeu.jouer h1")).toHaveText("Rue du port, mon solo");
  expect(await page.evaluate(() => { const { song, notes } = window.saxhero.run().timeline.score; return [notes.map((n) => n.midi), window.saxhero.app.audio.music === song.recording!.id]; })).toEqual([[71], true]);
  await page.keyboard.press("Escape");
  await page.locator(".etiquette").getByRole("button", { name: "Quitter" }).click();

  await page.getByRole("button", { name: "Imprimer la partition" }).click();
  await expect(page.getByLabel("Accords")).toBeChecked();
});

test("une musique perdue se redemande ; un autre fichier est refusé", async ({ page }) => {
  await ouvrir(page);
  await ecouter(page);
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  await page.evaluate(() => new Promise<void>((ok) => {
    const demande = indexedDB.open("saxhero", 1);
    demande.onsuccess = () => {
      const vider = demande.result.transaction("musiques", "readwrite");
      vider.objectStore("musiques").clear();
      vider.oncomplete = () => { demande.result.close(); ok(); };
    };
  }));
  await retour(page);
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.getByRole("heading", { name: "Il me faut ta musique" })).toBeVisible();
  await page.locator(".depot input").setInputFiles({ ...FICHIER, buffer: Buffer.from(wav([son.left.slice(0, 90_000)], RATE, 0.8)) });
  await expect(page.locator(".consigne")).toContainText("n'est pas le fichier d'origine");
  await deposer(page);
  await expect(page.locator(".jeu.jouer")).toBeVisible();

  // Retirer le morceau jette aussi sa musique.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Quitter|Morceaux|Accueil/ }).click();
  await page.getByRole("button", { name: "Ta musique" }).click();
  await page.getByRole("button", { name: "Retirer" }).click();
  await page.getByRole("button", { name: "Retirer pour de bon" }).click();
  await expect(page.getByText("Rien pour l'instant.")).toBeVisible();
  await expect.poll(() => rangees(page)).toEqual([]);
});

test("le joueur enregistre son propre air sur sa musique, et un fichier illisible le dit", async ({ page }) => {
  await ouvrir(page);
  // Un son déposé dans « Mes partitions » arrive au bon endroit.
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await page.locator(".depot input").setInputFiles({ name: "abîmé.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("rien de bon") });
  await expect(page.getByRole("heading", { name: "Ta musique", exact: true })).toBeVisible();
  await expect(page.locator(".consigne")).toContainText("Ton navigateur ne sait pas lire ce fichier");
  await deposer(page);
  await expect(page.getByRole("heading", { name: "Ta partition" })).toBeVisible({ timeout: 40_000 });

  await page.getByRole("button", { name: "Le jouer moi-même" }).click();
  // Un chiffre du décompte ne dure qu'une demi-seconde : on regarde à chaque image.
  const chiffre = (c: string): Promise<unknown> => page.waitForFunction((c) => document.querySelector(".decompte")?.textContent === c, c);
  await chiffre("1");
  // Une levée : la première note vient avant la musique.
  await page.keyboard.press("KeyX", { delay: 250 });
  await chiffre("");
  for (const touche of ["KeyS", "KeyD"]) await page.keyboard.press(touche, { delay: 450 });
  await page.getByRole("button", { name: "J'ai fini" }).click();
  await expect(page.getByLabel("Titre")).toHaveValue("Rue du port");
  await expect(page.locator(".titre-jeu")).toContainText("Mesure 1 sur");
  await page.getByRole("button", { name: "Garder" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  const { tune, credit, recording } = await garde(page);
  expect([credit, tune!.recording!.file, tune!.notes.map((n) => n.midi)]).toEqual(["Sur ta musique", FICHIER.name, [70, 71, 72]]);
  expect(tune!.notes[0]!.tick).toBeLessThan(0);
  expect(recording!.beats[4]! - tune!.recording!.beats[0]!, "une mesure de plus, devant").toBeCloseTo(0, 3);
});
