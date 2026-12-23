/** Chaque morceau a son papier de couleur, sa photo, et ses couleurs de piste. */
import type { SongSource } from "../core/notation";
import type { RoadColors } from "../render/types";
import { SONGS } from "../songs";
import { publicFile } from "../files";
import { h } from "./dom";

/** Le papier, et l'encre posée dessus. */
type Sheet = readonly [papier: string, texte: string];

export interface Theme {
  readonly name: string;
  /** Un papier par multiplicateur : la salle s'allume avec la série, et bascule au plus fort. */
  readonly sheets: readonly [Sheet, Sheet, Sheet, Sheet];
  readonly piste: string;
  readonly aigu: string;
}

const CREME = "#F6EFE2";

const THEMES = {
  vert: { sheets: [["#1F4D3D", CREME], ["#23664C", CREME], ["#2F8560", CREME], ["#F2B5A0", "#12332A"]], piste: "#12332A", aigu: "#F2A07B" },
  rose: { sheets: [["#E8A79C", "#3D1219"], ["#EF9282", "#3D1219"], ["#F47A62", "#3D1219"], ["#FFCB52", "#3D1219"]], piste: "#47161D", aigu: "#F9C86A" },
  rouge: { sheets: [["#D4452F", CREME], ["#E2542F", CREME], ["#EE6A2A", "#4A0F08"], ["#FFC53D", "#4A0F08"]], piste: "#5A140B", aigu: "#FFC53D" },
  ocre: { sheets: [["#E0A32E", "#2E1A07"], ["#EDB02F", "#2E1A07"], ["#F9C440", "#2E1A07"], ["#D4452F", CREME]], piste: "#3A2009", aigu: "#F58A55" },
  nuit: { sheets: [["#262B57", CREME], ["#323A80", CREME], ["#4250B5", CREME], ["#F4B8C4", "#161938"]], piste: "#161938", aigu: "#F2A65A" },
  petrole: { sheets: [["#17495C", CREME], ["#1B6078", CREME], ["#1F7F97", CREME], ["#F3C04B", "#0C2C39"]], piste: "#0C2C39", aigu: "#F3B54B" },
} as const satisfies Record<string, Omit<Theme, "name">>;

type Name = keyof typeof THEMES;
const NAMES = Object.keys(THEMES) as Name[];
const OF_SONG: Record<string, Name> = { saints: "ocre", velours: "nuit", entertainer: "petrole" };

export const themeNamed = (name: Name): Theme => ({ name, ...THEMES[name] });

/** Le thème d'un morceau ; ceux qui n'en ont pas choisi se partagent les papiers libres, dans l'ordre. */
export function themeOf(song: SongSource): Theme {
  const taken = new Set(Object.values(OF_SONG));
  const free = NAMES.filter((n) => !taken.has(n));
  const place = SONGS.filter((s) => !OF_SONG[s.id]).findIndex((s) => s.id === song.id);
  return themeNamed(OF_SONG[song.id] ?? free[Math.max(0, place) % free.length]!);
}

export function roadColors(theme: Theme, multiplier = 1): RoadColors {
  return { texte: theme.sheets[Math.min(4, multiplier) - 1]![1], piste: theme.piste, bloc: CREME, surBloc: theme.piste, aigu: theme.aigu, surAigu: theme.piste };
}

/** Pose les couleurs sur un écran ; tout le reste est dans styles.css. */
export function wear(el: HTMLElement, theme: Theme, multiplier = 1): void {
  const [papier, texte] = theme.sheets[Math.min(4, multiplier) - 1]!;
  const vars = { papier, texte, piste: theme.piste, bloc: CREME, aigu: theme.aigu };
  for (const [name, value] of Object.entries(vars)) el.style.setProperty(`--${name}`, value);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", papier);
}

/** Papiers dont la photo est faite. */
const PHOTOS: readonly string[] = ["vert", "rose"];

/** La photo du papier ; sans elle, il reste la couleur. */
export function photo(theme: Theme, className = ""): HTMLElement {
  if (!PHOTOS.includes(theme.name)) return h("i", { class: className });
  return h("img", { class: className, alt: "", src: publicFile(`photos/${theme.name}.webp`), draggable: false });
}
/** La même, en fond d'écran derrière le texte. */
export const backdrop = (theme: Theme): HTMLElement => h("div", { class: "photo", aria: { hidden: "true" } }, photo(theme));
