/** Crédits : CREDITS.md tel quel, seule source, mis en page. */
import source from "../../CREDITS.md?raw";
import type { App, Screen } from "./app";
import { h } from "./dom";
import { settingsScreen } from "./settings";
import { backdrop, themeNamed, wear } from "./themes";

/** Gras, liens et noms de fichiers. Les liens vers le dépôt restent du texte : le jeu s'ouvre aussi sans internet. */
function inline(text: string): (Node | string)[] {
  return text.split(/(\*\*.+?\*\*|\[.+?\]\(.+?\)|`.+?`)/).filter(Boolean).map((part) => {
    const link = /^\[(.+)\]\((.+)\)$/.exec(part);
    if (link) return link[2]!.startsWith("http") ? h("a", { href: link[2]!, target: "_blank", rel: "noreferrer" }, ...inline(link[1]!)) : link[1]!.replaceAll("`", "");
    if (part.startsWith("**")) return h("b", {}, ...inline(part.slice(2, -2)));
    return part.replaceAll("`", "").replaceAll("*", "");
  });
}

export function creditsScreen(app: App): Screen {
  // Une ligne en retrait continue la précédente.
  const lines = source.replace(/\n[ ]{2,}(?=\S)/g, " ").split("\n").filter((l) => l.trim() && !l.startsWith("# "));
  const el = h("main", { class: "ecran page" }, backdrop(themeNamed("velours")),
    h("header", { class: "entete" }, h("h1", {}, "Crédits"),
      h("nav", {}, h("button", { type: "button", class: "lien", onclick: () => app.show(settingsScreen) }, "Retour"))),
    h("section", { class: "fiche credits" }, ...lines.map((l) =>
      l.startsWith("## ") ? h("h2", {}, l.slice(3)) : h("p", {}, ...inline(l.replace(/^- /, ""))))));
  wear(el, themeNamed("velours"));
  return { el, destroy: () => {} };
}
