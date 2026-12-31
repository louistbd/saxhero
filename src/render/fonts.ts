/** Polices du jeu : tout doit être chargé avant le premier dessin, car le Canvas n'attend pas. */
import texte from "@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2?url";
import { publicFile } from "../files";
import { FONTS } from "./palette";

const FILES: readonly (readonly [family: string, url: string, shape: FontFaceDescriptors])[] = [
  [FONTS.titre, publicFile("polices/titre.woff2"), {}],
  [FONTS.large, publicFile("polices/large.woff2"), {}],
  [FONTS.serre, publicFile("polices/serre.woff2"), {}],
  [FONTS.texte, texte, { weight: "400 800" }],
  [FONTS.signes, publicFile("polices/signes.woff2"), { unicodeRange: "U+266D-266F" }],
  [FONTS.musique, publicFile("polices/musique.woff2"), {}],
];

let loading: Promise<void> | undefined;

/** Charge les polices, une seule fois. Échoue si l'une d'elles manque. */
export function loadFonts(): Promise<void> {
  loading ??= Promise.all(
    FILES.map(async ([family, url, shape]) => {
      const face = new FontFace(family.replaceAll('"', ""), `url("${url}")`, shape);
      document.fonts.add(await face.load());
    }),
  ).then(() => undefined, (error: unknown) => {
    loading = undefined; // permet de réessayer
    throw error;
  });
  return loading;
}
