/**
 * Banc d'essai du dessin, hors du site construit : npx vite, puis /tools/demo-visuel.html?vue=sax&w=1400&h=300
 * Paramètres : vue (sax, portee, doigtes), w, h, t (instant), anime=1, calme=1, attendu, appuye (clés séparées
 * par des virgules), souffle=1, morceau, noms=0.
 */
import { SAX_KEYS, type SaxKey } from "../src/core/keys";
import { loadFonts } from "../src/render/fonts";
import { createSaxRenderer } from "../src/render/sax";

const q = new URLSearchParams(location.search);
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback);
const w = num("w", 1400);
const h = num("h", 300);
const keys = (name: string): Set<SaxKey> => new Set((q.get(name) ?? "").split(",").filter(Boolean) as SaxKey[]);
const LETTERS = ["C", "F", "G", "D", "S", "Q", "A", "W", "<", "R", "E", "Z", "T", "J", "K", "L", "M", "ù", "U", "Y", "I", "O", ":"];
const labels = new Map(SAX_KEYS.map((k, i) => [k, LETTERS[i]!]));

const canvas = document.querySelector("canvas")!;
const ratio = devicePixelRatio;
canvas.width = w * ratio;
canvas.height = h * ratio;
canvas.style.width = `${w}px`;
canvas.style.height = `${h}px`;
const ctx = canvas.getContext("2d")!;
ctx.scale(ratio, ratio);
const box = { x: 0, y: 0, width: w, height: h };
const sax = createSaxRenderer();

function draw(time: number): void {
  sax.draw(ctx, box, {
    pressed: keys("appuye"), expected: q.has("attendu") ? keys("attendu") : undefined, labels,
    blowing: q.has("souffle"), clock: time, calm: q.has("calme"),
  });
}

await loadFonts();
const t0 = performance.now();
draw(num("t", 0));
const first = performance.now() - t0;
const t1 = performance.now();
for (let i = 0; i < 60; i++) draw(num("t", 0));
ctx.getImageData(0, 0, 1, 1);
document.title = `premier ${first.toFixed(0)} ms, suivants ${((performance.now() - t1) / 60).toFixed(2)} ms`;
document.body.dataset.pret = "1";
if (q.has("anime")) {
  const start = performance.now();
  const loop = (): void => {
    draw(num("t", 0) + (performance.now() - start) / 1000);
    requestAnimationFrame(loop);
  };
  loop();
}
