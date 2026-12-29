import type { Page } from "@playwright/test";
import type { Key } from "../../../src/core/keys";
import { commencer, expect, lancer, ouvrir, test } from "../aides";

const PROGRES = "saxhero.apprentissage";

/** Un élève au clavier : pose des clés, ou joue juste, étape après étape, en attendant l'heure quand l'orchestre joue. */
async function eleve(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const doigtes = "/src/core/fingerings.ts";
    const { primaryFingering } = (await import(doigtes)) as typeof import("../../../src/core/fingerings");
    const { app, run } = window.saxhero;
    const touches = app.settings.bindings;
    const envoyer = (type: string, code: string): void => void dispatchEvent(new KeyboardEvent(type, { code, cancelable: true }));
    let poses = new Set<string>();
    const poser = (cles: readonly Key[]): void => {
      const voulues = new Set(cles.map((k) => touches[k][0]!));
      for (const c of poses) if (!voulues.has(c)) envoyer("keyup", c);
      for (const c of voulues) if (!poses.has(c)) envoyer("keydown", c);
      poses = voulues;
    };
    const voulu = (): Key[] => [...primaryFingering(run().timeline.notes[run().next]!.midi)];
    let minuterie = 0;
    window.eleve = {
      poser, voulu,
      arreter: () => clearInterval(minuterie),
      jouer() {
        let partie: unknown;
        let vue = -1;
        clearInterval(minuterie);
        minuterie = window.setInterval(() => {
          const r = run();
          if (r !== partie) { partie = r; vue = -1; }
          const note = r.timeline.notes[r.next];
          if (r.phase !== "joue" || !note || r.next === vue) return;
          if (r.options.mode !== "apprendre" && r.time < note.start - 0.01) return;
          vue = r.next;
          poser(voulu());
          if (!app.settings.autoBreath) { envoyer("keyup", "KeyN"); envoyer("keydown", "KeyN"); }
        }, 10);
      },
    };
  });
}
declare global {
  interface Window {
    eleve: { poser(cles: readonly Key[]): void; voulu(): Key[]; jouer(): void; arreter(): void };
    /** Noms des étapes vues. */
    etapes: string[];
    /** L'heure de chaque son lancé. */
    lances: number[];
  }
}

for (const autoBreath of [true, false])
  test(`Apprendre : des premières notes au passage enchaîné (${autoBreath ? "souffle automatique" : "vrai souffle"})`, async ({ page }) => {
    test.setTimeout(120_000);
    await ouvrir(page, { reglages: { autoBreath } });
    await lancer(page, "apprendre");
    await expect(page.locator(".etape-nom")).toHaveText("Notes nouvelles : fa, la");
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => window.saxhero.run().next)).toBe(0);
    await eleve(page);
    // Le robot finit une phrase en moins d'une seconde : on note les étapes au passage, plutôt que de les guetter.
    await page.evaluate(() => {
      const lire = (): string => document.querySelector(".etape-nom")?.textContent ?? "";
      window.etapes = [lire()];
      new MutationObserver(() => {
        const nom = lire();
        if (nom && nom !== window.etapes.at(-1)) window.etapes.push(nom);
      }).observe(document, { subtree: true, childList: true, characterData: true });
      window.eleve.jouer();
    });
    await expect(page.getByRole("heading", { name: "Ça s'enchaîne" })).toBeVisible({ timeout: 90_000 });
    expect(await page.evaluate(() => window.etapes)).toEqual([
      "Notes nouvelles : fa, la", "Notes nouvelles : si♭, sol", "Phrase 1 sur 2",
      "Notes nouvelles : do, do♯, ré", "Phrase 2 sur 2", "Tout enchaîner, au ralenti",
    ]);
    await page.getByRole("button", { name: "Continuer" }).click();
    await expect(page.getByRole("heading", { name: "Tu connais le morceau" })).toBeVisible();
  });

test("Apprendre dit quel doigt manque et lequel est en trop, puis demande le souffle", async ({ page }) => {
  await ouvrir(page, { reglages: { autoBreath: false } });
  await lancer(page, "apprendre");
  await eleve(page);
  const conseil = page.locator(".conseil");
  await page.evaluate(() => window.eleve.poser(["g1", "g2", "g3"]));
  await expect(conseil).toHaveText("Il manque J. ");
  await page.evaluate(() => window.eleve.poser(["g1", "g2", "g3", "d1", "d2"]));
  await expect(conseil).toHaveText("En trop : K.");
  await page.evaluate(() => window.eleve.poser(["g1", "g2", "g3", "d1"]));
  await expect(conseil).toHaveText("Bons doigts. Souffle avec N.");
});

test("Apprendre conseille même si un doigt bouge juste après une note réussie", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "apprendre");
  await eleve(page);
  // Les deux gestes tombent entre deux images : le second compte pour la note suivante.
  await page.evaluate(() => { window.eleve.poser(window.eleve.voulu()); window.eleve.poser(["cleMib"]); });
  await expect(page.locator(".conseil")).not.toBeEmpty();
});

test("Apprendre conseille même si les doigts se posent avant la première image", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "apprendre");
  await eleve(page);
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>(".parcours .perle")!.click(); // recommence l'étape
    window.eleve.poser(["cleMib"]);
  });
  await expect(page.locator(".conseil")).not.toBeEmpty();
});

