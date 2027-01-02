/** Un petit portable : une fois les barres du navigateur ôtées, il reste peu de hauteur. Rien ne doit y être coupé ni caché. */
import type { Page } from "@playwright/test";
import { expect, menu, morceaux, ouvrir, quitter, test } from "../aides";

/** Ce qui dépasse de l'écran ou de son cadre, et les boutons qu'autre chose recouvre. Ce qui défile exprès ne compte pas. */
const coupes = (page: Page): Promise<string[]> => page.evaluate(() => {
  const nom = (e: Element): string => `${e.tagName.toLowerCase()} « ${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)} »`;
  const defile = (e: Element): boolean => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY);
  // Un élément posé à part n'est coupé que par le cadre où il est posé, pas par ceux qu'il traverse.
  const cadre = (e: Element): Element | null => (e instanceof HTMLElement && getComputedStyle(e).position === "absolute" ? e.offsetParent : e.parentElement);
  return [...document.querySelectorAll("#app :is(button, select, input, h1, h2, h3, p, kbd, li, canvas.schema)")].flatMap((e) => {
    const r = e.getBoundingClientRect();
    // Le chiffre du décompte arrive de très grand : c'est voulu.
    if (!r.width || !r.height || e.closest(".cache, .decompte") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return [];
    let [gauche, haut, droite, bas] = [0, 0, innerWidth, innerHeight];
    for (let p = cadre(e); p; p = cadre(p)) {
      if (defile(p)) return [];
      const { display, overflowX, overflowY } = getComputedStyle(p);
      if (display === "contents" || (overflowX === "visible" && overflowY === "visible")) continue;
      const c = p.getBoundingClientRect();
      [gauche, haut, droite, bas] = [Math.max(gauche, c.left), Math.max(haut, c.top), Math.min(droite, c.right), Math.min(bas, c.bottom)];
    }
    const trop = Math.max(gauche - r.left, haut - r.top, r.right - droite, r.bottom - bas);
    if (trop > 3) return [`${nom(e)} coupé de ${Math.round(trop)} px`];
    const dessus = e.matches("button, select, input") ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : e;
    return !dessus || e.contains(dessus) || dessus.contains(e) ? [] : [`${nom(e)} caché par ${nom(dessus)}`];
  });
});

/** Ce qui est posé sur l'instrument de la Tablature, le long de son milieu. */
const caches = (page: Page): Promise<string[]> => page.locator(".etui canvas").evaluate((c) => {
  const { left, top, width, height } = c.getBoundingClientRect();
  const dessus = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((v) => document.elementFromPoint(left + width * 0.45, top + height * v)?.closest(".fiche-note, .fiche, .clavier, .note-jouee, button"));
  return [...new Set(dessus.flatMap((e) => (e ? [e.className] : [])))];
});

for (const instrument of ["sax", "trompette"] as const)
  test(`rien n'est coupé sur un petit portable : ${instrument}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 593 });
    await ouvrir(page, { vraisMorceaux: true, reglages: { previews: false, instrument, trumpetWelcomed: true } });
    await expect.poll(() => coupes(page), "accueil").toEqual([]);
    for (const ecran of ["La tournée", "Le concert", "Ta musique", "Créer", "Mes partitions", "Vestiaire", "Jeu libre", "Tablature", "Réglages"]) {
      await menu(page, ecran);
      await expect(page.getByRole("heading", { name: ecran, level: 1 })).toBeVisible();
      await expect.poll(() => coupes(page), ecran).toEqual([]);
      if (ecran === "Tablature") {
        // Au sax, sur un écran bas, la note a sa propre carte.
        const fiche = page.locator(instrument === "sax" ? ".tablature .fiche-note" : ".tablature .fiche");
        // Les notes qui ont le plus de doigtés : quatre au sax, trois à la trompette.
        for (const note of instrument === "sax" ? ["si♭ médium", "fa♯ aigu"] : ["do♯ médium", "mi médium"]) {
          await page.getByRole("button", { name: note, exact: true }).click();
          expect(await fiche.evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]), `la fiche tient : ${note}`).toEqual([0, 0]);
          await expect.poll(() => coupes(page), note).toEqual([]);
          expect(await caches(page), `rien n'est posé sur l'instrument : ${note}`).toEqual([]);
        }
      }
      if (ecran === "Jeu libre") {
        // La plus longue grille : seize mesures.
        await page.getByRole("button", { name: "Manouche", exact: true }).click();
        await expect(page.locator(".accords .ici")).toHaveCount(1);
        await expect.poll(() => coupes(page), "avec un orchestre").toEqual([]);
      }
      await page.getByRole("button", { name: "Retour" }).click();
      await expect(page.locator(".ecran.titre")).toBeVisible();
    }
    await expect.poll(() => coupes(page), "le menu").toEqual([]);
    await morceaux(page);
    await page.getByRole("button", { name: "Imprimer la partition" }).click();
    await expect(page.getByRole("heading", { name: "La partition", level: 1 })).toBeVisible();
    await expect.poll(() => coupes(page), "La partition").toEqual([]);
    await page.getByRole("button", { name: "Retour" }).click();
    await expect(page.locator(".morceaux")).toBeVisible();
    for (const mode of ["Jouer", "Apprendre", "S'entraîner", "Improviser"]) {
      await page.getByRole("button", { name: mode, exact: true }).click();
      await expect(page.locator(".jeu, .apprendre").first()).toBeVisible();
      await expect.poll(() => coupes(page), mode).toEqual([]);
      if (mode === "Apprendre") await page.getByRole("button", { name: "Quitter" }).click(); else await quitter(page);
      await expect(page.locator(".morceaux")).toBeVisible();
    }
  });

// Un titre peut aller jusqu'à soixante lettres : c'est lui qui se raccourcit, jamais les boutons.
for (const [width, height] of [[1280, 593], [1024, 640]] as const)
  test(`un titre très long laisse tous les boutons à l'écran : ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ouvrir(page, { vraisMorceaux: true, reglages: { previews: false, bands: { waydown: "manouche" } } });
    await page.getByRole("searchbox").fill("Way Down Yonder");
    for (const mode of ["Jouer", "Apprendre", "S'entraîner", "Improviser"]) {
      await page.getByRole("button", { name: mode, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Way Down Yonder in New Orleans façon manouche");
      await expect.poll(() => coupes(page), mode).toEqual([]);
      if (mode === "Apprendre") await page.getByRole("button", { name: "Quitter" }).click(); else await quitter(page);
      await expect(page.locator(".morceaux")).toBeVisible();
    }
  });
