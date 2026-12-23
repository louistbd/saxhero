/** Textes dessinés avec dièses et bémols : la police de titre n'a pas ces signes, on les prend à la musique. */
import { FONTS } from "./palette";

const SIGNS: Record<string, string> = { "♯": "\uE262", "♭": "\uE260" };
/** Taille du signe et décalage vertical, par rapport à la taille du texte. */
const SIGN_SIZE: Record<string, number> = { "♯": 1.3, "♭": 1.4 };
const SIGN_LIFT: Record<string, number> = { "♯": 0.42, "♭": 0.26 };

interface Run { readonly text: string; readonly sign: string | undefined; readonly width: number }
const UNIT = 100;
const measured = new Map<string, { runs: Run[]; width: number }>();

const fontOf = (sign: string | undefined, size: number): string =>
  sign ? `${size * SIGN_SIZE[sign]!}px ${FONTS.musique}` : `${size}px ${FONTS.titre}, sans-serif`;

/** Largeurs mesurées une fois pour toutes, à la taille 100. À n'appeler qu'après loadFonts(). */
function measure(ctx: CanvasRenderingContext2D, text: string): { runs: Run[]; width: number } {
  let found = measured.get(text);
  if (!found) {
    const font = ctx.font;
    const runs = text.split(/([♯♭])/).filter(Boolean).map((part) => {
      const sign = part in SIGNS ? part : undefined;
      ctx.font = fontOf(sign, UNIT);
      const glyph = sign ? SIGNS[sign]! : part;
      return { text: glyph, sign, width: ctx.measureText(glyph).width + (sign ? UNIT * 0.06 : 0) };
    });
    ctx.font = font;
    found = { runs, width: runs.reduce((w, r) => w + r.width, 0) };
    measured.set(text, found);
  }
  return found;
}

export const letteringWidth = (ctx: CanvasRenderingContext2D, text: string, size: number): number => (measure(ctx, text).width * size) / UNIT;

/** Écrit un nom de note ou un mot, sur la ligne de base `y`. `outline` : épaisseur d'un contour de la couleur de trait. */
export function drawLettering(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number,
  align: "left" | "center" | "right" = "center", outline = 0,
): void {
  const { runs, width } = measure(ctx, text);
  const k = size / UNIT;
  const left = x - (align === "center" ? 0.5 : align === "right" ? 1 : 0) * width * k;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const pass of outline ? ["stroke", "fill"] : ["fill"]) {
    let at = left;
    for (const run of runs) {
      ctx.font = fontOf(run.sign, size);
      const [px, py] = [at + (run.sign ? size * 0.06 : 0), y - (run.sign ? SIGN_LIFT[run.sign]! * size : 0)];
      if (pass === "stroke") {
        ctx.lineWidth = outline * 2;
        ctx.lineJoin = "round";
        ctx.strokeText(run.text, px, py);
      } else {
        ctx.fillText(run.text, px, py);
        // Un signe de musique est fin à côté d'un titre gras : on l'épaissit.
        if (run.sign) {
          const { strokeStyle } = ctx;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = size * 0.035;
          ctx.strokeText(run.text, px, py);
          ctx.strokeStyle = strokeStyle;
        }
      }
      at += run.width * k;
    }
  }
}
