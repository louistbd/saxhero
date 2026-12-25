/** « Créer » : un air joué au clavier devient un morceau, qu'on corrige, qu'on garde et qu'on partage. */
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import type { Tune } from "../../../src/core/tune";
import { expect, ouvrir, test } from "../aides";

/** Hauteur écrite, premier temps, durée en temps. */
type Jouee = readonly [midi: number, temps: number, duree: number];
const AIR: readonly Jouee[] = [[67, 0, 1], [69, 1, 1], [71, 2, 1], [72, 3, 1], [74, 4, 2], [71, 6, 1], [69, 7, 1], [67, 8, 0.5], [69, 8.5, 0.5], [71, 9, 1], [67, 10, 2]];
const ecrit = (air: readonly Jouee[]): string => air.map(([midi, temps, duree]) => `${midi}@${temps}+${duree}`).join(" ");

/** Note l'heure de chaque orchestre, pour jouer dessus. */
const suivre = (page: Page): Promise<void> => page.evaluate(() => {
  const { audio } = window.saxhero.app;
  const vrai = audio.startBand.bind(audio);
  audio.startBand = (demande) => { Object.assign(window, { orchestre: demande }); return vrai(demande); };
});
/** Joue l'air avec de vraies touches, à l'heure qu'on entend, un peu à côté comme des doigts humains. */
async function jouer(page: Page, air: readonly Jouee[], bpm: number): Promise<void> {
  await page.evaluate(async ([notes, tempo]) => {
    const doigtes = "/src/core/fingerings.ts";
    const { primaryFingering } = (await import(doigtes)) as typeof import("../../../src/core/fingerings");
    const { app } = window.saxhero;
    const suivi = window as unknown as { orchestre?: { startAt: number; countInBeats: number; part?: string } };
    const envoyer = (type: string, code: string, retard: number): void => {
      const e = new KeyboardEvent(type, { code, bubbles: true, cancelable: true });
      Object.defineProperty(e, "timeStamp", { value: performance.now() - retard * 1000 });
      dispatchEvent(e);
    };
    const touches = (midi: number): string[] => [...primaryFingering(midi)].map((cle) => app.settings.bindings[cle][0]!);
    const ecarts = [0.012, -0.02, 0.025, -0.01, 0.018, -0.024, 0.005];
    const gestes = notes.flatMap(([midi, temps, duree], i) => {
      const a = (temps * 60) / tempo + ecarts[i % ecarts.length]!;
      const suivante = notes[i + 1];
      const b = suivante && suivante[1] === temps + duree ? undefined : ((temps + duree) * 60) / tempo - 0.05;
      return [{ t: a, codes: touches(midi) }, ...(b === undefined ? [] : [{ t: b, codes: [] as string[] }])];
    });
    await new Promise<void>((fini) => {
      let poses: string[] = [];
      let zero: number | undefined;
      const minuterie = setInterval(() => {
        if (zero === undefined && suivi.orchestre?.part === "drums" && suivi.orchestre.countInBeats > 0) zero = suivi.orchestre.startAt;
        if (zero === undefined) return;
        const t = app.audio.heard() - zero;
        while (gestes[0] && t >= gestes[0].t) {
          const { codes, t: voulu } = gestes.shift()!;
          for (const c of poses) if (!codes.includes(c)) envoyer("keyup", c, t - voulu);
          for (const c of codes) if (!poses.includes(c)) envoyer("keydown", c, t - voulu);
          poses = codes;
        }
        if (gestes.length === 0) { clearInterval(minuterie); delete suivi.orchestre; fini(); }
      }, 4);
    });
  }, [air, bpm] as const);
}
const brouillon = (page: Page): Promise<string> => page.evaluate(() =>
  (JSON.parse(localStorage.getItem("saxhero.brouillon") ?? '{"notes":[]}') as Tune).notes.map((n) => `${n.midi}@${n.tick / 48}+${n.ticks / 48}`).join(" "));
async function enregistrer(page: Page, bpm: number): Promise<void> {
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await page.getByLabel("Vitesse").fill(String(bpm));
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.locator(".jeu.creer")).toBeVisible();
}

