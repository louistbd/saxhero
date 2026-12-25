import type { InstrumentId } from "../core/instruments";
import { KEY_INFO, LIPS, VALVES } from "../core/keys";
import { actionLabel, currentLayout, originalKeys, rebind, unboundActions, type Action, type Layout } from "../input/bindings";
import type { App, Screen } from "./app";
import { creditsScreen } from "./credits";
import { h } from "./dom";
import { homeScreen } from "./home";
import { keyboardTestScreen } from "./keyboardTestScreen";
import { latencyScreen } from "./latency";
import { instrumentPicker, keycap, slider, toggle } from "./parts";
import { backdrop, themeNamed, wear } from "./themes";

const GROUPS: Readonly<Record<InstrumentId, readonly { title: string; actions: readonly Action[] }[]>> = {
  sax: [
    { title: "Main gauche", actions: ["g1", "bis", "g2", "g3", "faFourche"] },
    { title: "Main droite", actions: ["d1", "d2", "d3", "faDieseAigu", "faDieseTrille"] },
    { title: "Pouces", actions: ["octave", "souffle"] },
    { title: "Petits doigts", actions: ["solDiese", "doDieseGrave", "siGrave", "siBemolGrave", "cleMib", "cleDo"] },
    { title: "Paume et côté", actions: ["paumeRe", "paumeMib", "paumeFa", "coteSib", "coteDo", "coteMi"] },
  ],
  trompette: [{ title: "Pistons", actions: VALVES }, { title: "Souffle et lèvres", actions: LIPS }],
};
/** Les six clés principales par leur rang : au clavier, ce ne sont pas toujours les mêmes doigts qu'au sax. */
const nameOf = (a: Action): string => {
  if (a === "souffle") return "souffle";
  const main = /^[gd]([123])$/.exec(a);
  return main ? `clé ${main[1]}` : KEY_INFO[a].label;
};

export function settingsScreen(app: App): Screen {
  let waiting: Action | undefined;
  const keys = h("div", { class: "touches" });
  const note = h("p", { class: "consigne", aria: { live: "polite" } });

  function showKeys(): void {
    const b = app.settings.bindings;
    keys.replaceChildren(...GROUPS[app.instrument].map((g) => h("div", { class: "groupe" }, h("h3", {}, g.title), ...g.actions.map((a) =>
      h("button", { type: "button", class: waiting === a ? "reglage-touche attend" : "reglage-touche", onclick: () => { waiting = waiting === a ? undefined : a; showKeys(); } },
        h("span", {}, nameOf(a)), waiting === a ? "appuie…" : keycap(b[a].length ? [...new Set(b[a].map((c) => actionLabel({ ...b, [a]: [c] }, a)))].join(" ou ") : "aucune"))))));
    const lost = unboundActions(b, app.instrument);
    note.textContent = waiting ? `Appuie sur la nouvelle touche pour : ${nameOf(waiting)}. Échap pour annuler.`
      : lost.length ? `Sans touche : ${lost.map(nameOf).join(", ")}.` : "Clique sur une ligne pour changer sa touche.";
    note.classList.toggle("alerte", !waiting && lost.length > 0);
  }
  app.onKey((e, down) => {
    if (!waiting) return false;
    if (!down || e.repeat) return true;
    if (e.code !== "Escape") app.update({ bindings: rebind(app.settings.bindings, waiting, e.code) });
    waiting = undefined;
    showKeys();
    return true;
  });
  showKeys();

  const v = (): typeof app.settings.volumes => app.settings.volumes;
  const percent = (x: number): string => `${Math.round(x * 100)} %`;
  const range = { min: 0, max: 1, step: 0.05 };
  const el = h("main", { class: "ecran page" }, backdrop(themeNamed("velours")),
    h("header", { class: "entete" }, h("h1", {}, "Réglages"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(homeScreen) }, "Retour"))),
    h("div", { class: "colonnes" },
      h("section", { class: "fiche" },
        instrumentPicker(app, (id) => { app.update({ instrument: id }); app.show(settingsScreen); }).el,
        h("h2", {}, "Souffle et lecture"),
        app.instrument === "sax" ? toggle("Souffle automatique", app.settings.autoBreath, (on) => app.update({ autoBreath: on }), "Pour débuter : tu ne t'occupes que des doigts.")
          : toggle("Lèvres automatiques", app.settings.autoLips, (on) => app.update({ autoLips: on }), "Pour débuter : tu souffles et tu poses les pistons, le jeu choisit la hauteur."),
        toggle("Partition fixe", app.settings.stillPage, (on) => app.update({ stillPage: on }), "Les notes ne bougent plus : c'est la barre jaune qui avance."),
        toggle("Nom des notes", app.settings.showNames, (on) => app.update({ showNames: on })),
        toggle("Touches sous la partition", app.settings.showFingerings, (on) => app.update({ showFingerings: on })),
        toggle("Animations", app.settings.motion, (on) => app.update({ motion: on }), "Le canard danse et le décor bouge avec la musique."),
        toggle("Extrait au choix du morceau", app.settings.previews, (on) => app.update({ previews: on })),
        h("div", { class: "disposition", role: "group", aria: { label: "Lettres du clavier" } }, h("span", {}, "Lettres du clavier"),
          ...(["qwerty", "azerty"] as const).map((l: Layout) => {
            const b = h("button", { type: "button", class: "mode", aria: { pressed: String(currentLayout() === l) }, onclick: () => {
              app.update({ layout: l });
              b.parentElement!.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
              showKeys();
            } }, h("b", {}, l.toUpperCase()));
            return b;
          })),
        h("h2", {}, "Volumes"),
        slider(app.instrument === "sax" ? "Saxophone" : "Trompette", v().sax, range, percent, (x) => app.update({ volumes: { ...v(), sax: x } })),
        slider("Orchestre", v().band, range, percent, (x) => app.update({ volumes: { ...v(), band: x } })),
        slider("Métronome", v().clicks, range, percent, (x) => app.update({ volumes: { ...v(), clicks: x } })),
        h("h2", {}, "Matériel"),
        h("div", { class: "modes" },
          h("button", { type: "button", class: "mode", onclick: () => app.show(keyboardTestScreen) }, h("b", {}, "Tester le clavier")),
          h("button", { type: "button", class: "mode", onclick: () => app.show(latencyScreen) }, h("b", {}, "Régler la latence"))),
        h("p", { class: "credit" }, `Latence retirée : ${Math.round(app.settings.latency * 1000)} ms.`),
        h("button", { type: "button", class: "lien", onclick: () => app.show(creditsScreen) }, "Crédits")),
      h("section", { class: "fiche" }, h("h2", {}, "Touches"), note, keys,
        h("button", { type: "button", class: "lien", onclick: () => { app.update({ bindings: originalKeys(app.settings.bindings, app.instrument) }); showKeys(); } }, "Remettre les touches d'origine"))));
  wear(el, themeNamed("velours"));
  return { el, destroy: () => {} };
}
