/** Fiche à imprimer : toutes les notes et leurs doigtés, pour qu'un saxophoniste ou un trompettiste coche ou corrige. */
import { soundingPitch } from "../core/fingerings";
import { INSTRUMENTS, VALVES_ONLY } from "../core/instruments";
import { KEY_INFO, SAX_KEYS, VALVES, type Fingering } from "../core/keys";
import { frenchNameOfMidi } from "../core/pitch";
import { DOUBTS, ODD_CASES } from "../core/review";
import { drawFingering } from "../render/diagram";
import type { App, Screen } from "./app";
import { chartScreen } from "./chart";
import { h } from "./dom";
import { pistons } from "./parts";

const INK = "#111111";

/** Le schéma à l'encre, assez fin pour l'imprimante. */
function diagram(keys: Fingering): HTMLElement {
  const [width, height, scale] = [70, 172, 4];
  const canvas = h("canvas", { width: width * scale, height: height * scale, class: "relecture-schema", role: "img", aria: { label: keysText(keys) } });
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  drawFingering(ctx, { x: 0, y: 0, width, height }, keys, INK);
  return canvas;
}

const valvesText = (keys: Fingering): string => {
  const down = VALVES.filter((v) => keys.has(v)).map((v) => KEY_INFO[v].short);
  return down.length === 0 ? "aucun piston" : `${down.length > 1 ? "pistons" : "piston"} ${down.join(" + ")}`;
};

function keysText(keys: Fingering): string {
  if (keys.size === 0) return "aucune clé";
  return SAX_KEYS.filter((k) => keys.has(k)).map((k) => (/^[gd][123]$/.test(k) ? KEY_INFO[k].short : KEY_INFO[k].label.replace(/^clé (de |d')?/, ""))).join(" + ");
}

const boxes = (): HTMLElement => h("p", { class: "cases" }, h("span", {}, "juste"), h("span", {}, "faux"));

export function reviewScreen(app: App): Screen {
  const trumpet = app.instrument === "trompette";
  // Un trompettiste sait ce que font ses lèvres : il ne relit que les pistons.
  const player = trumpet ? VALVES_ONLY : INSTRUMENTS.sax;
  const fullName = (midi: number): string => `${frenchNameOfMidi(midi)} ${player.registerOf(midi)}`;
  const notes = Array.from({ length: player.highest - player.lowest + 1 }, (_, i) => player.lowest + i);
  const el = h("main", { class: "relecture" },
    h("nav", { class: "relecture-outils" },
      h("button", { type: "button", onclick: () => print() }, "Imprimer"),
      h("button", { type: "button", onclick: () => app.show(chartScreen) }, "Retour")),
    h("header", {},
      h("h1", {}, `Sax Hero : doigtés de ${trumpet ? "la trompette" : "l'alto"} à relire`),
      h("p", {}, `Ce jeu apprend les doigtés ${trumpet ? "de la trompette en si♭" : "du saxophone"} sur un clavier d'ordinateur. Merci de vérifier que chaque doigté est celui que tu enseignerais. Coche « juste » ou « faux », et corrige directement sur le schéma.`),
      h("p", {}, trumpet ? "Rond plein : piston baissé. Rond vide : piston levé. Les notes sont écrites pour la trompette en si♭. Le premier doigté de chaque note est celui que le jeu enseigne." : "Rond plein : clé enfoncée. Rond vide : clé ouverte. G : main gauche, D : main droite, 1 à 3 : de l'index à l'annulaire. Les notes sont écrites pour l'alto. Le premier doigté de chaque note est celui que le jeu enseigne."),
      h("p", { class: "relecture-qui" }, h("span", {}, "Relu par"), h("span", {}, "Instrument"), h("span", {}, "Date"))),
    h("section", {}, h("h2", {}, `Les ${notes.length} notes`),
      h("div", { class: "relecture-notes" }, ...notes.map((midi) => {
        const doubts = trumpet ? [] : DOUBTS.filter((d) => d.notes.includes(midi));
        const list = player.fingerings(midi);
        return h("article", { class: list.length + doubts.length > 1 ? "relecture-note large" : "relecture-note" },
          h("h3", {}, fullName(midi), h("small", {}, `son réel : ${frenchNameOfMidi(midi + player.transposition)}`)),
          h("div", { class: "relecture-doigtes" }, ...list.map((f) =>
            h("figure", {}, trumpet ? pistons(f.keys) : diagram(f.keys), h("figcaption", {}, h("b", {}, f.name), h("span", {}, (trumpet ? valvesText : keysText)(f.keys)), boxes())))),
          ...doubts.map((d) => h("p", { class: "relecture-doute" }, h("b", {}, "À trancher. "), d.question)),
          h("p", { class: "relecture-ligne" }, "Remarque"));
      }))),
    !trumpet && h("section", {}, h("h2", {}, "Doigtés incomplets ou inhabituels"),
      h("p", {}, "Quand le joueur se trompe, le jeu doit faire entendre la note qui sortirait vraiment. Ici, elle est déduite et non vérifiée : essaie-les, et écris la note que tu obtiens."),
      h("div", { class: "relecture-cas" }, ...ODD_CASES.map((c) =>
        h("figure", {}, diagram(c.keys), h("figcaption", {}, h("b", {}, c.label), h("span", {}, keysText(c.keys)),
          h("span", {}, "Le jeu donne : ", h("strong", {}, fullName(soundingPitch(c.keys)))), h("span", { class: "relecture-obtenu" }, "Tu obtiens")))))),
    h("section", { class: "relecture-libre" }, h("h2", {}, "Autres remarques"), h("p", {}, "Un doigté courant qui manque ? Un autre que tu enseignerais en premier ?")));
  document.body.classList.add("papier");
  return { el, destroy: () => document.body.classList.remove("papier") };
}
