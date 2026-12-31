/** Outils communs aux essais : ouvrir le jeu, jouer à sa place, lire le bilan. */
import { expect, test as base, type Page } from "@playwright/test";
import type { Key } from "../../src/core/keys";
import type { SongSource } from "../../src/core/notation";
import type { NarrowKeyboard } from "../../src/input/narrow.fixture";
import type { App } from "../../src/ui/app";
import type { EchoRun } from "../../src/ui/echoRun";
import type { Run } from "../../src/ui/run";

declare global {
  interface Window {
    /** Posé par src/ui/game.ts, src/ui/echo.ts et src/ui/micro.ts, en développement seulement. */
    saxhero: { app: App; run: () => Run; echo?: () => EchoRun; clics?: { premier: number; ecart: number; ecoute: number; reponses: number } };
    /** Tout ce que le jeu a annoncé au joueur : « Parfait », « Couac ! »… */
    verdicts: string[];
    /** Arrête le robot et lui fait lever les doigts. */
    arreterRobot: () => void;
    /** Posé par `brancherEtroit`. */
    clavier: NarrowKeyboard;
    /** Posé par `eleve`. */
    eleve: { poser(cles: readonly Key[]): void; voulu(): Key[]; jouer(avecLui?: boolean): void; arreter(): void };
  }
}

/** Morceau court, indépendant des vrais : 1 mesure d'attente puis 10 notes, dont une répétée et un do♯ sans clé. */
export const MORCEAU: SongSource = {
  id: "essai", title: "Morceau d'essai", credit: "Écrit pour les essais", level: "Facile", mood: "Essai", preview: { from: 1, to: 1 }, reed: "2",
  bpm: 150, beats: 4, beatUnit: 4, swing: 0.5, fifths: 0, style: "swing",
  melody: "r:1 | F4:4 A4:4 Bb4:4 G4:4 | C5:4 C#5:4 D5:2 | G4:4 G4:4 F4:2",
  chords: "Ab | Ab | Bb7 | Ab",
  sections: [{ name: "Introduction", from: 1, to: 1 }, { name: "Couplet", from: 2, to: 4 }],
};
export const NOTES = 10;

export const REGLAGES = "saxhero.reglages";
export const RECORDS = "saxhero.records";

export interface Ouverture {
  /** Réglages enregistrés avant l'arrivée ; rien de fourni = joueur déjà accueilli. */
  readonly reglages?: Record<string, unknown>;
  /** Les vrais morceaux au lieu du morceau d'essai. */
  readonly vraisMorceaux?: boolean;
  /** Fait passer le morceau d'essai pour un vrai, par exemple pour gagner son chapeau. */
  readonly identifiant?: string;
  /** Plusieurs copies du morceau d'essai, qui portent chacune leur identifiant comme titre. */
  readonly identifiants?: readonly string[];
}

/**
 * Une page qu'on quitte se plaint de ce qu'elle n'a pas fini : rien à corriger dans le jeu. Firefox nomme le son et les polices (2152398850 :
 * annulé), Safari une adresse fabriquée par le serveur de travail de Vite, qui cherche à se rebrancher.
 */
const DEPART = /InvalidStateError: Navigated away from page|downloadable font: download failed.*status=2152398850|localhost:5199\/[\da-f-]{36} due to access control checks/;

/** Une mesure à garder : affichée ici, et en tête du résultat sur GitHub. */
export function noter(texte: string): void {
  const nom = test.info().project.name;
  console.log(process.env["GITHUB_ACTIONS"] ? `\n::notice title=Mesure ${nom}::${texte}` : `[${nom}] ${texte}`);
}

/** Une page qui fait échouer l'essai à la moindre erreur du navigateur. */
export const test = base.extend<{ erreurs: string[] }>({
  erreurs: [async ({ page }, use) => {
    const erreurs: string[] = [];
    const garder = (ou: string, texte: string): void => { if (!DEPART.test(texte)) erreurs.push(`${ou} : ${texte}`); };
    page.on("pageerror", (e) => garder("page", e.message));
    page.on("console", (m) => { if (m.type() === "error") garder("console", m.text()); });
    await use(erreurs);
    expect(erreurs, "erreurs du navigateur").toEqual([]);
  }, { auto: true }],
});
export { expect };

