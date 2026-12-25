/**
 * Banc d'essai du dessin, hors du site construit : npx vite, puis /tools/demo-visuel.html?vue=sax&w=340&h=690
 * Paramètres : vue (sax, portee, doigtes), instrument (sax, trompette), w, h, t (instant), anime=1, calme=1, attendu,
 * appuye (clés séparées par des virgules), souffle=1, morceau, noms=0, midi, boucle=1, fixe=1,
 * papier (couleur du fond, sans #), lettres=1.
 */
import { INSTRUMENTS, isInstrument } from "../src/core/instruments";
import type { Key } from "../src/core/keys";
import { DEFAULT_BINDINGS, keyLabels } from "../src/input/bindings";
import { loadFonts } from "../src/render/fonts";
import { createSaxRenderer } from "../src/render/sax";
import { loadSax } from "../src/render/sax-images";
import { drawFingering } from "../src/render/diagram";
import { createStaffRenderer } from "../src/render/staff";
import { compileScore, makeTimeline, type SongSource } from "../src/core/notation";
import { songFor } from "../src/core/transpose";
import { frenchNameOfMidi } from "../src/core/pitch";
import type { NoteResult } from "../src/render/types";
import { saints } from "../src/songs/saints";

const q = new URLSearchParams(location.search);
const num = (name: string, fallback: number): number => Number(q.get(name) ?? fallback);
const player = q.get("instrument");
const instrument = INSTRUMENTS[isInstrument(player) ? player : "sax"];
const labels = q.has("lettres") ? keyLabels(DEFAULT_BINDINGS, instrument.id) : new Map<Key, string>();
const upright = (q.get("vue") ?? "sax") === "sax";
const w = num("w", upright ? 340 : 1400);
const h = num("h", upright ? 690 : 300);
const keys = (name: string): Set<Key> => new Set((q.get(name) ?? "").split(",").filter(Boolean) as Key[]);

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
const staff = createStaffRenderer();

/** Tout ce que la gravure doit savoir faire, dans le désordre. */
const essai: SongSource = {
  ...saints, id: "essai", title: "Essai", bpm: 72, swing: 0.5, fifths: 2,
  melody: `F#4:16 G4:16 A4:16 B4:16 C#5:8 D5:8 E5:8. F#5:16 G5:4 |
    Bb3:8 B3:8 C4:8. C#4:16 Eb4:8t F4:8t G#4:8t A4:4~ | A4:2 r:8 Bb5:8 A5:16 G5:8 E5:16 |
    D6:16 E6:16 F6:16 F#6:16 r:16 C6:16 B5:8 r:4 A5:4t F#5:8t | r:1 | D5:2. r:4 | D5:32 E5:32 F#5:32 G5:32 A5:8 C5:8 r:8 D5:2`,
  chords: "C | C | C | C | C | C | C", sections: [],
};
/** 300 notes, pour mesurer la vitesse. */
const long: SongSource = {
  ...essai, melody: Array(20).fill("F#4:16 G4:16 A4:16 B4:16 C#5:16 D5:16 E5:16 F#5:16 G5:16 F#5:16 E5:16 D5:16 C#5:16 B4:16 A4:16 G4:16").join(" | "),
  chords: Array(20).fill("C").join(" | "),
};
const song = { essai, long, saints }[q.get("morceau") ?? "essai"] ?? essai;
const timeline = makeTimeline(compileScore(songFor(song, instrument.id)), num("vitesse", 1));

function drawStaff(time: number): void {
  const results = new Map<number, NoteResult>();
  const grades = ["parfait", "bien", "raté", "juste", "parfait"] as const;
  for (const n of timeline.notes) if (n.start <= time) results.set(n.index, { outcome: grades[n.index % 5]!, at: n.start + 0.02 });
  const next = timeline.notes.findIndex((n) => n.start > time);
  staff.draw(ctx, box, {
    timeline, time, results, next, fixed: q.has("fixe"), instrument, labels,
    player: { midi: num("midi", timeline.notes[Math.max(0, next)]!.midi), blowing: q.has("souffle"), right: !q.has("midi") },
    loop: q.has("boucle") ? { from: timeline.seconds(192), to: timeline.seconds(384) } : undefined,
    showNames: q.get("noms") !== "0", showFingerings: q.get("doigtes") !== "0",
  });
}

/** Tous les doigtés, en petit et en grand. */
function drawChart(): void {
  ctx.fillStyle = "#101A54";
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center";
  const small = num("taille", 76) <= 120;
  const height = num("taille", 76);
  const width = small ? (height * 20) / 76 : (height * 98) / 242;
  let x = 12;
  let y = 24;
  for (let midi = instrument.lowest; midi <= instrument.highest; midi++)
    for (const f of instrument.fingerings(midi)) {
      if (x + width + 12 > w) { x = 12; y += height + 40; }
      ctx.fillStyle = "#F6D98A";
      ctx.font = "15px sans-serif";
      ctx.fillText(frenchNameOfMidi(midi), x + width / 2, y - 6);
      drawFingering(ctx, { x, y, width, height }, f.keys, "#101A54");
      x += width + 24;
    }
}

function draw(time: number): void {
  if (q.get("vue") === "portee") return drawStaff(time);
  if (q.get("vue") === "doigtes") return drawChart();
  ctx.fillStyle = `#${q.get("papier") ?? "1F4D3D"}`;
  ctx.fillRect(0, 0, w, h);
  sax.draw(ctx, box, {
    pressed: keys("appuye"), expected: q.has("attendu") ? keys("attendu") : undefined, labels,
    blowing: q.has("souffle"), clock: time, calm: q.has("calme"),
  });
}

await Promise.all([loadFonts(), loadSax()]);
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
