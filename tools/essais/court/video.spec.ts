/** « Garder la vidéo » : la partie en images et en son, dans un vrai fichier que tout le monde peut lire. */
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { wav } from "../../../src/audio/wav";
import { RATE } from "../../../src/core/pulse";
import { band } from "../../../src/core/sound.fixture";
import { bilan, expect, lancer, noter, ouvrir, phase, robot, test } from "../aides";

type Couleur = readonly [number, number, number];
interface Film { readonly largeur: number; readonly hauteur: number; readonly duree: number; readonly points: readonly Couleur[]; readonly son: { readonly duree: number; readonly premier: number; readonly fort: number } }
/** Relit un film dans une page vide : sa taille, sa durée, son son, et la couleur de quelques points, [instant, x, y]. */
async function relire(page: Page, chemin: string, points: readonly (readonly [number, number, number])[]): Promise<Film> {
  const lecteur = await page.context().newPage();
  const lu = await lecteur.evaluate(async ([octets, voulus]) => {
    const fichier = new Blob([Uint8Array.from(atob(octets), (c) => c.charCodeAt(0))], { type: "video/mp4" });
    const film = document.createElement("video");
    film.muted = true;
    film.src = URL.createObjectURL(fichier);
    // Le WebKit de Linux ne dessine que les vidéos qui sont dans la page.
    document.body.append(film);
    await new Promise((ok, non) => { film.onloadeddata = ok; film.onerror = () => non(new Error(`Film illisible : ${film.error?.message}`)); });
    const toile = document.createElement("canvas");
    [toile.width, toile.height] = [film.videoWidth, film.videoHeight];
    const ctx = toile.getContext("2d")!;
    const couleurs: [number, number, number][] = [];
    for (const [instant, x, y] of voulus) {
      film.currentTime = instant;
      await new Promise((ok) => { film.onseeked = ok; });
      ctx.drawImage(film, 0, 0);
      const [r, v, b] = ctx.getImageData(x, y, 1, 1).data;
      couleurs.push([r!, v!, b!]);
    }
    const son = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await fichier.arrayBuffer());
    const voie = son.getChannelData(0);
    return {
      largeur: film.videoWidth, hauteur: film.videoHeight, duree: film.duration, points: couleurs,
      son: { duree: son.duration, premier: voie.findIndex((x) => Math.abs(x) > 0.02) / son.sampleRate, fort: voie.reduce((m, x) => Math.max(m, Math.abs(x)), 0) },
    };
  }, [(await readFile(chemin)).toString("base64"), points] as const);
  await lecteur.close();
  noter(`film relu : ${lu.duree.toFixed(2)} s d'image, ${lu.son.duree.toFixed(2)} s de son, premier son à ${lu.son.premier.toFixed(3)} s`);
  return lu;
}
/** La compression change un peu les couleurs. */
const proche = (vue: Couleur, voulue: Couleur): boolean => vue.every((v, i) => Math.abs(v - voulue[i]!) < 24);
const VERT: Couleur = [0x22, 0xc4, 0x6e], PAPIER: Couleur = [0xff, 0xf6, 0xdf];
/** La touche S sur le pupitre, à côté de sa lettre. */
const TOUCHE_S = [794, 520] as const;
/** Un coin de la carte de fin, loin de ses textes. */
const CARTE = [630, 580] as const;

const garderLaVideo = (page: Page) => page.getByRole("button", { name: "Garder la vidéo" });
/** Ce navigateur sait-il faire une vidéo ? Sinon, le jeu n'en propose pas. */
const saitFilmer = (page: Page): Promise<boolean> => page.evaluate(async () => {
  const chemin = "/src/ui/film.ts";
  const { filmRecipe } = (await import(chemin)) as typeof import("../../../src/ui/film");
  const recette = await filmRecipe();
  if (recette) console.info(`Vidéo : ${recette.pictures.map((p) => p.codec).join(", ")} ; ${recette.sound.codec}`);
  return !!recette;
});
/** Clique, attend le fichier, et dit combien de temps il a fallu. */
async function filmer(page: Page): Promise<{ readonly nom: string; readonly chemin: string }> {
  const fichier = page.waitForEvent("download", { timeout: 90_000 });
  const depart = Date.now();
  await garderLaVideo(page).click();
  await expect(page.locator(".etiquette")).toContainText("Ta vidéo");
  const f = await fichier;
  const chemin = await f.path();
  noter(`vidéo : ${((await readFile(chemin)).length / 1e6).toFixed(1)} Mo en ${((Date.now() - depart) / 1000).toFixed(1)} s`);
  return { nom: f.suggestedFilename(), chemin };
}

