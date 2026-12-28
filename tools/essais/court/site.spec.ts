/** Le site construit, tel qu'il sera en ligne : il démarre, joue du son et reste léger. */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "@playwright/test";
import { SONGS } from "../../../src/songs";
import { commencer, expect, noter, REGLAGES, sonsPrets, test } from "../aides";

/** Essaie de parler à un autre site et de glisser un script : le navigateur doit tout refuser. Ses plaintes sont voulues, on les efface. */
async function enfermee(page: Page, erreurs: string[]): Promise<void> {
  expect(erreurs, "une vraie partie ne demande rien d'interdit").toEqual([]);
  const refus = await page.evaluate(async () => {
    const vus = new Set<string>();
    /** Un cadre suit la règle générale : certains navigateurs donnent son nom à elle. */
    const cadres = /^(frame|child|default)-src$/;
    const manque = (): string[] => [...["connect-src", "img-src"].filter((regle) => !vus.has(regle)), ...([...vus].some((regle) => cadres.test(regle)) ? [] : ["frame-src"])];
    document.addEventListener("securitypolicyviolation", (e) => vus.add(e.effectiveDirective));
    await fetch("https://ailleurs.invalid/", { method: "POST", body: "secret", mode: "no-cors" }).catch(() => {});
    navigator.sendBeacon("https://ailleurs.invalid/", "secret");
    new Image().src = "https://ailleurs.invalid/image.png";
    for (const source of ["https://ailleurs.invalid/code.js", ""]) {
      const script = document.createElement("script");
      // Les navigateurs récents refusent déjà d'écrire dans un script.
      try { if (source) script.src = source; else script.textContent = "window.intrus = true"; } catch { /* refusé */ }
      document.head.append(script);
    }
    const cadre = document.createElement("iframe");
    cadre.src = "https://ailleurs.invalid/";
    document.body.append(cadre);
    // Le script glissé aurait largement le temps de se lancer. Les refus arrivent un par un, plus tard sur un ordinateur chargé.
    await new Promise((fini) => setTimeout(fini, 500));
    for (let i = 0; i < 50 && manque().length; i++) await new Promise((fini) => setTimeout(fini, 100));
    return { manque: manque(), vus: [...vus].join(", "), intrus: "intrus" in window };
  });
  expect(refus.manque, `refusés : ${refus.vus}`).toEqual([]);
  expect(refus.intrus).toBe(false);
  await page.goto("about:blank");
  erreurs.length = 0;
}

test("le site construit démarre, reste léger, lance une partie, et ne parle à personne", async ({ page, erreurs }) => {
  // Ce que le joueur télécharge vraiment : les morceaux sont du texte, compressé quatre fois en route.
  let poids = 0;
  page.on("requestfinished", (r) => void r.sizes().then((s) => { poids += s.responseBodySize; }, () => {}));
  await page.addInitScript((cle) => localStorage.setItem(cle, JSON.stringify({ welcomed: true })), REGLAGES);
  await page.goto("http://localhost:5198/");
  await sonsPrets(page);
  await commencer(page);
  await expect(page.locator(".morceau-tete")).toHaveCount(SONGS.length);
  noter(`poids du site au premier chargement : ${(poids / 1e6).toFixed(2)} Mo`);
  expect(poids, "la mesure compte bien les sons et les images").toBeGreaterThan(3e6);
  expect(poids).toBeLessThan(6.5e6);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".jeu")).toBeVisible();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  // Rien de ce qui sert aux essais ne part en ligne.
  expect(await page.evaluate(() => "saxhero" in window)).toBe(false);
  await enfermee(page, erreurs);
});

test("en ligne, aucun autre site ne peut cacher le jeu dans une de ses pages, et le jeu ne demande que le micro et les instruments électroniques", async ({ page, request, erreurs }) => {
  const entetes = (await request.get("http://localhost:5198/")).headers();
  expect(entetes["content-security-policy"]).toBe("frame-ancestors 'none'");
  expect(entetes["x-content-type-options"]).toBe("nosniff");
  expect(entetes["referrer-policy"]).toBe("no-referrer");
  expect(entetes["cross-origin-opener-policy"]).toBe("same-origin");
  const permis = entetes["permissions-policy"]!.split(", ");
  expect(permis.filter((p) => !p.endsWith("=()"))).toEqual(["microphone=(self)", "midi=(self)"]);
  // Une page piège essaie de l'afficher chez elle, pour faire cliquer sur autre chose que ce qu'on voit.
  await page.route("http://localhost:5198/piege", (route) => route.fulfill({ contentType: "text/html", body: `<iframe src="http://localhost:5198/"></iframe>` }));
  // Firefox ne dit jamais que cette page est chargée : son cadre reste bloqué. On n'attend donc que son début.
  await page.goto("http://localhost:5198/piege", { waitUntil: "commit" });
  // Largement le temps de s'ouvrir, s'il en avait le droit.
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => document.querySelector("iframe")!.contentDocument?.querySelector(".ecran") != null), "le jeu dans le cadre").toBe(false);
  // Les navigateurs signalent ce qu'ils ont bloqué : c'est voulu.
  erreurs.length = 0;
});

test("le fichier unique s'ouvre d'un double-clic, sans internet, et garde les réglages", async ({ page, erreurs }) => {
  const racine = resolve(import.meta.dirname, "../../..");
  execFileSync(process.execPath, ["tools/fichier-unique.mjs"], { cwd: racine });
  const reseau: string[] = [];
  await page.route(/^https?:/, (route) => { reseau.push(route.request().url()); return route.abort(); });
  await page.goto(pathToFileURL(resolve(racine, "dist-fichier/Sax Hero.html")).href);
  await commencer(page);
  await page.getByRole("button", { name: "Passer" }).click();
  await sonsPrets(page);
  await page.locator(".mode.jouer").click();
  await expect(page.locator(".verdict.decompte")).toBeVisible();
  await page.reload();
  await commencer(page);
  await expect(page.locator(".accueil")).toBeVisible();
  await enfermee(page, erreurs);
  expect(reseau).toEqual([]);
});