/** Prépare la page puis ouvre l'accueil. Les réglages déjà gardés ne sont pas écrasés au rechargement. */
export async function preparer(page: Page, o: Ouverture = {}): Promise<void> {
  if (!o.vraisMorceaux) {
    const morceaux = o.identifiants?.map((id) => ({ ...MORCEAU, id, title: id })) ?? [{ ...MORCEAU, id: o.identifiant ?? MORCEAU.id }];
    await page.route(/\/src\/songs\/index\.ts/, (route) => route.fulfill({ contentType: "text/javascript", body: `export const SONGS = ${JSON.stringify(morceaux)};` }));
  }
  await page.addInitScript(([cle, reglages]) => {
    if (!localStorage.getItem(cle)) localStorage.setItem(cle, reglages);
    window.verdicts = [];
    new MutationObserver(() => {
      const texte = document.querySelector(".verdict")?.textContent ?? "";
      if (texte && texte !== window.verdicts.at(-1)) window.verdicts.push(texte);
    }).observe(document, { subtree: true, childList: true, characterData: true });
  }, [REGLAGES, JSON.stringify({ welcomed: true, ...o.reglages })] as const);
}

export async function ouvrir(page: Page, o: Ouverture = {}): Promise<void> {
  await preparer(page, o);
  await page.goto("/");
  await sonsPrets(page);
  await commencer(page);
}

/** L'écran titre : une touche, et on y est. */
export async function commencer(page: Page): Promise<void> {
  await expect(page.locator(".ecran.titre")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator(".ecran.titre")).toHaveCount(0);
}

/** Ouvre un écran par son nom dans le menu du jeu, depuis ce menu ou depuis le choix du morceau. */
export async function menu(page: Page, nom: string): Promise<void> {
  await expect(page.locator(".ecran:is(.titre, .accueil)")).toBeVisible();
  if (await page.locator(".accueil").isVisible()) await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.locator(".ecran.titre").getByRole("button", { name: nom }).click();
}
/** Va au choix du morceau, si on n'y est pas déjà. */
export async function morceaux(page: Page): Promise<void> {
  await expect(page.locator(".ecran:is(.titre, .accueil)")).toBeVisible();
  if (await page.locator(".ecran.titre").isVisible()) await menu(page, "Jouer");
}

/** Quitte une partie par le menu de pause. */
export async function quitter(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Pause" }).click();
  await page.locator(".etiquette").getByRole("button", { name: "Quitter" }).click();
}

/** Le jeu le dit sur la page une fois tous les sons chargés. */
export const sonsPrets = (page: Page): Promise<void> =>
  expect(page.locator("html")).toHaveAttribute("data-sons", "prets", { timeout: 30_000 });

export async function lancer(page: Page, mode: "apprendre" | "entrainer" | "jouer" | "improviser", titre?: string): Promise<void> {
  await morceaux(page);
  const tetes = page.locator(".morceau-tete");
  const tete = titre === undefined ? tetes.first() : tetes.filter({ has: page.getByText(titre, { exact: true }) });
  // L'accueil s'ouvre sur les grands classiques : les autres morceaux sont sous « Tous ».
  if (!(await tete.isVisible())) await page.getByRole("button", { name: /^Tous/ }).click();
  await tete.click();
  await page.locator(`.mode.${mode}`).click();
  await expect(page.locator(".jeu")).toBeVisible();
}

export interface Jeu {
  /** Retard voulu sur chaque note, en millisecondes. */
  readonly retard?: number;
  /** Notes (indices dans le morceau) jouées un ton trop haut. */
  readonly fausses?: readonly number[];
  /** Le clavier du robot s'arrête à six touches à la fois, comme celui d'un Mac. */
  readonly etroit?: boolean;
}

