/** Ce qu'une vidéo ajoute à la scène : le titre, les points, les touches du clavier, et le bilan de la fin. Dans le jeu, c'est la page qui les montre. */
import { drawLettering, letteringWidth } from "./lettering";
import { FONTS, PALETTE, withAlpha } from "./palette";

type Ctx = CanvasRenderingContext2D;
const { encre: INK, or: GOLD, nacre: PEARL, juste: GOOD, canard: DUCK } = PALETTE;
/** Le penché des boutons et des étiquettes. */
const SLANT = Math.tan((9 * Math.PI) / 180);

type Face = "titre" | "large" | "serre" | "texte";
interface Style { readonly face?: Face; readonly align?: CanvasTextAlign; readonly most?: number }
const fontOf = (face: Face, px: number): string => `${face === "texte" ? "650 " : ""}${px}px ${FONTS[face]}, ${FONTS.signes}, ${FONTS.texte}, sans-serif`;
/** Écrit une ligne, et rend sa largeur. Plus large que `most`, elle rapetisse. */
function write(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, { face = "texte", align = "left", most = Infinity }: Style = {}): number {
  ctx.font = fontOf(face, size);
  let { width } = ctx.measureText(text);
  if (width > most) {
    ctx.font = fontOf(face, (size * most) / width);
    width = most;
  }
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  return width;
}
/** Une plaque penchée, comme les boutons du jeu. */
function slab(ctx: Ctx, x: number, y: number, width: number, height: number, color: string): void {
  const lean = (height * SLANT) / 2;
  ctx.beginPath();
  ctx.moveTo(x + lean, y);
  ctx.lineTo(x + width + lean, y);
  ctx.lineTo(x + width - lean, y + height);
  ctx.lineTo(x - lean, y + height);
  ctx.fillStyle = color;
  ctx.fill();
}

export interface Header {
  readonly title: string;
  /** Qui l'a écrit. */
  readonly by: string;
  /** Absents, on n'est pas noté : on improvise. */
  readonly points?: string;
  /** Le multiplicateur, de 1 à 4. */
  readonly level?: number;
  /** Où en est le morceau, de 0 à 1. */
  readonly progress: number;
}
/** Le bandeau du haut, au-dessus de la partition : `height` va jusqu'à elle. `ink` : l'encre du morceau. */
export function drawHeader(ctx: Ctx, width: number, height: number, ink: string, { title, by, points, level = 1, progress }: Header): void {
  const unit = height / 85;
  const right = width - 28 * unit;
  let room = right - 28 * unit;
  if (points !== undefined) {
    slab(ctx, right - 78 * unit, 18 * unit, 74 * unit, 44 * unit, [withAlpha(INK, 0.86), PEARL, ink, GOLD][level - 1]!);
    write(ctx, `×${level}`, right - 41 * unit, 51 * unit, 30 * unit, level === 1 ? PEARL : INK, { face: "large", align: "center" });
    write(ctx, points, right - 104 * unit, 57 * unit, 46 * unit, PEARL, { face: "large", align: "right" });
    room -= 340 * unit;
  }
  write(ctx, title, 28 * unit, 43 * unit, 35 * unit, PEARL, { face: "serre", most: room });
  if (by) write(ctx, by, 28 * unit, 66 * unit, 17 * unit, PEARL, { most: room });
  ctx.fillStyle = withAlpha(PEARL, 0.25);
  ctx.fillRect(0, height - 8 * unit, width, 8 * unit);
  ctx.fillStyle = ink;
  ctx.fillRect(0, height - 8 * unit, width * Math.min(1, Math.max(0, progress)), 8 * unit);
}

/** Ce que le jeu dit d'une note, comme pendant la partie. `kind` choisit la couleur. */
export type Verdict = "parfait" | "bien" | "juste" | "rate";
const SAID: Readonly<Record<Verdict, string>> = { parfait: GOLD, bien: "#7FE0A8", juste: "#9AD4FF", rate: "#E3B8FF" };
/** Combien de temps un mot reste, en secondes : au calme, il s'efface sans bouger. */
const STAYS = { calm: 0.9, lively: 0.76 } as const;
export function drawVerdict(ctx: Ctx, x: number, y: number, size: number, text: string, kind: Verdict, age: number, calm: boolean): void {
  const t = age / (calm ? STAYS.calm : STAYS.lively);
  if (!text || t < 0 || t >= 1) return;
  const pop = calm || t > 0.2 ? 1 : t < 0.1 ? 0.5 + 6.8 * t : 1.18 - 1.8 * (t - 0.1);
  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
  write(ctx, text, x, y - (calm || t < 0.7 ? 0 : (t - 0.7) * size), size * pop, SAID[kind], { face: "titre" });
  ctx.restore();
}

