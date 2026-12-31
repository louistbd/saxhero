/** Les encres : une couleur franche par décor. Elle teinte la scène, la pochette du disque et les boutons du morceau. */
import { DECORS } from "./heros-data";
import { mix, PALETTE } from "./palette";

const INKS: Readonly<Record<string, string>> = {
  auberge: "#FF7358", broadway: "#FFC21A", cabaret: "#FF77B7", cave: "#FF9438", chapelle: "#B69BFF", club: "#5CB3FF",
  concert: "#FFC94D", disco: "#C58CFF", fleuve: "#33DDB4", grotte: "#8BE04E", harlem: "#E58BFF", lac: "#38D6F0",
  metro: "#D7E83A", minuit: "#8FA6FF", parade: "#4FDE7E", paris: "#7FB6FF", place: "#FF6A4A", pont: "#45D5E6",
  rue: "#FF7E9A", salon: "#FF8F7A", saloon: "#FFAA2E", terrasse: "#A9E34B", toit: "#FF8A5C", village: "#8CD8FF", vine: "#FF6F8E",
};

/** Le décor d'un morceau. Une partition ajoutée, « partition-bossa-1x2y3z », prend celui de son style. */
export const decorOf = (song: string): string | undefined => DECORS[song] ?? DECORS[song.replace(/-[^-]*$/, "")];

/** L'encre d'un morceau : celle de son décor. */
export const inkOf = (song: string): string => INKS[decorOf(song)?.replace(/^.*\/|\.webp$/g, "") ?? ""] ?? PALETTE.or;
/** La même dans l'ombre, pour un fond. */
export const deepOf = (ink: string): string => mix(ink, PALETTE.encre, 0.74);
