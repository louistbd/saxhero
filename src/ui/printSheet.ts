/** « La partition » : un morceau sur une vraie page, à imprimer ou à garder en PDF, pour le jouer sur son instrument. */
import { chordsOf } from "../core/chorus";
import { VALVES_ONLY } from "../core/instruments";
import { compileScore, type SongSource } from "../core/notation";
import { realLabels } from "../input/bindings";
import { printedLines } from "../render/paper";
import { fitPages, type PageRoom } from "../render/paper-layout";
import type { App, Screen } from "./app";
import { h } from "./dom";
import { realName } from "./micro";
import { choice as button, toggle } from "./parts";
import { backdrop, themeOf, wear } from "./themes";

/** Une feuille A4, en millimètres, sans ses marges : les mêmes que dans la feuille de style. Un millimètre reste libre : le navigateur arrondit, et un cheveu de trop ferait une page vide. */
const PAGE = { width: 190, height: 273 - 1 } as const;
const BETWEEN_LINES = 3;
/** Un millimètre, en pixels de la page. */
const MM = 96 / 25.4;

/** `duo` : la deuxième voix, au lieu de l'air. */
export const printScreen = (source: SongSource, duo = false) => (app: App): Screen => {
  const song = duo ? app.duet(source) : app.fit(source);
  const score = compileScore(song);
  const trumpet = app.instrument === "trompette";
  /** Sur la musique du joueur, le jeu ne connaît pas les accords. */
  const chords = song.recording ? undefined : chordsOf(song);
  const shown = { showFingerings: true, showNames: true, chords: !!chords };

  const player = (app.real ? realName(app.real.id) : trumpet ? "Trompette en si♭" : "Saxophone alto") + (song.lead ? ", 2e voix" : "");
  const header = h("header", {}, h("div", {}, h("h2", {}, song.title), h("p", {}, song.credit)),
    h("div", {}, h("p", {}, h("b", {}, player)), h("p", {}, `noire = ${Math.round(song.bpm)}${song.swing > 0.5 ? ", croches swing" : ""}`)));
  const lines = h("div", { class: "lignes" });
  const legend = h("p", {}, trumpet
    ? "Doigtés : pistons 1, 2 et 3 de haut en bas. Rond noir : enfoncé."
    : "Doigtés : main gauche, puis main droite. Rond noir : doigt posé. Barre : clé d'octave. Petit point : clé bis.");
  const footer = h("footer", {}, legend, h("p", {}, "Sax Hero"));
  const sheet = h("article", { class: "feuille" }, header, lines, footer);

  function write(): void {
    const { showNames, showFingerings } = shown;
    // Un vrai trompettiste sait ce que font ses lèvres : il ne lit que les pistons.
    const drawn = printedLines(score, {
      instrument: trumpet ? VALVES_ONLY : app.player, labels: realLabels(app.instrument), showNames, showFingerings, chords: shown.chords ? chords : undefined,
    });
    drawn.forEach((line, i) => { line.role = "img"; line.ariaLabel = `Ligne ${i + 1} sur ${drawn.length}`; });
    legend.hidden = !showFingerings;
    lines.replaceChildren(...drawn);
    fit();
  }
  /** Met la feuille à cette taille. Les hauteurs du titre et du bas de page se mesurent, une fois à l'écran. */
  function around(scale: number): ReturnType<PageRoom["around"]> {
    sheet.style.setProperty("--taille", String(scale));
    return { header: (lines.offsetTop - header.offsetTop) / MM, footer: footer.offsetHeight / MM };
  }
  /** Un peu plus petit si cela évite une page. */
  function fit(): void {
    const heights = [...lines.children].map((c) => ((c as HTMLCanvasElement).height / (c as HTMLCanvasElement).width) * PAGE.width);
    around(fitPages(heights, { height: PAGE.height, between: BETWEEN_LINES, around }).scale);
  }
  const option = (label: string, key: keyof typeof shown): HTMLElement => toggle(label, shown[key], (on) => { shown[key] = on; write(); });
  const back = (): void => { app.audio.effect("retour"); app.show(app.menu.screen); };

  const el = h("main", { class: "ecran page imprimer" }, backdrop(themeOf(song)),
    h("header", { class: "entete" }, h("h1", {}, "La partition"),
      h("nav", {}, option("Doigtés", "showFingerings"), option("Noms des notes", "showNames"), !!chords && option("Accords", "chords"),
        button("Imprimer", () => print(), true), h("button", { type: "button", class: "lien", onclick: back }, "Retour"))),
    h("section", { class: "table", tabIndex: 0, aria: { label: "Aperçu de la page" } }, sheet));
  wear(el, themeOf(song));
  write();
  requestAnimationFrame(fit);

  app.onKey((e, down) => {
    if (e.code !== "Escape") return false;
    if (down && !e.repeat) back();
    return true;
  });
  // Le nom que le navigateur propose pour un PDF.
  const { title } = document;
  document.title = `${song.title}, ${player}`;
  return { el, destroy: () => { document.title = title; } };
};
