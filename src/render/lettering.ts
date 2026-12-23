/** Textes avec dièses et bémols : la police de texte n'a pas ces signes, on les prend à la musique. */
import { FONTS } from "./palette";

const SIGNS: Record<string, string> = { "♯": "\uE262", "♭": "\uE260" };
/** Taille du signe et décalage vertical, par rapport à la taille du texte. */
const SIGN_SIZE: Record<string, number> = { "♯": 1.12, "♭": 1.2 };
const SIGN_LIFT: Record<string, number> = { "♯": 0.38, "♭": 0.24 };

interface Run { readonly text: string; readonly sign: string | undefined; readonly width: number }
const UNIT = 100;
const measured = new Map<string, { runs: Run[]; width: number }>();

const fontOf = (sign: string | undefined, size: number, weight: number | string): string =>
  sign ? `${size * SIGN_SIZE[sign]!}px ${FONTS.musique}` : `${weight} ${size}px ${FONTS.texte}, sans-serif`;

/** Titres et noms de notes : la police de texte, étroite et grasse. */
export const NARROW = "750 condensed";

/** Largeurs mesurées une fois pour toutes, à la taille 100. À n'appeler qu'après loadFonts(). */
function measure(ctx: CanvasRenderingContext2D, text: string, weight: number | string): { runs: Run[]; width: number } {
  const id = `${weight}:${text}`;
  let found = measured.get(id);
  if (!found) {
    const font = ctx.font;
    const runs = text.split(/([♯♭])/).filter(Boolean).map((part) => {
      const sign = part in SIGNS ? part : undefined;
      ctx.font = fontOf(sign, UNIT, weight);
      const glyph = sign ? SIGNS[sign]! : part;
      return { text: glyph, sign, width: ctx.measureText(glyph).width + (sign ? UNIT * 0.05 : 0) };
    });
    ctx.font = font;
    found = { runs, width: runs.reduce((w, r) => w + r.width, 0) };
    measured.set(id, found);
  }
  return found;
}

export const letteringWidth = (ctx: CanvasRenderingContext2D, text: string, size: number, weight: number | string = 700): number =>
  (measure(ctx, text, weight).width * size) / UNIT;

/** Écrit un nom de note, sur la ligne de base `y`. */
export function drawLettering(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number,
  align: "left" | "center" | "right" = "center", weight: number | string = 700,
): void {
  const { runs, width } = measure(ctx, text, weight);
  const k = size / UNIT;
  let at = x - (align === "center" ? 0.5 : align === "right" ? 1 : 0) * width * k;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  for (const run of runs) {
    ctx.font = fontOf(run.sign, size, weight);
    ctx.fillText(run.text, at + (run.sign ? size * 0.05 : 0), y - (run.sign ? SIGN_LIFT[run.sign]! * size : 0));
    at += run.width * k;
  }
}
