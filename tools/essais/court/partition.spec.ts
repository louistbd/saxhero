/** « Mes partitions » : un fichier MusicXML ou MIDI devient un morceau, qui reste là après rechargement. */
import type { Page } from "@playwright/test";
import { midiFile, tune } from "../../../src/core/midi.fixture";
import { expect, ouvrir, test } from "../aides";

const note = (step: string, octave: number, duration = 1): string => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>${duration}</duration></note>`;
const accord = (root: string, kind: string): string => `<harmony><root><root-step>${root}</root-step></root><kind>${kind}</kind></harmony>`;
/** Huit mesures à nous, en do : montée, descente, note tenue. */
const MESURES = [
  accord("C", "major-seventh") + note("C", 5) + note("D", 5) + note("E", 5) + note("G", 5), accord("A", "minor-seventh") + note("E", 5, 2) + note("C", 5, 2),
  accord("D", "minor-seventh") + note("D", 5) + note("E", 5) + note("F", 5) + note("A", 5), accord("G", "dominant") + note("G", 5, 4),
];
const partition = (titre: string): string => `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><work><work-title>${titre}</work-title></work>
<part-list><score-part id="P1"><part-name>Melody</part-name></score-part></part-list><part id="P1">${[...MESURES, ...MESURES].map((m, i) => `<measure number="${i + 1}">${i ? "" : "<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>"}${m}</measure>`).join("")}</part></score-partwise>`;
const deposer = (page: Page, name: string, contenu: string): Promise<void> => page.locator(".depot input").setInputFiles({ name, mimeType: "application/xml", buffer: Buffer.from(contenu) });

test("une partition déposée se règle, s'ajoute, se joue et se retire", async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole("button", { name: /^À moi/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await deposer(page, "essai.musicxml", partition("Rue du port"));

  // Le titre se modifie, espaces et lettres du sax compris.
  const titre = page.getByLabel("Titre");
  await expect(titre).toHaveValue("Rue du port");
  await titre.fill("");
  await titre.pressSequentially("Sax du quai");
  await expect(titre).toHaveValue("Sax du quai");
  // Une page photographiée pour sax alto garde ses notes telles quelles.
  await page.getByLabel("Écrite pour").selectOption({ label: "Sax alto, en mi♭" });
  await page.getByRole("button", { name: "Bossa" }).click();
  await expect(page.getByRole("button", { name: "Bossa" })).toHaveAttribute("aria-pressed", "true");
  // Huit mesures ne durent pas longtemps : le jeu propose de les rejouer. On en garde un tour.
  await expect(page.getByRole("button", { name: "4 fois" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".resume")).toContainText("35 mesures, 88 notes");
  await page.getByRole("button", { name: "1 fois" }).click();
  await expect(page.getByRole("button", { name: "4 fois" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".resume")).toContainText("11 mesures, 22 notes");
  await page.getByRole("button", { name: "Écouter" }).click();
  await expect(page.getByRole("button", { name: "Arrêter" })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();

  const [garde] = await page.evaluate(() => JSON.parse(localStorage.getItem("saxhero.partitions")!) as { fifths: number; melody: string; style: string }[]);
  expect([garde!.fifths, garde!.style, garde!.melody.split(" | ")[2]]).toEqual([0, "bossa", "C5:4 D5:4 E5:4 G5:4"]);
  const choisi = page.locator(".morceau.choisi .morceau-tete b");
  await expect(choisi).toHaveText("Sax du quai");
  await page.getByRole("button", { name: /^À moi/ }).click();
  await expect(page.locator(".morceau:visible")).toHaveCount(1);

  // Elle est toujours là après rechargement, et se joue.
  await page.reload();
  await page.locator(".ecran.titre").waitFor();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Sax du quai, facile" }).click();
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Quitter|Morceaux|Accueil/ }).click();

  await page.getByRole("button", { name: "Mes partitions" }).click();
  await page.getByRole("button", { name: "Retirer" }).click();
  await page.getByRole("button", { name: "Retirer pour de bon" }).click();
  await expect(page.getByText("Rien pour l'instant.")).toBeVisible();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".morceau")).toHaveCount(1);
});

test("une partition compressée (.mxl) s'ouvre et s'ajoute", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Mes partitions" }).click();
  // Une vraie archive : le navigateur doit savoir la décompresser.
  await page.locator(".depot input").setInputFiles("tools/essais/court/essai.mxl");
  await expect(page.getByLabel("Titre")).toHaveValue("Rue du port, compressée");
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Rue du port, compressée");
});

test("un fichier MIDI s'ouvre sans rien demander : l'air, les accords et l'orchestre se trouvent seuls", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Mes partitions" }).click();
  // Un air à nous, sa basse et ses accords, comme les écrirait un logiciel de musique.
  const air = "C5:4 E5:4 G5:4 E5:4 A5:2 G5:2 F5:4 E5:4 D5:4 G5:4 E5:1 ".repeat(2);
  const midi = midiFile({
    title: "Le Vieux Pont", bpm: 132, tracks: [
      { name: "Bass", program: 32, notes: tune("C2:2 G2:2 A2:2 E2:2 D2:2 G2:2 C2:2 G2:2 ".repeat(2)) },
      { name: "Trumpet", program: 56, notes: tune(air) }, { name: "Piano", program: 0, notes: ["E4:1 E4:1 F4:2 F4:2 E4:1 ", "G4:1 G4:1 A4:2 B4:2 G4:1 "].flatMap((voix) => tune(voix.repeat(2))) },
    ],
  });
  await page.locator(".depot input").setInputFiles({ name: "pont.mid", mimeType: "audio/midi", buffer: Buffer.from(midi) });
  await expect(page.locator(".consigne")).toHaveText("« pont.mid » est lu. Si ce n'est pas le bon air, change la partie à jouer.");
  await expect(page.getByLabel("Titre")).toHaveValue("Le Vieux Pont");
  await expect(page.getByLabel("Partie à jouer")).toHaveValue("Trumpet, 22 notes");
  // Les hauteurs sont celles qu'on entend : rien à préciser.
  await expect(page.getByLabel("Écrite pour")).toBeHidden();
  await page.getByRole("button", { name: "Swing" }).click();
  await page.getByRole("button", { name: "1 fois" }).click();
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Le Vieux Pont");
  const [garde] = await page.evaluate(() => JSON.parse(localStorage.getItem("saxhero.partitions")!) as { fifths: number; bpm: number; melody: string; chords: string }[]);
  expect([garde!.fifths, garde!.bpm, garde!.melody.split(" | ")[2]]).toEqual([3, 132, "A4:4 C#5:4 E5:4 C#5:4"]);
  expect(garde!.chords.split(" | ").slice(2, 6)).toEqual(["C", "Am7 Em7", "Dm7 G7", "C"]);
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
});

test("un autre fichier est refusé, avec la marche à suivre", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await deposer(page, "photo.pdf", "%PDF-1.7 …");
  await expect(page.locator(".consigne")).toHaveText(/C'est un PDF.*MuseScore/);
  await deposer(page, "vide.xml", "<html></html>");
  await expect(page.locator(".consigne")).toHaveText("Ce fichier n'est pas une partition MusicXML.");
  await deposer(page, "coupe.musicxml", partition("Coupée").slice(0, 700));
  await expect(page.locator(".consigne")).toHaveText(/Ce fichier est abîmé/);
});

test("sans fichier sous la main, l'exemple se règle, s'ajoute et se joue", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await page.getByRole("button", { name: "Essayer avec un exemple" }).click();
  await expect(page.getByRole("button", { name: "Bossa" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Funk" }).click();
  await page.getByRole("button", { name: "Ajouter au jeu" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Les Saints à la plage");
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
});