test("Garder la vidéo donne un film de toute la partie : les notes, les touches, le son et le bilan", async ({ page }) => {
  test.slow();
  page.on("console", (m) => { if (m.text().startsWith("Vidéo :")) noter(m.text()); });
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page);
  const avant = await bilan(page);
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.getByRole("button", { name: "Garder le son" })).toBeVisible();
  if (!(await saitFilmer(page))) return void (await expect(garderLaVideo(page)).toBeHidden());

  const { nom, chemin } = await filmer(page);
  expect(nom).toBe("morceau-d-essai.mp4");
  const pret = page.locator(".etiquette");
  await expect(pret).toContainText("Ta vidéo est prête !");
  await expect(pret).toContainText("« morceau-d-essai.mp4 » est dans tes téléchargements : 0 min 13, ");
  // Le morceau commence à 0,3 s ; sa première note, un fa (S, D, F et J), dure de 1,9 à 2,3 s. La carte de fin arrive à 7,9 s.
  const film = await relire(page, chemin, [[1.2, ...TOUCHE_S], [2.1, ...TOUCHE_S], [7, ...CARTE], [9, ...CARTE], [12, ...CARTE]]);
  expect([film.largeur, film.hauteur]).toEqual([1280, 720]);
  expect(film.duree).toBeCloseTo(12.5, 0);
  expect(film.points.map((vue, i) => proche(vue, i < 2 ? VERT : PAPIER)), JSON.stringify(film.points)).toEqual([false, true, false, true, true]);
  // L'orchestre part avec l'image, et le son est aussi fort que dans « Garder le son ».
  expect(film.son.duree).toBeCloseTo(film.duree, 0);
  expect(film.son.premier).toBeGreaterThan(0.28);
  expect(film.son.premier).toBeLessThan(0.4);
  expect(film.son.fort).toBeGreaterThan(0.6);

  // Rien n'a bougé dans le jeu.
  await pret.getByRole("button", { name: "Revenir au bilan" }).click();
  expect(await bilan(page)).toEqual(avant);
});

test("on peut abandonner la vidéo : la réécoute reprend, et rien n'est enregistré", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page);
  await bilan(page);
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.getByRole("button", { name: "Garder le son" })).toBeVisible();
  if (!(await saitFilmer(page))) return void (await expect(garderLaVideo(page)).toBeHidden());
  let fichiers = 0;
  page.on("download", () => { fichiers++; });
  const panneau = page.locator(".etiquette");
  for (const abandonner of [() => panneau.getByRole("button", { name: "Annuler" }).click(), () => page.keyboard.press("Escape")]) {
    await garderLaVideo(page).click();
    await expect(panneau).toContainText("Ta vidéo");
    expect(await phase(page)).toBe("pause");
    await abandonner();
    await expect(panneau).toBeHidden();
    expect(await phase(page)).toBe("joue");
  }
  // La réécoute va jusqu'au bout, et le bilan revient comme d'habitude.
  await bilan(page);
  expect(fichiers).toBe(0);
});

test("sans de quoi compresser, le jeu ne propose pas de vidéo", async ({ page }) => {
  await page.addInitScript(() => { Object.assign(window, { VideoEncoder: undefined }); Reflect.deleteProperty(window, "VideoEncoder"); });
  await ouvrir(page);
  await lancer(page, "jouer");
  await robot(page);
  await bilan(page);
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.getByRole("button", { name: "Garder le son" })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(garderLaVideo(page)).toBeHidden();
});

test("un solo improvisé se garde aussi en vidéo", async ({ page }) => {
  test.slow();
  await ouvrir(page);
  await lancer(page, "improviser");
  await page.waitForFunction(() => window.saxhero.run().time > 0.3);
  await page.keyboard.down("KeyS");
  await page.waitForFunction(() => window.saxhero.run().time > 1.3);
  await page.keyboard.up("KeyS");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Terminer" }).click();
  const panneau = page.locator(".etiquette");
  await expect(panneau).toContainText("Ton solo");
  if (!(await saitFilmer(page))) return void (await expect(garderLaVideo(page)).toBeHidden());
  const { nom, chemin } = await filmer(page);
  expect(nom).toBe("morceau-d-essai-mon-solo.mp4");
  await expect(panneau).toContainText("Ta vidéo est prête !");
  const film = await relire(page, chemin, [[0.4, ...TOUCHE_S], [1.2, ...TOUCHE_S]]);
  // Une note, un si (la touche S), de 0,6 à 1,6 s du film.
  expect(film.points.map((vue) => proche(vue, VERT)), JSON.stringify(film.points)).toEqual([false, true]);
  await panneau.getByRole("button", { name: "Revenir au bilan" }).click();
  await expect(panneau).toContainText("Ton solo");
  await expect(panneau.getByRole("button", { name: "Garder le solo" })).toBeVisible();
});

test("sur sa propre chanson, la musique est dans la vidéo, et le jeu rappelle qu'on ne la publie pas sans en avoir le droit", async ({ page }) => {
  test.slow();
  const air = [64, 67, 72, 71, 67, 69, 65, 69, 71, 67, 74, 71].map((midi, i) => ({ midi, tick: (4 + i) * 48, ticks: 44 }));
  const { left, right } = band({ bpm: 120, beats: 4, bars: 4, melody: air });
  await ouvrir(page, { reglages: { previews: false } });
  await page.getByRole("button", { name: "Ta musique" }).click();
  await page.locator(".depot input").setInputFiles({ name: "Rue du port.wav", mimeType: "audio/wav", buffer: Buffer.from(wav([left, right], RATE, 0.8)) });
  await page.getByRole("button", { name: "Ajouter au jeu" }).click({ timeout: 40_000 });
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port");
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu.jouer")).toBeVisible();
  await robot(page);
  await bilan(page);
  await page.getByRole("button", { name: "Réécouter" }).click();
  await expect(page.getByRole("button", { name: "Garder le son" })).toBeVisible();
  if (!(await saitFilmer(page))) return void (await expect(garderLaVideo(page)).toBeHidden());
  const { nom, chemin } = await filmer(page);
  expect(nom).toBe("rue-du-port.mp4");
  await expect(page.locator(".etiquette")).toContainText("On y entend ta chanson : avant de la mettre en ligne, vérifie que tu en as le droit.");
  // L'air ne commence qu'au cinquième temps, deux secondes plus tard : ce premier son, c'est la chanson.
  const { son } = await relire(page, chemin, []);
  expect(son.premier).toBeGreaterThan(0.2);
  expect(son.premier).toBeLessThan(0.5);
});
