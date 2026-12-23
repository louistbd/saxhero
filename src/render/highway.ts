/**
 * La piste : les notes arrivent du fond vers les touches. Une bande couvre les couloirs des doigts à poser,
 * et sa longueur dit combien de temps tenir. La couleur de l'octave est celle de la barre espace.
 */
import { primaryFingering } from "../core/fingerings";
import type { SaxKey } from "../core/keys";
import type { TimedNote, Timeline } from "../core/notation";
import { frenchName } from "../core/pitch";
import { chordOf, laneOfKey, lanesOf, mainKey, makeRoad, scaleAt, xAt, yAt, type Chord, type Road } from "./highway-layout";
import { drawLettering, letteringWidth, NARROW } from "./lettering";
import { mix, withAlpha } from "./palette";
import type { HighwayRenderer, HighwayView, NoteResult } from "./types";

type Ctx = CanvasRenderingContext2D;

/** Épaisseur d'une tête de note, en profondeur de piste. */
const HEAD = 0.085;
const BURST = 0.42;
const LETTER = "800";

interface Plan {
  readonly timeline: Timeline;
  readonly lanes: readonly number[];
  readonly chords: readonly Chord[];
  readonly thumb: boolean;
  /** Épaisseur de chaque tête : jamais plus que la place avant la note suivante. */
  readonly heads: readonly number[];
}

interface Frame {
  readonly ctx: Ctx;
  readonly road: Road;
  readonly view: HighwayView;
  readonly plan: Plan;
  /** Profondeur d'un instant du morceau. */
  readonly depth: (seconds: number) => number;
}

export function createHighwayRenderer(): HighwayRenderer {
  let plan: Plan | undefined;
  let roadId = "";
  let road: Road | undefined;

  return {
    draw(ctx, box, view) {
      if (box.width < 1 || box.height < 1) return;
      if (plan?.timeline !== view.timeline) {
        plan = makePlan(view.timeline);
        roadId = "";
      }
      const id = [box.x, box.y, box.width, box.height].join();
      if (!road || id !== roadId) {
        road = makeRoad(plan.lanes, box, plan.thumb);
        roadId = id;
      }
      const frame: Frame = { ctx, road, view, plan, depth: (s) => (s - view.time) / view.seconds + (view.waiting ? HEAD * 1.25 : 0) };
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.clip();
      drawRoad(frame, box.y + box.height);
      drawBeats(frame);
      drawTargets(frame);
      drawNotes(frame);
      if (!view.calm) drawBursts(frame);
      ctx.restore();
    },
    rightEdge: (depth) => (road ? xAt(road, road.half, depth) : 0),
  };
}

function makePlan(timeline: Timeline): Plan {
  const { notes } = timeline;
  const fingerings = notes.map((n) => primaryFingering(n.midi));
  const lanes = lanesOf(fingerings);
  return {
    timeline, lanes,
    chords: fingerings.map((f) => chordOf(lanes, f)),
    thumb: fingerings.some((f) => f.has("octave")),
    heads: notes.map((n, i) => (notes[i + 1]?.start ?? Infinity) - n.start),
  };
}

/** Surface couchée sur la piste, entre deux profondeurs, aux coins adoucis. */
function patch({ ctx, road }: Pick<Frame, "ctx" | "road">, left: number, right: number, near: number, far: number, radius = 0): void {
  const [y0, y1] = [yAt(road, near), yAt(road, far)];
  const corners = [[xAt(road, left, near), y0], [xAt(road, left, far), y1], [xAt(road, right, far), y1], [xAt(road, right, near), y0]] as const;
  ctx.beginPath();
  const r = Math.min(radius * scaleAt((near + far) / 2), Math.abs(y0 - y1) / 2);
  if (r < 0.5) {
    corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  } else {
    ctx.moveTo((corners[3][0] + corners[0][0]) / 2, y0);
    corners.forEach(([x, y], i) => {
      const [nx, ny] = corners[(i + 1) % 4]!;
      ctx.arcTo(x, y, nx, ny, r);
    });
  }
  ctx.closePath();
}

