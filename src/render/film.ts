/** Ce qu'une vidéo ajoute à la scène : le titre, les points, les touches du clavier, et le bilan de la fin. Dans le jeu, c'est la page qui les montre. */
import { drawLettering, letteringWidth } from "./lettering";
import { FONTS, PALETTE, withAlpha } from "./palette";

type Ctx = CanvasRenderingContext2D;
const { encre: INK, or: GOLD, nacre: PEARL, papier: PAPER, juste: GOOD, canard: DUCK } = PALETTE;
/** Le dessous des touches, et une touche au repos. */
const SHADE = "#0D0620";
const IDLE = "#EFE6F7";

/** Un mot de titre, cerné d'encre. S'il est trop long, il rapetisse. */
function word(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, align: "left" | "center" | "right" = "left", most = Infinity): void {
  const fit = Math.min(size, (size * most) / letteringWidth(ctx, text, size));
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  drawLettering(ctx, text, x, y, fit, align, fit * 0.1);
}
/** Une ligne de texte courant. `outline` : cernée d'encre. */
function line(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, o: { readonly align?: CanvasTextAlign; readonly outline?: boolean; readonly most?: number } = {}): void {
  const font = (px: number): string => `800 ${px}px ${FONTS.texte}, ${FONTS.signes}, sans-serif`;
  ctx.font = font(size);
  const { width } = ctx.measureText(text);
  if (o.most && width > o.most) ctx.font = font((size * o.most) / width);
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = "alphabetic";
  if (o.outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.28;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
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
const LEVELS = [PEARL, "#7FE0A8", GOLD, "#FF8B6E"] as const;
/** Le bandeau du haut, au-dessus de la partition : `height` va jusqu'à elle. */
export function drawHeader(ctx: Ctx, width: number, height: number, { title, by, points, level = 1, progress }: Header): void {
  const unit = height / 85;
  const right = width - 28 * unit;
  let room = right - 28 * unit;
  if (points !== undefined) {
    word(ctx, `×${level}`, right, 53 * unit, 36 * unit, LEVELS[level - 1]!, "right");
    word(ctx, points, right - 88 * unit, 55 * unit, 44 * unit, PEARL, "right");
    room -= 300 * unit;
  }
  word(ctx, title, 28 * unit, 42 * unit, 32 * unit, PEARL, "left", room);
  if (by) line(ctx, by, 28 * unit, 66 * unit, 17 * unit, PEARL, { outline: true, most: room });
  ctx.fillStyle = withAlpha(INK, 0.55);
  ctx.fillRect(0, height - 9 * unit, width, 7 * unit);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, height - 9 * unit, width * Math.min(1, Math.max(0, progress)), 7 * unit);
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
  word(ctx, text, x, y - (calm || t < 0.7 ? 0 : (t - 0.7) * size), size * pop, SAID[kind]);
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
const FACE: Readonly<Record<PadState, string>> = { libre: IDLE, attendue: GOLD, juste: GOOD, lever: "#93D7B9", trop: DUCK };
/** Les touches, sur leur pupitre, le coin en haut à droite en (right, top). Les groupes d'une rangée sont les mains ; `unit` : la taille d'un texte courant. */
export function drawPads(ctx: Ctx, right: number, top: number, unit: number, rows: readonly (readonly (readonly Pad[])[])[]): void {
  if (rows.length === 0) return;
  const [near, far, between, side, above, below] = [0.5, 1.7, 0.8, 1.2, 1, 1.3];
  const widthOf = (row: readonly (readonly Pad[])[]): number => row.reduce((sum, hand, i) => sum + (i ? far : 0) + hand.reduce((w, p, k) => w + p.width + (k ? near : 0), 0), 0);
  const heightOf = (row: readonly (readonly Pad[])[]): number => Math.max(...row.flat().map((p) => p.height));
  const inside = Math.max(...rows.map(widthOf));
  const [w, h] = [inside + side * 2, rows.reduce((sum, row, i) => sum + heightOf(row) + (i ? between : 0), above + below)];
  ctx.save();
  ctx.translate(right - w * unit, top);
  ctx.scale(unit, unit);
  ctx.lineWidth = 0.25;
  ctx.strokeStyle = INK;
  const shape = (x: number, y: number, width: number, height: number, radius: number, fill: string, edge = true): void => {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) ctx.stroke();
  };
  shape(0, 0, w, h, 1.6, withAlpha(INK, 0.72));
  let y = above;
  for (const row of rows) {
    const tall = heightOf(row);
    const rest = inside - widthOf(row);
    let x = side + (row.flat().some((p) => p.width === 0) ? 0 : rest / 2);
    row.forEach((hand, i) => {
      if (i) x += far;
      hand.forEach((pad, k) => {
        if (k) x += near;
        const width = pad.width || rest;
        const held = pad.state !== "attendue" && pad.state !== "libre";
        const at = y + tall - pad.height + (held ? 0.3 : 0);
        const radius = Math.min(1, pad.height * 0.3);
        shape(x, at + (held ? 0.1 : 0.4), width, pad.height, radius, SHADE, false);
        shape(x, at, width, pad.height, radius, FACE[pad.state]);
        ctx.fillStyle = pad.state === "trop" ? PEARL : INK;
        const share = pad.name ? 0.42 : 1;
        const size = Math.min(pad.height * 0.47, (width * share * 0.8) / (letteringWidth(ctx, pad.label, 1) || 1));
        drawLettering(ctx, pad.label, x + (width * share) / 2 + (pad.name ? 0.2 : 0), at + pad.height / 2 + size * 0.36, size);
        if (pad.name) {
          ctx.font = `700 0.95px ${FONTS.texte}, ${FONTS.signes}, sans-serif`;
          ctx.fillText(pad.name, x + width * share + 0.1, at + pad.height / 2 + 0.33);
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.25;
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
/** Le nom du jeu, en grand, comme à l'écran titre : une moitié jaune, une moitié blanche. */
function drawName(ctx: Ctx, cx: number, y: number, size: number): void {
  const gap = size * 0.3;
  const [sax, hero] = ["Sax", "Hero"].map((w) => letteringWidth(ctx, w, size)) as [number, number];
  const left = cx - (sax + gap + hero) / 2;
  ctx.lineJoin = "round";
  for (const [text, x, color] of [["Sax", left, GOLD], ["Hero", left + sax + gap, PEARL]] as const) {
    ctx.fillStyle = ctx.strokeStyle = INK;
    drawLettering(ctx, text, x, y + size * 0.08, size, "left", size * 0.13);
    ctx.fillStyle = color;
    drawLettering(ctx, text, x, y, size, "left", size * 0.1);
  }
}
/** La carte de fin. `age` : secondes depuis qu'elle est là. */
export function drawBill(ctx: Ctx, box: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }, bill: Bill, age: number, calm: boolean): void {
  const { x, y, width, height } = box;
  const unit = height / 490;
  const t = Math.min(1, Math.max(0, age / 0.35));
  if (t === 0) return;
  ctx.save();
  ctx.globalAlpha = t;
  if (!calm) { const k = 0.9 + 0.1 * (1 - (1 - t) ** 3); ctx.translate(x + width / 2, y + height / 2); ctx.scale(k, k); ctx.translate(-x - width / 2, -y - height / 2); }
  ctx.lineWidth = 6 * unit;
  ctx.strokeStyle = INK;
  for (const [dy, fill] of [[9 * unit, INK], [0, PAPER]] as const) {
    ctx.beginPath();
    ctx.roundRect(x, y + dy, width, height, 28 * unit);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
  const cx = x + width / 2;
  ctx.fillStyle = INK;
  const size = Math.min(44 * unit, (44 * unit * (width - 70 * unit)) / letteringWidth(ctx, bill.title, 44 * unit));
  drawLettering(ctx, bill.title, cx, y + 74 * unit, size);
  // La lettre à gauche du score : les deux ensemble restent au milieu.
  const [number, what] = bill.score;
  const wide = Math.max(letteringWidth(ctx, number, 72 * unit), letteringWidth(ctx, what, 28 * unit));
  const medal = bill.rank ? 134 * unit : 0;
  const left = cx - (medal + (medal && 34 * unit) + wide) / 2;
  const middle = y + 176 * unit;
  if (bill.rank) {
    const [mx, r] = [left + medal / 2, medal / 2];
    for (const [dy, fill] of [[8 * unit, INK], [0, bill.rank.color]] as const) {
      ctx.beginPath();
      ctx.arc(mx, middle + dy, r - 3 * unit, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(mx, middle);
    ctx.rotate((-8 * Math.PI) / 180);
    ctx.fillStyle = INK;
    drawLettering(ctx, bill.rank.letter, 0, 31 * unit, 86 * unit);
    ctx.restore();
  }
  // Sans lettre, il n'y a rien à quoi s'aligner : tout se centre.
  const [text, align] = bill.rank ? ([left + medal + 34 * unit, "left"] as const) : ([cx, "center"] as const);
  ctx.fillStyle = INK;
  drawLettering(ctx, number, text, middle + 14 * unit, 72 * unit, align);
  drawLettering(ctx, what, text, middle + 48 * unit, 28 * unit, align);
  line(ctx, bill.detail, cx, y + 292 * unit, 24 * unit, INK, { align: "center", most: width - 60 * unit });
  drawName(ctx, cx, y + 378 * unit, 74 * unit);
  line(ctx, bill.how, cx, y + 428 * unit, 20 * unit, INK, { align: "center", most: width - 60 * unit });
  line(ctx, SOUND_CREDIT, cx, y + 463 * unit, 14 * unit, withAlpha(INK, 0.75), { align: "center", most: width - 60 * unit });
  ctx.restore();
}
