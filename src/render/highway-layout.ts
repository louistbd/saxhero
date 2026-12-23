/**
 * La piste : chaque doigt a son couloir, dans l'ordre des touches sur le clavier.
 * Tout est calculé ici, sans rien dessiner. Une profondeur de 0 est la ligne de jeu, 1 le fond de la piste.
 */
import type { Fingering, SaxKey } from "../core/keys";

/** Couloir de chaque clé : la colonne de sa touche. L'octave, au pouce, traverse toute la piste. */
const LANE: Record<Exclude<SaxKey, "octave">, number> = {
  solDiese: 0, doDieseGrave: 0, siGrave: 0, siBemolGrave: 0,
  g1: 1, bis: 1, paumeFa: 1,
  g2: 2, paumeMib: 2,
  g3: 3, paumeRe: 3, faFourche: 3,
  d1: 4, coteSib: 4, coteDo: 4,
  d2: 5, coteMi: 5,
  d3: 6, faDieseAigu: 6, faDieseTrille: 6,
  cleMib: 7, cleDo: 7,
};
/** Clé écrite sur un couloir au repos. */
const MAIN_KEY: readonly SaxKey[] = ["solDiese", "g1", "g2", "g3", "d1", "d2", "d3", "cleMib"];
const LEFT_HAND = 4;

/** Suite de couloirs voisins, bouchés par le même accord de doigts. */
export interface Slab {
  /** Rangs dans la liste des couloirs montrés, bornes comprises. */
  readonly from: number;
  readonly to: number;
}
export interface Chord {
  readonly slabs: readonly Slab[];
  /** Touches à écrire sur chaque couloir montré. */
  readonly keys: ReadonlyMap<number, readonly SaxKey[]>;
  readonly octave: boolean;
}

/** Couloirs utiles au morceau. Les trois premiers doigts sont toujours là : c'est la main gauche posée. */
export function lanesOf(fingerings: Iterable<Fingering>): number[] {
  const used = new Set([1, 2, 3]);
  for (const f of fingerings) for (const k of f) if (k !== "octave") used.add(LANE[k]);
  // Pas de trou au milieu d'une main.
  const last = Math.max(...used);
  for (let i = LEFT_HAND; i < last; i++) used.add(i);
  return [...used].sort((a, b) => a - b);
}

export const laneOfKey = (lanes: readonly number[], key: SaxKey): number => (key === "octave" ? -1 : lanes.indexOf(LANE[key]));
export const mainKey = (lane: number): SaxKey => MAIN_KEY[lane]!;

export function chordOf(lanes: readonly number[], fingering: Fingering): Chord {
  const keys = new Map<number, SaxKey[]>();
  for (const k of fingering) {
    // La touche du bis enfonce déjà la première clé.
    if (k === "octave" || (k === "g1" && fingering.has("bis"))) continue;
    const at = laneOfKey(lanes, k);
    keys.set(at, [...(keys.get(at) ?? []), k]);
  }
  const slabs: { from: number; to: number }[] = [];
  for (const at of [...keys.keys()].sort((a, b) => a - b)) {
    const last = slabs.at(-1);
    if (last && last.to === at - 1) last.to = at;
    else slabs.push({ from: at, to: at });
  }
  return { slabs, keys, octave: fingering.has("octave") };
}

/** Vue en perspective : ce qui est loin est deux fois plus petit. */
export interface Road {
  readonly lanes: readonly number[];
  /** Milieu, bord haut et ligne de jeu, en pixels. */
  readonly cx: number;
  readonly top: number;
  readonly hit: number;
  /** Largeur d'un couloir sur la ligne de jeu. */
  readonly lane: number;
  /** Bords de chaque couloir sur la ligne de jeu, depuis le milieu. */
  readonly edges: readonly { readonly left: number; readonly right: number }[];
  readonly half: number;
}

const HAND_GAP = 0.22;

export function makeRoad(lanes: readonly number[], box: { x: number; y: number; width: number; height: number }, thumb: boolean): Road {
  const both = lanes.some((l) => l < LEFT_HAND) && lanes.some((l) => l >= LEFT_HAND);
  const units = lanes.length + (both ? HAND_GAP : 0);
  // La place des noms, à gauche de la piste, est comptée des deux côtés pour rester au milieu.
  const names = Math.min(120, box.width * 0.13);
  const lane = Math.min(150, box.height * 0.21, (box.width - names * 2) / units);
  const half = (units * lane) / 2;
  const edges = lanes.map((l, i) => {
    const left = -half + i * lane + (both && l >= LEFT_HAND ? HAND_GAP * lane : 0);
    return { left, right: left + lane };
  });
  const below = lane * 0.42 + (thumb ? Math.min(58, lane * 0.5) + 14 : 0) + Math.max(18, box.height * 0.035);
  return { lanes, cx: box.x + box.width / 2, top: box.y, hit: box.y + box.height - below, lane, edges, half };
}

export const scaleAt = (depth: number): number => 1 / (1 + Math.max(-0.6, depth));
/** Hauteur à l'écran : la profondeur 1 touche le bord haut. */
export const yAt = (road: Road, depth: number): number => road.hit - (road.hit - road.top) * 2 * (1 - scaleAt(depth));
export const xAt = (road: Road, offset: number, depth: number): number => road.cx + offset * scaleAt(depth);

/** Secondes visibles entre le fond et la ligne de jeu : plus les notes sont serrées, plus la piste défile vite. */
export function visibleSeconds(starts: readonly number[], speed: number): number {
  const gap = starts.reduce((g, s, i) => (i ? Math.min(g, (s - starts[i - 1]!) * speed) : g), 1);
  return Math.min(3.2, Math.max(1.9, gap * 13)) / speed;
}