function drawRoad(f: Frame, bottom: number): void {
  const { ctx, road, view } = f;
  const near = -0.6;
  ctx.fillStyle = view.colors.piste;
  patch(f, -road.half, road.half, near, 1);
  ctx.fill();
  // Un trait par couloir, qui s'efface vers le fond.
  const fade = ctx.createLinearGradient(0, road.top, 0, bottom);
  fade.addColorStop(0, withAlpha(view.colors.bloc, 0));
  fade.addColorStop(1, withAlpha(view.colors.bloc, 0.2));
  ctx.strokeStyle = fade;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  road.edges.forEach((e, i) => {
    const before = road.edges[i - 1];
    if (!before) return;
    // Entre les deux mains, l'écart est laissé libre : deux traits.
    for (const x of new Set([before.right, e.left])) {
      ctx.moveTo(xAt(road, x, near), yAt(road, near));
      ctx.lineTo(xAt(road, x, 1), yAt(road, 1));
    }
  });
  ctx.stroke();
}

function drawBeats(f: Frame): void {
  const { ctx, road, view } = f;
  const { score } = view.timeline;
  for (const m of score.measures) {
    const beats = Math.max(1, Math.round((m.ticks / view.timeline.score.measures.at(-1)!.ticks) * score.song.beats));
    for (let b = 0; b < beats; b++) {
      const d = f.depth(view.timeline.seconds(m.tick + (m.ticks * b) / beats));
      if (d < -0.35 || d > 1) continue;
      ctx.strokeStyle = withAlpha(view.colors.bloc, (b ? 0.07 : 0.22) * Math.min(1, (1 - d) * 4));
      ctx.lineWidth = (b ? 1 : 2) * scaleAt(d);
      ctx.beginPath();
      ctx.moveTo(xAt(road, -road.half, d), yAt(road, d));
      ctx.lineTo(xAt(road, road.half, d), yAt(road, d));
      ctx.stroke();
    }
  }
  if (!view.loop) return;
  // Hors du passage travaillé, la piste est éteinte.
  ctx.fillStyle = withAlpha(view.colors.piste, 0.72);
  const [from, to] = [f.depth(view.loop.from), f.depth(view.loop.to)];
  if (from > -0.6) { patch(f, -road.half, road.half, -0.6, Math.min(1, from - HEAD / 2)); ctx.fill(); }
  if (to < 1) { patch(f, -road.half, road.half, Math.max(-0.6, to), 1); ctx.fill(); }
}

/** Écrit sur une tête, au milieu d'un couloir. */
function letter({ ctx, road }: Pick<Frame, "ctx" | "road">, text: string, offset: number, depth: number, size: number): void {
  const real = Math.min(size, (road.lane * scaleAt(depth) * 0.8 * size) / letteringWidth(ctx, text, size, LETTER));
  if (real < 7) return;
  drawLettering(ctx, text, xAt(road, offset, depth), yAt(road, depth) + real * 0.35, real, "center", LETTER);
}

/** Les touches, sur la ligne de jeu. Enfoncée : pleine. */
function drawTargets(f: Frame): void {
  const { ctx, road, view, plan } = f;
  const down = new Map<number, SaxKey[]>();
  for (const k of view.pressed) {
    if (k === "octave" || (k === "g1" && view.pressed.has("bis"))) continue;
    const at = laneOfKey(road.lanes, k);
    if (at >= 0) down.set(at, [...(down.get(at) ?? []), k]);
  }
  const wanted = plan.chords[view.next];
  const size = road.lane * 0.3;
  // La note du moment sonne juste : ses touches prennent sa couleur.
  const sounding = view.timeline.notes.find((n) => n.start - 0.12 <= view.time && view.time < n.end);
  const outcome = sounding && view.results.get(sounding.index)?.outcome;
  const good = outcome !== undefined && outcome !== "raté" && view.right && view.blowing;
  const { bloc, piste, aigu } = view.colors;
  const lit = good && plan.chords[sounding!.index]!.octave ? aigu : bloc;
  road.edges.forEach((e, i) => {
    const pad = road.lane * 0.05;
    const pressed = down.get(i);
    patch(f, e.left + pad, e.right - pad, -HEAD / 2, HEAD / 2, road.lane * 0.09);
    ctx.fillStyle = pressed ? (good ? lit : mix(piste, bloc, 0.42)) : mix(piste, bloc, 0.1);
    ctx.fill();
    ctx.strokeStyle = pressed ? lit : withAlpha(bloc, 0.42);
    ctx.lineWidth = pressed ? 3 : 2;
    ctx.stroke();
    ctx.fillStyle = pressed && good ? piste : bloc;
    // En attente, un doigt de trop est barré.
    if (pressed && view.waiting && !view.right && !wanted?.keys.has(i)) {
      ctx.beginPath();
      ctx.moveTo(xAt(road, e.left + pad * 3, -HEAD * 0.32), yAt(road, -HEAD * 0.32));
      ctx.lineTo(xAt(road, e.right - pad * 3, HEAD * 0.32), yAt(road, HEAD * 0.32));
      ctx.stroke();
    }
    const keys = pressed ?? wanted?.keys.get(i) ?? [mainKey(road.lanes[i]!)];
    letter(f, keys.map((k) => view.labels.get(k) ?? "").join(" "), (e.left + e.right) / 2, 0, size);
  });
  if (!plan.thumb) return;
  const pressed = view.pressed.has("octave");
  const y = yAt(road, -HEAD / 2) + 14;
  const height = Math.min(58, road.lane * 0.5) * 0.8;
  const half = road.half - road.lane * 0.05;
  ctx.beginPath();
  ctx.roundRect(road.cx - half, y, half * 2, height, road.lane * 0.09);
  ctx.fillStyle = pressed ? view.colors.aigu : withAlpha(view.colors.bloc, 0.1);
  ctx.fill();
  ctx.strokeStyle = pressed ? view.colors.aigu : withAlpha(view.colors.aigu, 0.85);
  ctx.stroke();
  ctx.fillStyle = pressed ? view.colors.surAigu : view.colors.bloc;
  const text = view.labels.get("octave") ?? "";
  drawLettering(ctx, text, road.cx, y + height * 0.5 + height * 0.19, height * 0.52, "center", 700);
}