test("un air joué au clavier est écrit, se corrige, se garde, se partage et se rouvre", async ({ page }) => {
  await ouvrir(page);
  await suivre(page);
  await enregistrer(page, 160);
  // Rien de joué : rien à garder.
  await page.keyboard.press("Enter");
  await expect(page.locator(".atelier")).toContainText("Tu n'as encore rien joué");
  await jouer(page, AIR, 160);
  await page.keyboard.press("Enter");
  await expect(page.locator(".etabli")).toBeVisible();
  expect(await brouillon(page)).toBe(ecrit(AIR));

  // Les flèches choisissent et changent une note ; la jouer au sax marche aussi. On peut toujours revenir en arrière.
  const choisie = page.locator(".note-choisie");
  await expect(choisie).toContainText("solune noire");
  for (const touche of ["ArrowRight", "ArrowRight", "ArrowUp"]) await page.keyboard.press(touche);
  await expect(choisie).toContainText("do");
  await page.keyboard.down("KeyS");
  await expect(choisie).toContainText("si");
  await page.keyboard.up("KeyS");
  expect(await brouillon(page)).toBe(ecrit(AIR));
  await page.getByRole("button", { name: "Plus longue d'une croche" }).click();
  await expect(choisie).toContainText("une noire pointée");
  await page.keyboard.press("Delete");
  await expect.poll(() => brouillon(page)).toBe(ecrit([[67, 0, 1], [69, 1, 2.5], [72, 3.5, 0.5], ...AIR.slice(4)]));
  await page.getByRole("button", { name: "Annuler" }).click();
  await page.keyboard.press("Control+KeyZ");
  await expect.poll(() => brouillon(page)).toBe(ecrit([...AIR.slice(0, 2), [72, 2, 1], ...AIR.slice(3)]).replace("72@2+1", "71@2+1"));

  // On écoute avec l'orchestre : la note choisie suit la musique.
  await page.getByRole("button", { name: "Écouter" }).click();
  await expect(page.getByRole("button", { name: "Arrêter" })).toBeVisible();
  await expect(page.locator(".titre-jeu")).toContainText("note 5 sur 11");
  await page.getByRole("button", { name: "Arrêter" }).click();

  // Le titre s'écrit normalement, lettres du sax comprises.
  await page.getByLabel("Titre").fill("");
  await page.getByLabel("Titre").pressSequentially("Sax du quai");
  await page.getByRole("button", { name: "Garder" }).click();
  await expect(page.locator(".morceau.choisi .morceau-tete b")).toHaveText("Sax du quai");
  await page.reload();
  await page.locator(".ecran.titre").waitFor();
  await page.keyboard.press("Space");

  // Retouché : la nouvelle version prend la place de l'ancienne.
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await page.getByRole("button", { name: "Retoucher" }).click();
  await page.keyboard.press("ArrowUp");
  await expect(choisie).toContainText("la♭");
  await page.getByRole("button", { name: "Garder" }).click();
  await page.getByRole("button", { name: "Mes partitions" }).click();
  await expect(page.locator(".partitions .ligne")).toHaveCount(1);

  // Partagé, retiré, puis rouvert comme chez un ami.
  const attente = page.waitForEvent("download");
  await page.getByRole("button", { name: "Partager" }).click();
  const fichier = await attente;
  expect(fichier.suggestedFilename()).toBe("sax-du-quai.saxhero");
  const contenu = await readFile(await fichier.path());
  await page.getByRole("button", { name: "Retirer" }).click();
  await page.getByRole("button", { name: "Retirer pour de bon" }).click();
  const depot = page.locator(".depot input");
  await depot.setInputFiles({ name: "abime.saxhero", mimeType: "application/json", buffer: contenu.subarray(0, 60) });
  await expect(page.locator(".consigne")).toContainText("abîmé");
  await depot.setInputFiles({ name: "sax-du-quai.saxhero", mimeType: "application/json", buffer: contenu });
  await expect(page.locator(".titre-jeu h1")).toHaveText("Sax du quai");
  await expect(page.locator(".titre-jeu")).toContainText("note 1 sur 11");
  await expect(choisie).toContainText("la♭");
  await page.getByRole("button", { name: "Garder" }).click();
  await page.locator(".morceau.choisi .mode.jouer").click();
  await expect(page.locator(".jeu.jouer .titre-jeu h1")).toHaveText("Sax du quai");
});

test("on rejoue une partie sans perdre le reste, et un air pas fini attend le joueur", async ({ page }) => {
  await ouvrir(page);
  await suivre(page);
  await enregistrer(page, 200);
  await jouer(page, AIR, 200);
  await page.keyboard.press("Enter");
  await expect(page.locator(".etabli")).toBeVisible();
  // On clique sur une note de la page, puis on revient au début avec les flèches.
  const titre = page.locator(".titre-jeu");
  await expect(async () => {
    await page.mouse.click(page.viewportSize()!.width * 0.98, 250);
    await expect(titre).not.toContainText("note 1 sur 11", { timeout: 400 });
  }).toPass();
  for (let i = 0; i < 11; i++) await page.keyboard.press("ArrowLeft");
  await expect(titre).toContainText("note 1 sur 11");
  // La deuxième mesure est reprise : la première et la troisième restent.
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Rejouer à partir d'ici" }).click();
  await expect(titre).toContainText("mesure 2");
  await jouer(page, [[76, 0, 2], [74, 2, 2]], 200);
  await page.getByRole("button", { name: "J'ai fini" }).click();
  await expect(page.locator(".etabli")).toBeVisible();
  const repris = ecrit([...AIR.slice(0, 4), [76, 4, 2], [74, 6, 2], ...AIR.slice(7)]);
  expect(await brouillon(page)).toBe(repris);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect.poll(() => brouillon(page)).toBe(ecrit(AIR));

  await page.reload();
  await page.locator(".ecran.titre").waitFor();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await page.getByRole("button", { name: "Reprendre « Mon morceau »" }).click();
  await expect(page.locator(".titre-jeu")).toContainText("note 1 sur 11");
});
