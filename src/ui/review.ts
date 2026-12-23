/** Fiche à imprimer : toutes les notes et leurs doigtés, pour qu'un saxophoniste coche ou corrige. */
import { fingeringsFor, soundingPitch } from "../core/fingerings";
import { KEY_INFO, SAX_KEYS, type Fingering } from "../core/keys";
import { frenchNameOfMidi, HIGHEST_WRITTEN, LOWEST_WRITTEN, registerName, writtenToConcert } from "../core/pitch";
import { DOUBTS, ODD_CASES } from "../core/review";
import { drawFingering } from "../render/diagram";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { h } from "./dom";

const INK = "#111111";
const fullName = (midi: number): string => `${frenchNameOfMidi(midi)} ${registerName(midi)}`;

/** Le schéma à l'encre, assez fin pour l'imprimante. */
function diagram(keys: Fingering): HTMLElement {
  const [width, height, scale] = [70, 172, 4];
  const canvas = h("canvas", { width: width * scale, height: height * scale, class: "relecture-schema", role: "img", aria: { label: keysText(keys) } });
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  drawFingering(ctx, { x: 0, y: 0, width, height }, keys, INK);
  return canvas;
}

function keysText(keys: Fingering): string {
  if (keys.size === 0) return "aucune clé";
  return SAX_KEYS.filter((k) => keys.has(k)).map((k) => (/^[gd][123]$/.test(k) ? KEY_INFO[k].short : KEY_INFO[k].label.replace(/^clé (de |d')?/, ""))).join(" + ");
}

const boxes = (): HTMLElement => h("p", { class: "cases" }, h("span", {}, "juste"), h("span", {}, "faux"));

export function reviewScreen(app: App): Screen {
  const notes = Array.from({ length: HIGHEST_WRITTEN - LOWEST_WRITTEN + 1 }, (_, i) => LOWEST_WRITTEN + i);
  const el = h("main", { class: "relecture" },
    h("nav", { class: "relecture-outils" },
      h("button", { type: "button", onclick: () => print() }, "Imprimer"),
      h("button", { type: "button", onclick: () => app.show(chartScreen) }, "Retour")),
    h("header", {},
      h("h1", {}, "Sax Hero : doigtés de l'alto à relire"),
      h("p", {}, "Ce jeu apprend les doigtés du saxophone sur un clavier d'ordinateur. Merci de vérifier que chaque doigté est celui que tu enseignerais. Coche « juste » ou « faux », et corrige directement sur le schéma."),
      h("p", {}, "Rond plein : clé enfoncée. Rond vide : clé ouverte. G : main gauche, D : main droite, 1 à 3 : de l'index à l'annulaire. Les notes sont écrites pour l'alto. Le premier doigté de chaque note est celui que le jeu enseigne."),
      h("p", { class: "relecture-qui" }, h("span", {}, "Relu par"), h("span", {}, "Instrument"), h("span", {}, "Date"))),
    h("section", {}, h("h2", {}, `Les ${notes.length} notes`),
      h("div", { class: "relecture-notes" }, ...notes.map((midi) => {
        const doubts = DOUBTS.filter((d) => d.notes.includes(midi));
        const list = fingeringsFor(midi);
        return h("article", { class: list.length + doubts.length > 1 ? "relecture-note large" : "relecture-note" },
          h("h3", {}, fullName(midi), h("small", {}, `son réel : ${frenchNameOfMidi(writtenToConcert(midi))}`)),
          h("div", { class: "relecture-doigtes" }, ...list.map((f) =>
            h("figure", {}, diagram(f.keys), h("figcaption", {}, h("b", {}, f.name), h("span", {}, keysText(f.keys)), boxes())))),
          ...doubts.map((d) => h("p", { class: "relecture-doute" }, h("b", {}, "À trancher. "), d.question)),
          h("p", { class: "relecture-ligne" }, "Remarque"));
      }))),
    h("section", {}, h("h2", {}, "Doigtés incomplets ou inhabituels"),
      h("p", {}, "Quand le joueur se trompe, le jeu doit faire entendre la note qui sortirait vraiment. Ici, elle est déduite et non vérifiée : essaie-les, et écris la note que tu obtiens."),
      h("div", { class: "relecture-cas" }, ...ODD_CASES.map((c) =>
        h("figure", {}, diagram(c.keys), h("figcaption", {}, h("b", {}, c.label), h("span", {}, keysText(c.keys)),
          h("span", {}, "Le jeu donne : ", h("strong", {}, fullName(soundingPitch(c.keys)))), h("span", { class: "relecture-obtenu" }, "Tu obtiens")))))),
    h("section", { class: "relecture-libre" }, h("h2", {}, "Autres remarques"), h("p", {}, "Un doigté courant qui manque ? Un autre que tu enseignerais en premier ?")));
  document.body.classList.add("papier");
  return { el, destroy: () => document.body.classList.remove("papier") };
}