function drawNotes(f: Frame): void {
  const { view, plan } = f;
  const { notes } = view.timeline;
  // Du fond vers l'avant : la note proche passe par-dessus.
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i]!;
    if (f.depth(n.start) > 1.06 || f.depth(n.end) < -0.5) continue;
    drawNote(f, n, plan.chords[i]!, plan.heads[i]!, view.results.get(i));
  }
}

function drawNote(f: Frame, n: TimedNote, chord: Chord, room: number, result: NoteResult | undefined): void {
  const { ctx, road, view, plan } = f;
  const { colors } = view;
  const start = f.depth(n.start);
  const next = view.timeline.notes[n.index + 1];
  // La tenue s'arrête avant la tête suivante, pour laisser lire ses lettres.
  const end = Math.min(1, f.depth(n.end), next ? f.depth(next.start) - Math.min(HEAD, (plan.heads[n.index + 1]! / view.seconds) * 0.72) * 0.62 : Infinity);
  const hit = result !== undefined && result.outcome !== "raté";
  const missed = result?.outcome === "raté";
  const color = chord.octave ? colors.aigu : colors.bloc;
  const onColor = chord.octave ? colors.surAigu : colors.surBloc;
  const thick = Math.min(HEAD, (room / view.seconds) * 0.72);
  const hidden = view.fingeringsHiddenFrom !== undefined && n.index >= view.fingeringsHiddenFrom && !hit;
  const alpha = Math.min(1, Math.max(0, (1.06 - start) * 5)) * (missed ? 0.28 : 1);
  const open = hidden || chord.slabs.length === 0;
  // Do dièse, ou note à retrouver de mémoire : une bande vide sur toute la largeur.
  const slabs = open ? [{ from: 0, to: road.edges.length - 1 }] : chord.slabs;
  const pad = road.lane * 0.05;
  ctx.save();
  ctx.globalAlpha = alpha;

  // La tenue. Une note réussie se consume sur la ligne, à pleine couleur tant que les doigts sont justes.
  const holding = hit && view.time < n.end;
  const from = holding ? HEAD * 0.62 : start;
  if (end - from > 0.004 && (!hit || holding)) {
    ctx.fillStyle = withAlpha(color, holding ? (view.right && view.blowing ? 0.92 : 0.4) : 0.3);
    for (const s of slabs) {
      patch(f, road.edges[s.from]!.left + pad * 2.6, road.edges[s.to]!.right - pad * 2.6, from, end, road.lane * 0.05);
      if (open) { ctx.globalAlpha = alpha * 0.45; ctx.fill(); ctx.globalAlpha = alpha; } else ctx.fill();
    }
  }
  if (hit) { ctx.restore(); return; }

  const [near, far] = [start - thick / 2, start + thick / 2];
  if (chord.octave && !hidden) {
    // Le pouce : un trait d'un bord à l'autre.
    ctx.fillStyle = color;
    patch(f, -road.half, road.half, start - thick * 0.16, start + thick * 0.16, 3);
    ctx.fill();
  }
  for (const s of slabs) {
    const [left, right] = [road.edges[s.from]!.left + pad, road.edges[s.to]!.right - pad];
    if (!open) {
      // La tranche : la note a une épaisseur, comme une touche.
      ctx.save();
      ctx.translate(0, road.lane * 0.06 * scaleAt(start));
      ctx.fillStyle = mix(color, colors.piste, 0.42);
      patch(f, left, right, near, far, road.lane * 0.09);
      ctx.fill();
      ctx.restore();
    }
    patch(f, left, right, near, far, road.lane * 0.09);
    if (open) {
      ctx.fillStyle = colors.piste;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, 4 * scaleAt(start));
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  const height = yAt(road, near) - yAt(road, far);
  const size = Math.min(road.lane * 0.3 * scaleAt(start), height * 0.78);
  if (open) {
    ctx.fillStyle = color;
    letter(f, hidden ? "de mémoire" : "rien", 0, start, size);
  } else {
    ctx.fillStyle = onColor;
    for (const [at, keys] of chord.keys) {
      const e = road.edges[at]!;
      letter(f, keys.map((k) => view.labels.get(k) ?? "").join(" "), (e.left + e.right) / 2, start, size);
    }
  }
  if (view.showNames && start > -0.2) {
    ctx.fillStyle = colors.texte;
    const now = n.index === view.next;
    ctx.globalAlpha = alpha * (now ? 1 : 0.62);
    const name = Math.min(46, road.lane * 0.42) * scaleAt(start);
    drawLettering(ctx, frenchName(view.timeline.score.notes[n.index]!.pitch), xAt(road, -road.half - road.lane * 0.16, start), yAt(road, start) + name * 0.33, name, "right", NARROW);
  }
  ctx.restore();
}

/** Une note réussie : sa bande s'ouvre, et des copeaux de papier s'envolent. */
function drawBursts(f: Frame): void {
  const { ctx, road, view, plan } = f;
  for (const [i, r] of view.results) {
    const age = (view.time - r.at) / BURST;
    if (r.outcome === "raté" || age < 0 || age >= 1) continue;
    const chord = plan.chords[i]!;
    const color = chord.octave ? view.colors.aigu : view.colors.bloc;
    const slabs = chord.slabs.length > 0 ? chord.slabs : [{ from: 0, to: road.edges.length - 1 }];
    const out = 1 - (1 - age) ** 3;
    ctx.save();
    for (const s of slabs) {
      const grow = road.lane * 0.16 * out;
      ctx.globalAlpha = (1 - age) ** 1.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 7 * (1 - age) + 1;
      patch(f, road.edges[s.from]!.left - grow, road.edges[s.to]!.right + grow, -HEAD / 2 - 0.008 * out, HEAD / 2 + 0.03 * out, road.lane * 0.12);
      ctx.stroke();
    }
    const chips = { parfait: 14, bien: 7, juste: 0 }[r.outcome];
    const left = road.edges[slabs[0]!.from]!.left;
    const right = road.edges[slabs.at(-1)!.to]!.right;
    for (let c = 0; c < chips; c++) {
      // Hasard reproductible : le même copeau d'une image à l'autre.
      const a = Math.abs(Math.sin(i * 12.9898 + c * 78.233) * 43758.5453) % 1;
      const b = Math.abs(Math.sin(i * 39.346 + c * 11.135) * 24634.6345) % 1;
      const x = xAt(road, left + (right - left) * ((c + a) / chips), 0) + (b - 0.5) * road.lane * 0.8 * out;
      const rise = (0.7 + a * 1.1) * road.lane * (out - age * age * 0.55);
      ctx.save();
      ctx.globalAlpha = 1 - age * age;
      ctx.translate(x, road.hit - rise);
      ctx.rotate((a - 0.5) * 7 * (0.3 + out));
      ctx.fillStyle = c % 3 === 0 ? view.colors.aigu : view.colors.bloc;
      const side = road.lane * (0.05 + b * 0.05);
      ctx.fillRect(-side, -side / 2, side * 2, side);
      ctx.restore();
    }
    ctx.restore();
  }
}

