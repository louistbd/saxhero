/**
 * Place des clés dans le schéma de doigté, sans dessin.
 * C'est le grand sax redressé, vu de face : les clés de paume et la table de l'auriculaire gauche
 * sont à droite, l'octave et les clés de côté à gauche, mi♭ et do sous l'annulaire droit.
 */
import type { SaxKey } from "../core/keys";

export interface DiagramShape {
  readonly key: SaxKey;
  /** Centre et demi-tailles ; `round` = cercle. */
  readonly x: number;
  readonly y: number;
  readonly hw: number;
  readonly hh: number;
  readonly round: boolean;
}

export interface DiagramLayout {
  readonly width: number;
  readonly height: number;
  readonly shapes: readonly DiagramShape[];
  /** Trait entre les deux mains. */
  readonly divider: { readonly x: number; readonly y: number; readonly hw: number };
}

const disc = (key: SaxKey, x: number, y: number, r: number): DiagramShape =>
  ({ key, x, y, hw: r, hh: r, round: true });
/** Rectangle donné par ses bords gauche et haut. */
const bar = (key: SaxKey, left: number, top: number, w: number, h: number): DiagramShape =>
  ({ key, x: left + w / 2, y: top + h / 2, hw: w / 2, hh: h / 2, round: false });

/** Petit schéma, pour suivre une note sur la portée. */
export const SMALL: DiagramLayout = {
  width: 20,
  height: 76,
  divider: { x: 10, y: 32.4, hw: 4.4 },
  shapes: [
    disc("g1", 10, 8.8, 4), disc("g2", 10, 17.8, 4), disc("g3", 10, 26.8, 4),
    disc("d1", 10, 38, 4), disc("d2", 10, 47, 4), disc("d3", 10, 56, 4),
    bar("faFourche", 5.5, 0.2, 9, 3.2),
    bar("octave", 0.2, 2, 4.4, 8.4),
    disc("bis", 2.6, 13.6, 2.3),
    bar("coteMi", 0.2, 21, 4.4, 5), bar("coteDo", 0.2, 27.2, 4.4, 5), bar("coteSib", 0.2, 33.4, 4.4, 5),
    bar("faDieseTrille", 0.2, 44.5, 4.4, 5), bar("faDieseAigu", 0.2, 51.5, 4.4, 5),
    bar("paumeFa", 15.4, 0.4, 4.4, 5), bar("paumeMib", 15.4, 6.6, 4.4, 5), bar("paumeRe", 15.4, 12.8, 4.4, 5),
    bar("solDiese", 15.4, 21, 4.4, 5), bar("doDieseGrave", 15.4, 27.2, 4.4, 5),
    bar("siGrave", 15.4, 33.4, 4.4, 5), bar("siBemolGrave", 15.4, 39.6, 4.4, 5),
    bar("cleMib", 3.5, 63, 13, 4.6), bar("cleDo", 3.5, 70.2, 13, 4.6),
  ],
};

/** Grand schéma, pour une tablature : toutes les clés, assez larges pour porter leur nom. */
export const LARGE: DiagramLayout = {
  width: 98,
  height: 242,
  divider: { x: 49, y: 110, hw: 16 },
  shapes: [
    disc("g1", 49, 34, 13), disc("g2", 49, 63, 13), disc("g3", 49, 92, 13),
    disc("d1", 49, 128, 13), disc("d2", 49, 157, 13), disc("d3", 49, 186, 13),
    bar("faFourche", 36.5, 2, 25, 14),
    bar("octave", 1, 18, 25, 20),
    disc("bis", 26.5, 49, 8),
    bar("coteMi", 1, 82, 25, 14), bar("coteDo", 1, 99, 25, 14), bar("coteSib", 1, 116, 25, 14),
    bar("faDieseTrille", 1, 143, 25, 14), bar("faDieseAigu", 1, 165, 25, 14),
    bar("paumeFa", 72, 14, 25, 14), bar("paumeMib", 72, 31, 25, 14), bar("paumeRe", 72, 48, 25, 14),
    bar("solDiese", 72, 78, 25, 14), bar("doDieseGrave", 72, 95, 25, 14),
    bar("siGrave", 72, 112, 25, 14), bar("siBemolGrave", 72, 129, 25, 14),
    bar("cleMib", 29, 207, 40, 14), bar("cleDo", 29, 225, 40, 14),
  ],
};

export const DETAILED_FROM = 120;
export const diagramLayout = (height: number): DiagramLayout => (height > DETAILED_FROM ? LARGE : SMALL);

/** Familles de clés voisines : quand l'une sert, on montre les autres en creux pour situer la bonne. */
export const FAMILIES: readonly (readonly SaxKey[])[] = [
  ["paumeFa", "paumeMib", "paumeRe"],
  ["solDiese", "doDieseGrave", "siGrave", "siBemolGrave"],
  ["coteMi", "coteDo", "coteSib"],
  ["faDieseTrille", "faDieseAigu"],
  ["cleMib", "cleDo"],
];
