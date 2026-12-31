/** Chaque morceau a son décor et son encre. */
import type { SongSource } from "../core/notation";
import { publicFile } from "../files";
import { decorOf, deepOf, inkOf } from "../render/inks";
import { h } from "./dom";

export interface Theme {
  /** Identifiant du morceau, du style ou de la ville dont c'est le décor. */
  readonly name: string;
  /** Son encre. */
  readonly teinte: string;
}

export const themeNamed = (name: string): Theme => ({ name, teinte: inkOf(name) });
export const themeOf = (song: SongSource): Theme => themeNamed(song.id);

/** Pose les couleurs sur un écran ; tout le reste est dans styles.css. */
export function wear(el: HTMLElement, theme: Theme): void {
  el.style.setProperty("--teinte", theme.teinte);
  el.style.setProperty("--ombre", deepOf(theme.teinte));
}
/** L'image du décor, pour styles.css. */
export function showDecor(el: HTMLElement, theme: Theme): void {
  const file = decorOf(theme.name);
  el.style.setProperty("--decor", file ? `url("${publicFile(file)}")` : "none");
}

/** Le décor, en fond d'écran immobile derrière un texte. */
export function backdrop(theme: Theme): HTMLElement {
  const el = h("div", { class: "fond", aria: { hidden: "true" } });
  showDecor(el, theme);
  return el;
}