test("Apprendre : de mémoire, les doigts reviennent si on hésite, et une étape hésitante est à refaire", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "apprendre");
  await eleve(page);
  // Trois hésitations sur la première étape.
  for (let i = 0; i < 3; i++) {
    const avant = await page.evaluate(() => window.saxhero.run().next);
    await page.evaluate(() => window.eleve.poser(["cleMib"]));
    await expect(page.locator(".conseil")).not.toBeEmpty();
    await page.evaluate(() => window.eleve.poser(window.eleve.voulu()));
    await expect.poll(() => page.evaluate(() => window.saxhero.run().next)).toBeGreaterThan(avant);
  }
  await page.evaluate(() => window.eleve.jouer());
  await expect(page.locator(".doigte")).toContainText("De mémoire");
  await page.evaluate(() => window.eleve.arreter());
  await expect(page.locator(".doigte")).toContainText("Main gauche", { timeout: 6000 });
  await page.evaluate(() => window.eleve.jouer());
  await expect(page.getByRole("heading", { name: "Encore une fois ?" })).toBeVisible();
  await page.getByRole("button", { name: "Refaire" }).click();
  await expect(page.locator(".etape-nom")).toHaveText("Notes nouvelles : si♭, sol", { timeout: 15_000 });
});

test("Apprendre reprend à la première étape non réussie", async ({ page }) => {
  await ouvrir(page);
  await lancer(page, "apprendre");
  await eleve(page);
  await page.evaluate(() => window.eleve.jouer());
  await expect(page.locator(".etape-nom")).toHaveText("Notes nouvelles : si♭, sol", { timeout: 15_000 });
  expect(await page.evaluate((cle) => localStorage.getItem(cle), PROGRES)).toContain("notes:65-69");
  await page.reload();
  await commencer(page);
  await lancer(page, "apprendre");
  await expect(page.locator(".etape-nom")).toHaveText("Notes nouvelles : si♭, sol");
});

/** Commence la première phrase, et note les notes que lance l'orchestre. */
async function phrase(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.lances = [];
    const lancer = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.lances.push(args[0] ?? 0);
      return lancer.apply(this, args);
    };
  });
  await page.getByRole("button", { name: /^Phrase 1 sur/ }).click();
  await eleve(page);
}

test("Dans une phrase, l'orchestre joue avec l'élève, puis l'attend", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true });
  await lancer(page, "apprendre", "When the Saints Go Marching In");
  await phrase(page);
  await expect(page.locator(".conseil")).toHaveText("L'orchestre joue avec toi, et t'attend. Pars quand tu veux.");
  const lances = (): Promise<number> => page.evaluate(() => window.lances.length);
  await page.waitForTimeout(700);
  const avant = await lances();
  // Une note juste : le sax du joueur, et tout l'orchestre avec lui.
  await page.evaluate(() => window.eleve.poser(window.eleve.voulu()));
  await expect.poll(lances).toBeGreaterThan(avant + 3);
  await expect(page.locator(".conseil")).toBeEmpty();
  // La suivante arrive sous la barre, et tout s'arrête là : plus un son de l'orchestre, plus un mouvement.
  const { note, instant } = await page.evaluate(() => ({ note: window.saxhero.run().next, instant: window.saxhero.run().timeline.notes[window.saxhero.run().next]!.start }));
  expect(note).toBe(1);
  await expect.poll(() => page.evaluate(() => window.saxhero.run().time)).toBeCloseTo(instant, 2);
  const attend = await lances();
  await page.waitForTimeout(1500);
  expect(await lances()).toBe(attend);
  expect(await page.evaluate(() => window.saxhero.run().next)).toBe(1);
  // Et ça repart.
  await page.evaluate(() => window.eleve.poser(window.eleve.voulu()));
  await expect.poll(lances).toBeGreaterThan(attend);
});

test("La note qu'on tient avec l'orchestre reste affichée, sans reproche", async ({ page }) => {
  await ouvrir(page, { vraisMorceaux: true });
  await lancer(page, "apprendre", "When the Saints Go Marching In");
  await phrase(page);
  // Fa, la, si bémol, puis le do de quatre temps.
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.eleve.poser(window.eleve.voulu()));
    await expect.poll(() => page.evaluate(() => window.saxhero.run().next)).toBeGreaterThan(i);
    await page.waitForTimeout(650);
  }
  await expect(page.locator(".lecon-note strong")).toHaveText("do");
  expect(await page.evaluate(() => window.saxhero.run().right)).toBe(true);
  await expect(page.locator(".conseil")).toBeEmpty();
});

test("La fiche à relire montre les 33 notes, et rend sa couleur au jeu en partant", async ({ page }) => {
  await ouvrir(page);
  await page.getByRole("button", { name: "Tablature" }).click();
  await page.getByRole("button", { name: "Fiche à relire" }).click();
  await expect(page.locator(".relecture-note")).toHaveCount(33);
  await expect(page.locator("body"), "du papier blanc, pour lire l'encre noire").toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.locator(".relecture-note").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".relecture-note").last()).toBeInViewport();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(page.locator(".tablature")).toBeVisible();
  await expect(page.locator("body")).not.toHaveClass(/papier/);
});

test("Apprendre tient sur un petit écran avec chaque vrai morceau", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await ouvrir(page, { vraisMorceaux: true });
  const titres = await page.locator(".morceau-tete b").allInnerTexts();
  for (const [i, titre] of [titres[0]!, titres[titres.length >> 1]!, titres.at(-1)!].entries()) {
    await lancer(page, "apprendre", titre);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), titre).toBeLessThanOrEqual(0);
    expect((await page.locator("canvas").last().boundingBox())!.height).toBeGreaterThan(150);
    await page.screenshot({ path: `captures/apprendre-petit-${i}.png` });
    await page.getByRole("button", { name: "Quitter" }).click();
  }
});