/** Une touche au repos, à enfoncer, tenue à raison, tenue à raison mais à lever pour la note suivante, ou de trop. */
export type PadState = "libre" | "attendue" | "juste" | "lever" | "trop";
export interface Pad {
  readonly label: string;
  /** Ce qu'elle fait, en petit à côté. */
  readonly name?: string;
  readonly state: PadState;
  /** Dans la taille d'un texte courant. Largeur 0 : toute la place qui reste dans la rangée. */
  readonly width: number;
  readonly height: number;
}
const FACE: Readonly<Record<PadState, string>> = { libre: PEARL, attendue: GOLD, juste: GOOD, lever: "#93D7B9", trop: DUCK };
/** Le côté de la touche, qu'on voit dépasser dessous tant qu'elle est levée. */
const SIDE: Readonly<Record<PadState, string>> = { libre: "#A79FBE", attendue: "#B98A00", juste: "#178A50", lever: "#5F9C80", trop: "#7A35B8" };
/** Les touches, le coin en haut à droite en (right, top). Les groupes d'une rangée sont les mains ; `unit` : la taille d'un texte courant. */
export function drawPads(ctx: Ctx, right: number, top: number, unit: number, rows: readonly (readonly (readonly Pad[])[])[]): void {
  if (rows.length === 0) return;
  const [near, far, between] = [0.5, 1.7, 0.8];
  const widthOf = (row: readonly (readonly Pad[])[]): number => row.reduce((sum, hand, i) => sum + (i ? far : 0) + hand.reduce((w, p, k) => w + p.width + (k ? near : 0), 0), 0);
  const heightOf = (row: readonly (readonly Pad[])[]): number => Math.max(...row.flat().map((p) => p.height));
  const inside = Math.max(...rows.map(widthOf));
  ctx.save();
  ctx.translate(right - inside * unit, top);
  ctx.scale(unit, unit);
  const shape = (x: number, y: number, width: number, height: number, fill: string): void => {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 0.45);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  let y = 0;
  for (const row of rows) {
    const tall = heightOf(row);
    const rest = inside - widthOf(row);
    let x = (row.flat().some((p) => p.width === 0) ? 0 : rest / 2);
    row.forEach((hand, i) => {
      if (i) x += far;
      hand.forEach((pad, k) => {
        if (k) x += near;
        const width = pad.width || rest;
        const held = pad.state !== "attendue" && pad.state !== "libre";
        const at = y + tall - pad.height + (held ? 0.3 : 0);
        shape(x, at + (held ? 0.08 : 0.32), width, pad.height, SIDE[pad.state]);
        shape(x, at, width, pad.height, FACE[pad.state]);
        ctx.fillStyle = pad.state === "trop" ? PEARL : INK;
        const share = pad.name ? 0.42 : 1;
        const size = Math.min(pad.height * 0.47, (width * share * 0.8) / (letteringWidth(ctx, pad.label, 1) || 1));
        drawLettering(ctx, pad.label, x + (width * share) / 2 + (pad.name ? 0.2 : 0), at + pad.height / 2 + size * 0.36, size);
        if (pad.name) {
          ctx.font = `700 0.95px ${FONTS.texte}, ${FONTS.signes}, sans-serif`;
          ctx.fillText(pad.name, x + width * share + 0.1, at + pad.height / 2 + 0.33);
        }
        x += width;
      });
    });
    y += tall + between;
  }
  ctx.restore();
}

export interface Bill {
  readonly title: string;
  /** La lettre et sa couleur ; absente, on n'est pas noté. */
  readonly rank?: { readonly letter: string; readonly color: string };
  /** Le grand chiffre, et ce qu'il compte. */
  readonly score: readonly [string, string];
  /** Une précision, sous le score. */
  readonly detail: string;
  /** Avec quoi on a joué. */
  readonly how: string;
}
/** Une vidéo voyage sans la page « Crédits » : elle cite elle-même les auteurs dont la licence le demande. */
export const SOUND_CREDIT = "Sons du jeu : MTG, kinwie, N. P. Brosowsky, J. Learman (CC BY, modifiés)";
/** Le nom du jeu, comme à l'écran titre : le O est un disque. Rend sa largeur. */
function drawName(ctx: Ctx, x: number, y: number, size: number, ink: string): number {
  const wide = write(ctx, "SAX HER", x, y, size, PEARL, { face: "large" });
  const r = size * 0.38;
  const [cx, cy] = [x + wide + r * 1.08, y - size * 0.345];
  for (const [radius, color] of [[r, PEARL], [r * 0.95, INK], [r * 0.44, ink], [r * 0.06, INK]] as const) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  return wide + r * 2.1;
}
/** La fin : la scène s'assombrit à droite du canard, et la lettre prend toute la place qu'elle mérite. `age` : secondes depuis qu'elle est là. */
export function drawBill(ctx: Ctx, box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }, ink: string, bill: Bill, age: number, calm: boolean): void {
  const { x, y, width, height } = box;
  const unit = height / 490;
  const t = Math.min(1, Math.max(0, age / 0.35));
  if (t === 0) return;
  ctx.save();
  ctx.globalAlpha = t;
  const night = ctx.createLinearGradient(x - 260 * unit, 0, x + 120 * unit, 0);
  night.addColorStop(0, withAlpha(INK, 0));
  night.addColorStop(1, withAlpha(INK, 0.74));
  ctx.fillStyle = night;
  ctx.fillRect(x - 260 * unit, 0, ctx.canvas.width, ctx.canvas.height);
  if (!calm) ctx.translate(40 * unit * (1 - t) ** 3, 0);
  write(ctx, bill.title, x, y + 44 * unit, 54 * unit, PEARL, { face: "serre", most: width });
  const [number, what] = bill.score;
  let left = x;
  if (bill.rank) left += write(ctx, bill.rank.letter, x - 6 * unit, y + 246 * unit, 232 * unit, bill.rank.color, { face: "large" }) + 30 * unit;
  const room = x + width - left;
  write(ctx, number, left, y + 186 * unit, 84 * unit, PEARL, { face: "large", most: room });
  write(ctx, what, left, y + 222 * unit, 26 * unit, PEARL, { face: "titre", most: room });
  slab(ctx, x + 5 * unit, y + 284 * unit, width - 10 * unit, 56 * unit, ink);
  write(ctx, bill.detail, x + 24 * unit, y + 320 * unit, 23 * unit, INK, { most: width - 50 * unit });
  drawName(ctx, x, y + 420 * unit, 60 * unit, ink);
  write(ctx, bill.how, x, y + 456 * unit, 19 * unit, PEARL, { most: width });
  write(ctx, SOUND_CREDIT, x, y + 484 * unit, 13.5 * unit, withAlpha(PEARL, 0.75), { most: width });
  ctx.restore();
}
