/** La pochette du disque : le titre en lettres d'affiche, chaque ligne étirée d'un bord à l'autre, et le décor en deux encres. */
import type { SongSource } from "../core/notation";
import { titleLines } from "../core/titleLines";
import { FONTS } from "../render/palette";
import { h } from "./dom";
import { showDecor, themeOf } from "./themes";

let pen: CanvasRenderingContext2D | null = null;
/** Largeur d'un texte à la taille 1. À n'appeler qu'une fois les polices chargées. */
export function widthOf(text: string, font: string): number {
  pen ??= document.createElement("canvas").getContext("2d")!;
  pen.font = `100px ${font}`;
  return pen.measureText(text).width / 100;
}

/** Une ligne courte prend les lettres larges, une longue les lettres serrées : toutes remplissent la pochette. */
export function poster(title: string): HTMLElement[] {
  return titleLines(title).map((line) => {
    const face = line.length <= 6 ? "large" : line.length <= 11 ? "titre" : "serre";
    const el = h("span", { class: face }, line);
    el.style.setProperty("--large", widthOf(line, FONTS[face]).toFixed(3));
    return el;
  });
}

export interface Sleeve {
  readonly el: HTMLElement;
  show(song: SongSource): void;
}
export function createSleeve(): Sleeve {
  const title = h("p", { class: "pochette-titre" });
  const credit = h("p", { class: "pochette-auteur" });
  const cover = h("div", { class: "pochette-carton" }, h("div", { class: "pochette-photo" }), title, credit);
  return {
    el: h("div", { class: "pochette", aria: { hidden: "true" } }, h("div", { class: "vinyle" }), cover),
    show(song) {
      title.replaceChildren(...poster(song.title));
      credit.textContent = song.credit;
      showDecor(cover, themeOf(song));
    },
  };
}