/** Branche dans la page un clavier qui se tait au-delà de six touches : `window.clavier.move(touche, enfoncée, heure)`. */
export const brancherEtroit = (page: Page): Promise<void> => page.evaluate(async () => {
  const chemin = "/src/input/narrow.fixture.ts";
  const { NarrowKeyboard: Clavier } = await import(chemin) as typeof import("../../src/input/narrow.fixture");
  window.clavier = new Clavier("muet", (code, down, at) => {
    const e = new KeyboardEvent(down ? "keydown" : "keyup", { code, bubbles: true, cancelable: true });
    Object.defineProperty(e, "timeStamp", { value: at });
    dispatchEvent(e);
  });
});

/**
 * Un robot joue avec des événements clavier, à l'heure qu'on entend (l'horloge audio du jeu).
 * Il suit les pauses et les tours de boucle, et ne rejoue pas une note déjà jugée.
 */
export async function robot(page: Page, jeu: Jeu = {}): Promise<void> {
  if (jeu.etroit) await brancherEtroit(page);
  await page.evaluate(({ retard = 0, fausses = [], etroit = false }) => {
    const { app, run } = window.saxhero;
    const touches = app.settings.bindings;
    // Un vrai clavier date la touche au moment où elle s'enfonce, même si la page est en train de dessiner.
    // Le robot, lui, attend son tour : il redonne à chaque touche l'heure où il aurait dû la presser.
    let attente = 0;
    const envoyer = (type: string, code: string): void => {
      if (etroit) return window.clavier.move(code, type === "keydown", performance.now() - attente);
      const e = new KeyboardEvent(type, { code, bubbles: true, cancelable: true });
      Object.defineProperty(e, "timeStamp", { value: performance.now() - attente });
      dispatchEvent(e);
    };
    let poses = new Set<string>();
    // À la trompette, les lèvres sont le souffle : elles ne se posent pas avec les pistons.
    const poser = (midi: number): void => {
      const voulus = new Set([...app.fingering(midi)].filter((cle) => !cle.startsWith("levre")).map((cle) => touches[cle][0]!));
      for (const c of poses) if (!voulus.has(c)) envoyer("keyup", c);
      for (const c of voulus) if (!poses.has(c)) envoyer("keydown", c);
      poses = voulus;
    };
    let souffle: string | undefined;
    const souffler = (code?: string): void => {
      if (souffle) envoyer("keyup", souffle);
      if (code) envoyer("keydown", code);
      souffle = code;
    };
    let partie: Run | undefined;
    let tour = 0;
    let arret = true;
    let suivante = 0;
    // Heure audio du début du morceau, relevée juste après chaque image du jeu. La médiane des dernières
    // mesures ignore un sursaut de l'horloge, fréquent quand la machine est saturée.
    let releves: number[] = [];
    let image = requestAnimationFrame(function relever() {
      image = requestAnimationFrame(relever);
      const r = run();
      if (r === partie && !arret && r.phase === "joue" && r.laps === tour) releves = [...releves.slice(-8), app.audio.heard() - r.time];
    });
    const minuterie = setInterval(() => {
      const r = run();
      if (r.phase !== "joue") { arret = true; return; }
      const notes = r.timeline.notes;
      const fin = r.passage?.to ?? Infinity;
      if (arret || r !== partie || r.laps !== tour) {
        // Une perte de focus a levé les doigts : le robot les repose, comme un joueur.
        if (arret) { for (const c of poses) envoyer("keyup", c); poses = new Set(); }
        partie = r; tour = r.laps; arret = false; releves = [app.audio.heard() - r.time];
        suivante = notes.findIndex((n) => n.start >= (r.passage?.from ?? 0) - 1e-6 && !r.results.has(n.index));
        if (suivante < 0) suivante = notes.length;
      }
      const t = app.audio.heard() - [...releves].sort((a, b) => a - b)[releves.length >> 1]!;
      const note = notes[suivante];
      const avant = notes[suivante - 1];
      if (note && note.start < fin - 1e-6 && t >= note.start + retard / 1000) {
        attente = Math.max(0, t - note.start - retard / 1000) * 1000;
        const midi = fausses.includes(note.index) ? note.midi + 2 : note.midi;
        poser(midi);
        if (!app.autoBreath) souffler(touches[app.breathFor(midi)][0]!);
        attente = 0;
        suivante++;
      } else if (avant && t > avant.end - 0.02 + retard / 1000 && (!note || note.start - avant.end > 0.1)) souffler();
    }, 4);
    window.arreterRobot = () => { clearInterval(minuterie); cancelAnimationFrame(image); souffler(); for (const c of poses) envoyer("keyup", c); };
  }, jeu);
}

