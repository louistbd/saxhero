/** Polices du jeu : tout doit être chargé avant le premier dessin, car le Canvas n'attend pas. */
import texte500 from "@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2?url";
import texte700 from "@fontsource/alegreya-sans/files/alegreya-sans-latin-700-normal.woff2?url";
import texte800 from "@fontsource/alegreya-sans/files/alegreya-sans-latin-800-normal.woff2?url";
import titre500 from "@fontsource/sansita-swashed/files/sansita-swashed-latin-500-normal.woff2?url";
import titre700 from "@fontsource/sansita-swashed/files/sansita-swashed-latin-700-normal.woff2?url";
import { publicFile } from "../files";
import { FONTS } from "./palette";

const FILES: readonly (readonly [family: string, weight: string, url: string])[] = [
  [FONTS.texte, "500", texte500],
  [FONTS.texte, "700", texte700],
  [FONTS.texte, "800", texte800],
  [FONTS.titre, "500", titre500],
  [FONTS.titre, "700", titre700],
  [FONTS.musique, "400", publicFile("polices/musique.woff2")],
];

let loading: Promise<void> | undefined;

/** Charge les polices, une seule fois. Échoue si l'une d'elles manque. */
export function loadFonts(): Promise<void> {
  loading ??= Promise.all(
    FILES.map(async ([family, weight, url]) => {
      const face = new FontFace(family.replaceAll('"', ""), `url("${url}")`, { weight });
      document.fonts.add(await face.load());
    }),
  ).then(() => undefined, (error: unknown) => {
    loading = undefined; // permet de réessayer
    throw error;
  });
  return loading;
}
