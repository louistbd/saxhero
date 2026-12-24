/** Chaque morceau a son décor et sa couleur. */
import type { SongSource } from "../core/notation";
import { publicFile } from "../files";
import { decorOf } from "../render/scene";
import { h } from "./dom";

export interface Theme {
  /** Identifiant du morceau dont c'est le décor. */
  readonly name: string;
  /** La couleur du morceau, et celle des textes posés dessus. */
  readonly teinte: string;
  readonly sur: string;
}

const ENCRE = "#1E1138";
const THEMES: readonly Theme[] = [
  { name: "lumiere", teinte: "#FF8A3D", sur: ENCRE },
  { name: "trottoir", teinte: "#FF6FA5", sur: ENCRE },
  { name: "facettes", teinte: "#B06BFF", sur: ENCRE },
  { name: "saints", teinte: "#3DCB6C", sur: ENCRE },
  { name: "velours", teinte: "#4AA8FF", sur: ENCRE },
  { name: "entertainer", teinte: "#FFC727", sur: ENCRE },
  { name: "jingle", teinte: "#BFE9FF", sur: ENCRE },
  { name: "lac", teinte: "#5FD9CF", sur: ENCRE },
  { name: "carmen", teinte: "#F46A66", sur: ENCRE },
  { name: "montagne", teinte: "#A5E34F", sur: ENCRE },
  { name: "cancan", teinte: "#EDA4FF", sur: ENCRE },
  { name: "joie", teinte: "#FFE16B", sur: ENCRE },
  { name: "aurevoir", teinte: "#8FA8FF", sur: ENCRE },
  { name: "grace", teinte: "#FFC9A8", sur: ENCRE },
  { name: "glory", teinte: "#8CD6A6", sur: ENCRE },
  { name: "hongroise", teinte: "#FF8E8E", sur: ENCRE },
  { name: "yeuxnoirs", teinte: "#F79AB8", sur: ENCRE },
  { name: "motherless", teinte: "#9FB9DE", sur: ENCRE },
  { name: "bailey", teinte: "#FFB765", sur: ENCRE },
  { name: "minuitbleu", teinte: "#7FB2FF", sur: ENCRE },
  { name: "riverside", teinte: "#6ED3B4", sur: ENCRE },
  { name: "chariot", teinte: "#F3D27A", sur: ENCRE },
  { name: "sable", teinte: "#FFC58F", sur: ENCRE },
  { name: "zigzag", teinte: "#D7F06A", sur: ENCRE },
  { name: "mapleleaf", teinte: "#E8B07A", sur: ENCRE },
  { name: "frankie", teinte: "#F28C7E", sur: ENCRE },
  { name: "valse", teinte: "#E9A6D0", sur: ENCRE },
  { name: "brume", teinte: "#A9C7D6", sur: ENCRE },
  { name: "mybaby", teinte: "#FFCF70", sur: ENCRE },
  { name: "georgia", teinte: "#F6B48F", sur: ENCRE },
  { name: "sweetgeorgia", teinte: "#D9B08C", sur: ENCRE },
  { name: "sunnyside", teinte: "#FFE07A", sur: ENCRE },
  { name: "rhythm", teinte: "#FF9E7A", sur: ENCRE },
  { name: "embraceable", teinte: "#F3B6C8", sur: ENCRE },
  { name: "ladybegood", teinte: "#A9D8C0", sur: ENCRE },
  { name: "indiana", teinte: "#E8C27A", sur: ENCRE },
  { name: "blackbird", teinte: "#B9C7F0", sur: ENCRE },
  { name: "honeysuckle", teinte: "#F7B955", sur: ENCRE },
  { name: "softly", teinte: "#C9A6E8", sur: ENCRE },
  { name: "whoopee", teinte: "#F2C6A0", sur: ENCRE },
  { name: "misbehavin", teinte: "#E9D27C", sur: ENCRE },
  { name: "loveme", teinte: "#F29CA3", sur: ENCRE },
  { name: "stardust", teinte: "#BFD0FF", sur: ENCRE },
  { name: "charleston", teinte: "#FFD166", sur: ENCRE },
  { name: "stlouis", teinte: "#D7B48A", sur: ENCRE },
  { name: "afteryouvegone", teinte: "#F5A97F", sur: ENCRE },
  { name: "loveforsale", teinte: "#C7A0D9", sur: ENCRE },
  { name: "blueskies", teinte: "#9CCBF5", sur: ENCRE },
  { name: "quartdetour", teinte: "#A8E0B0", sur: ENCRE },
  { name: "anatole", teinte: "#F0B7A4", sur: ENCRE },
  { name: "partition-swing", teinte: "#F7C873", sur: ENCRE },
  { name: "partition-bossa", teinte: "#9FDCC0", sur: ENCRE },
  { name: "partition-manouche", teinte: "#F2A58E", sur: ENCRE },
  { name: "partition-nouvelle-orleans", teinte: "#B7E08A", sur: ENCRE },
  { name: "partition-ragtime", teinte: "#E8C27A", sur: ENCRE },
  { name: "partition-soul", teinte: "#C9B2F2", sur: ENCRE },
  { name: "partition-funk", teinte: "#FF9EC0", sur: ENCRE },
  { name: "partition-house", teinte: "#8FD8F2", sur: ENCRE },
  { name: "greensleeves", teinte: "#A9D9B5", sur: ENCRE },
  { name: "butnotforme", teinte: "#F4C58A", sur: ENCRE },
  { name: "russianlullaby", teinte: "#C5B8F2", sur: ENCRE },
  { name: "cucaracha", teinte: "#FF9F6B", sur: ENCRE },
  { name: "ritz", teinte: "#E8D28F", sur: ENCRE },
  { name: "singinrain", teinte: "#8FC9EE", sur: ENCRE },
  { name: "teafortwo", teinte: "#CFE3A0", sur: ENCRE },
  { name: "manilove", teinte: "#F2B0CB", sur: ENCRE },
  { name: "lovercome", teinte: "#FF9A8F", sur: ENCRE },
  { name: "avalon", teinte: "#9FD8DC", sur: ENCRE },
  { name: "someone", teinte: "#D5C1F5", sur: ENCRE },
  { name: "troisportes", teinte: "#FFC46B", sur: ENCRE },
  { name: "deuxfenetres", teinte: "#8FD6C0", sur: ENCRE },
  { name: "threewords", teinte: "#F2D58C", sur: ENCRE },
  { name: "whispering", teinte: "#BFE3C8", sur: ENCRE },
  { name: "dinah", teinte: "#F7B2A0", sur: ENCRE },
  { name: "tigerrag", teinte: "#FFA24D", sur: ENCRE },
  { name: "myideal", teinte: "#96EEC8", sur: ENCRE },
  { name: "dreamer", teinte: "#B096EE", sur: ENCRE },
  { name: "whyborn", teinte: "#96EEBC", sur: ENCRE },
  { name: "illgetby", teinte: "#96E4EE", sur: ENCRE },
  { name: "sposin", teinte: "#EEC496", sur: ENCRE },
  { name: "diane", teinte: "#96B2EE", sur: ENCRE },
  { name: "sweetsue", teinte: "#96D9EE", sur: ENCRE },
  { name: "melancholybaby", teinte: "#99EE96", sur: ENCRE },
  { name: "newbaby", teinte: "#B596EE", sur: ENCRE },
  { name: "whydoilove", teinte: "#96EEC0", sur: ENCRE },
  { name: "paloma", teinte: "#96EED3", sur: ENCRE },
  { name: "coquette", teinte: "#96EEC3", sur: ENCRE },
  { name: "smiling", teinte: "#EEAD96", sur: ENCRE },
  { name: "anythinglove", teinte: "#96A9EE", sur: ENCRE },
  { name: "swonderful", teinte: "#BCEE96", sur: ENCRE },
  { name: "hadtobeyou", teinte: "#EEE596", sur: ENCRE },
  { name: "olmanriver", teinte: "#96EED2", sur: ENCRE },
  { name: "blueheaven", teinte: "#96EEE5", sur: ENCRE },
  { name: "always", teinte: "#96D8EE", sur: ENCRE },
  { name: "whatllido", teinte: "#9697EE", sur: ENCRE },
  { name: "exactlylikeyou", teinte: "#EEE796", sur: ENCRE },
  { name: "memoriesofyou", teinte: "#EE96C6", sur: ENCRE },
  { name: "somebodylovesme", teinte: "#96EEC7", sur: ENCRE },
  { name: "meantome", teinte: "#969FEE", sur: ENCRE },
  { name: "sweetlorraine", teinte: "#EE96BA", sur: ENCRE },
  { name: "lovindatman", teinte: "#EE96DE", sur: ENCRE },
  { name: "someofthesedays", teinte: "#D196EE", sur: ENCRE },
  { name: "fascinating", teinte: "#96EEA0", sur: ENCRE },
  { name: "morethan", teinte: "#96A6EE", sur: ENCRE },
  { name: "justyou", teinte: "#96EEA4", sur: ENCRE },
  { name: "timeonmyhands", teinte: "#AB96EE", sur: ENCRE },
  { name: "dosomething", teinte: "#EE96E0", sur: ENCRE },
  { name: "manhattan", teinte: "#96EEC8", sur: ENCRE },
  { name: "blackandblue", teinte: "#96ADEE", sur: ENCRE },
  { name: "royalgarden", teinte: "#EE96E5", sur: ENCRE },
  { name: "carelesslove", teinte: "#96ABEE", sur: ENCRE },
  { name: "roseroom", teinte: "#EE9696", sur: ENCRE },
  { name: "gethappy", teinte: "#96EECF", sur: ENCRE },
  { name: "sheik", teinte: "#96EECF", sur: ENCRE },
  { name: "themthere", teinte: "#EE96EB", sur: ENCRE },
  { name: "confessin", teinte: "#EE9E96", sur: ENCRE },
  { name: "drivingcrazy", teinte: "#E3EE96", sur: ENCRE },
  { name: "seeyoudreams", teinte: "#EE96CA", sur: ENCRE },
  { name: "nobodyknows", teinte: "#EEE196", sur: ENCRE },
  { name: "chicago", teinte: "#EE9B96", sur: ENCRE },
  { name: "nagasaki", teinte: "#C896EE", sur: ENCRE },
  { name: "birthblues", teinte: "#96EECE", sur: ENCRE },
  { name: "howlong", teinte: "#96B1EE", sur: ENCRE },
  { name: "crush", teinte: "#EEAD96", sur: ENCRE },
  { name: "liza", teinte: "#EE96A6", sur: ENCRE },
  { name: "strikeup", teinte: "#EE96E7", sur: ENCRE },
  { name: "withoutasong", teinte: "#96EEBB", sur: ENCRE },
  { name: "muskrat", teinte: "#96EEBA", sur: ENCRE },
];

/** Une partition ajoutée, « partition-bossa-1x2y3z », prend la couleur de son style. */
export const themeNamed = (name: string): Theme => THEMES.find((t) => t.name === name) ?? THEMES.find((t) => name.startsWith(`${t.name}-`)) ?? THEMES[0]!;
export const themeOf = (song: SongSource): Theme => themeNamed(song.id);

/** Pose les couleurs sur un écran ; tout le reste est dans styles.css. */
export function wear(el: HTMLElement, theme: Theme): void {
  el.style.setProperty("--teinte", theme.teinte);
  el.style.setProperty("--sur", theme.sur);
}

/** Le décor, en fond d'écran immobile derrière un texte. */
export const backdrop = (theme: Theme): HTMLElement =>
  h("div", { class: "fond", aria: { hidden: "true" }, style: decorOf(theme.name) ? `background-image:url("${publicFile(decorOf(theme.name)!)}")` : "" });