export interface Bilan {
  readonly titre: string;
  readonly justesse: number;
  readonly rythme: number;
  readonly tenue: number;
  readonly parfaites: number;
  readonly ratees: number;
  readonly couacs: number;
  /** Écart moyen en ms, négatif en avance. */
  readonly ecart: number;
}

/** Attend la fin et lit ce que voit le joueur. */
export async function bilan(page: Page, attente = 30_000): Promise<Bilan> {
  const etiquette = page.locator(".etiquette");
  await expect(etiquette.locator(".bilan")).toBeVisible({ timeout: attente });
  const lignes = new Map<string, string>();
  const noms = await etiquette.locator("dt").allInnerTexts();
  const valeurs = await etiquette.locator("dd").allInnerTexts();
  noms.forEach((n, i) => lignes.set(n, valeurs[i]!));
  const lire = (nom: string): number => Number(/(\d+)/.exec(lignes.get(nom) ?? "")?.[1] ?? NaN);
  const ecart = /tu joues (\d+) ms en (avance|retard)/.exec(await etiquette.innerText());
  return {
    titre: await etiquette.locator("h2").innerText(),
    justesse: lire("Justesse"), rythme: lire("Rythme"), tenue: lire("Tenue des notes"),
    parfaites: lire("Parfait"), ratees: lire("Raté"), couacs: lire("Couacs"),
    ecart: ecart ? Number(ecart[1]) * (ecart[2] === "avance" ? -1 : 1) : 0,
  };
}

/** Ce que joue le joueur en ce moment, vu par le jeu. */
export const mains = (page: Page): Promise<{ cles: string[]; note: number; souffle: number }> =>
  page.evaluate(() => {
    const { fingers } = window.saxhero.app;
    return { cles: [...fingers.keys].sort(), note: fingers.pitch, souffle: fingers.breath };
  });

export const temps = (page: Page): Promise<number> => page.evaluate(() => window.saxhero.run().time);
export const phase = (page: Page): Promise<string> => page.evaluate(() => window.saxhero.run().phase);
export const tours = (page: Page): Promise<number> => page.evaluate(() => window.saxhero.run().laps);

/**
 * Un élève au clavier : pose des clés, ou joue juste, étape après étape, à l'heure quand il y a une mesure à suivre.
 * Quand l'orchestre l'attend, il joue tout de suite, ou, si on le lui demande, au moment où l'orchestre arrive.
 */
export async function eleve(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const doigtes = "/src/core/fingerings.ts";
    const { primaryFingering } = (await import(doigtes)) as typeof import("../../src/core/fingerings");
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
      jouer(avecLui = false) {
        let partie: unknown;
        let vue = -1;
        clearInterval(minuterie);
        minuterie = window.setInterval(() => {
          const r = run();
          if (r !== partie) { partie = r; vue = -1; }
          const note = r.timeline.notes[r.next];
          if (r.phase !== "joue" || !note || r.next === vue) return;
          if (r.options.mode !== "apprendre" && r.time < note.start - 0.01) return;
          if (avecLui && app.audio.clock() < r.due) return;
          vue = r.next;
          poser(voulu());
          if (!app.settings.autoBreath) { envoyer("keyup", "KeyN"); envoyer("keydown", "KeyN"); }
        }, 10);
      },
    };
  });
}
