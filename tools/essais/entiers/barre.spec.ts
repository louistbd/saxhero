/** Partition fixe : pendant tout un morceau, la barre jaune est à l'écran, sur la note à jouer. Pour en choisir : -g "(mapleleaf|georgia) en" */
import { SONGS } from "../../../src/songs";
import { expect, test } from "../aides";

/** Dessine le morceau de bout en bout, sans attendre, et rend ce qui ne va pas. Tout se lit dans les pixels. */
async function parcourir([id, width, height]: readonly [string, number, number]): Promise<string[]> {
  const charger = <T>(chemin: string): Promise<T> => import(chemin) as Promise<T>;
  const { SONGS } = await charger<typeof import("../../../src/songs")>("/src/songs/index.ts");
  const { compileScore, makeTimeline } = await charger<typeof import("../../../src/core/notation")>("/src/core/notation.ts");
  const { createStaffRenderer } = await charger<typeof import("../../../src/render/staff")>("/src/render/staff.ts");
  const { INSTRUMENTS } = await charger<typeof import("../../../src/core/instruments")>("/src/core/instruments.ts");
  const { stageLayout } = await charger<typeof import("../../../src/ui/stage")>("/src/ui/stage.ts");
  const timeline = makeTimeline(compileScore(SONGS.find((s) => s.id === id)!), 1);
  const [w, h] = [width, Math.round(stageLayout(width, height, true).band)];
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true }) as unknown as CanvasRenderingContext2D;
  const staff = createStaffRenderer();
  const results = new Map<number, { outcome: "parfait"; at: number }>();
  const dessiner = (time: number, next: number) => staff.draw(ctx, { x: 0, y: 0, width: w, height: h }, {
    timeline, time, results, next, player: { midi: timeline.notes[0]!.midi, blowing: false, right: true },
    fixed: true, showNames: true, showFingerings: true, instrument: INSTRUMENTS.sax, labels: new Map(),
  });
  const pixels = (x: number, y: number, large: number, haut: number): Uint8ClampedArray => ctx.getImageData(Math.round(x), Math.round(y), Math.round(large), Math.round(haut)).data;
  const defauts: string[] = [];

  // La barre se voit à tout instant, du décompte à la dernière note.
  for (let t = -2; t < timeline.duration; t += 0.15) {
    dessiner(t, 0);
    const image = pixels(0, 0, w, h);
    let largeur = 0;
    for (let x = 0; x < w; x += 2) {
      let jaunes = 0;
      for (let y = 4; y < h; y += 8) { const i = (y * w + x) * 4; if (image[i]! > 230 && image[i]! - image[i + 2]! > 60) jaunes++; }
      if (jaunes > (h / 8) * 0.4) largeur += 2;
    }
    if (largeur < 16) defauts.push(`pas de barre à ${t.toFixed(2)} s`);
  }

  // Au début de chaque note : elle est sous la barre, en vert parce que jouée. La suivante de la ligne se lit une demi-seconde avant son tour, même encore un peu grise.
  for (const [i, n] of timeline.notes.entries()) {
    results.set(i, { outcome: "parfait", at: n.start });
    const { gap, noteX, noteY } = dessiner(n.start + 0.001, i + 1);
    const x = noteX(i);
    if (x < 0 || x > w) defauts.push(`note ${i} hors de l'écran`);
    const bord = pixels(x - gap * 0.95, 0, 1, h);
    let jaunes = 0;
    for (let k = 0; k < bord.length; k += 4) if (bord[k]! > 230 && bord[k]! - bord[k + 2]! > 60) jaunes++;
    if (jaunes < h * 0.4) defauts.push(`barre absente de la note ${i}`);
    const autour = (j: number): Uint8ClampedArray => pixels(noteX(j) - gap * 0.75, noteY(j) - gap * 0.55, gap * 1.5, gap * 1.1);
    const compter = (d: Uint8ClampedArray, oui: (r: number, v: number, b: number) => boolean): number => {
      let c = 0;
      for (let k = 0; k < d.length; k += 4) if (oui(d[k]!, d[k + 1]!, d[k + 2]!)) c++;
      return c;
    };
    if (compter(autour(i), (r, v) => v - r > 80) < gap * gap * 0.1) defauts.push(`note ${i} pas dessinée sous la barre, à ${n.start.toFixed(2)} s`);
    const suivante = timeline.notes[i + 1];
    if (!suivante || noteX(i + 1) <= x) continue;
    dessiner(Math.max(n.start + 0.001, suivante.start - 0.5), i + 1);
    // Une blanche ou une ronde est creuse : son trait suffit.
    if (compter(autour(i + 1), (r, v, b) => r + v + b < 420) < gap * gap * 0.06) defauts.push(`note ${i + 1} pas encore lisible, à ${n.start.toFixed(2)} s`);
  }
  return defauts;
}

for (const { id } of SONGS)
  for (const [width, height] of [[1366, 768], [1024, 640]] as const)
    test(`${id} en ${width} × ${height} : la barre jaune ne quitte jamais les notes`, async ({ page }) => {
      await page.goto("/");
      expect(await page.evaluate(parcourir, [id, width, height] as const)).toEqual([]);
    });
