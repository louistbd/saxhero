/**
 * Les grilles du jeu libre : l'orchestre tourne en boucle, le joueur improvise. Accords courants, écrits pour le jeu.
 * Presque toutes gardent les mêmes cinq notes : une fois sous les doigts, elles servent partout.
 */
import type { SongSource } from "../core/notation";

export interface Jam {
  readonly name: string;
  /** Accords d'un tour, en notes RÉELLES, une case par mesure. */
  readonly grid: readonly string[];
  /** Notes ÉCRITES pour l'alto qui sonnent bien du début à la fin, sans la clé d'octave. */
  readonly notes: readonly string[];
  /** Morceau dont on emprunte le décor. */
  readonly decor: string;
  readonly song: SongSource;
}

type Mode = "light" | "groove" | "shout";
interface Plan {
  readonly name: string;
  readonly grid: string;
  readonly notes: string;
  readonly decor: string;
  readonly style: SongSource["style"];
  readonly bpm: number;
  readonly swing?: number;
  /** Un mot par tour. L'orchestre laisse un trou à la fin de l'avant-dernier, sauf `calm`. */
  readonly turns: readonly Mode[];
  readonly calm?: boolean;
}

function jam({ name, grid, notes, decor, style, bpm, swing = 0.5, turns, calm = false }: Plan): Jam {
  const bars = grid.split("|").map((bar) => bar.trim());
  const count = bars.length * turns.length;
  const arrangement = turns.flatMap((mode, turn) => bars.map((_, i) =>
    i < bars.length - 1 ? mode : !calm && turn === turns.length - 2 ? "break+" : `${mode}+`));
  return {
    name, notes: notes.split(" "), decor, grid: bars,
    song: {
      id: `jam-${decor}`, title: name, credit: "Grille du jeu", level: "Facile", mood: "Jeu libre", preview: { from: 1, to: bars.length },
      reed: "2", bpm, beats: 4, beatUnit: 4, swing, fifths: 0, style,
      melody: Array.from({ length: count }, () => "r:1").join(" | "), chords: turns.map(() => bars.join(" | ")).join(" | "),
      arrangement: arrangement.join(" | "), sections: [{ name, from: 1, to: count }],
    },
  };
}

/** Ré, mi, sol, la, do : la gamme à cinq notes de la mineur, qui est aussi celle de do majeur. */
const FIVE = "D4 E4 G4 A4 C5";

export const JAMS: readonly Jam[] = [
  jam({
    name: "Blues mineur", decor: "velours", style: "swing", bpm: 112, swing: 0.62, notes: FIVE, turns: ["light", "groove", "shout"],
    grid: "Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7",
  }),
  jam({
    name: "Blues", decor: "stlouis", style: "swing", bpm: 132, swing: 0.62, notes: "D4 F4 G4 Bb4 C5", turns: ["light", "groove", "shout"],
    grid: "Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Eb7 | Bb7 | G7 | C9 | F7 | Bb7 | F7",
  }),
  jam({
    name: "Bossa", decor: "indiana", style: "bossa", bpm: 132, notes: FIVE, turns: ["light", "groove", "groove", "shout"],
    grid: "Ebmaj7 | Cm7 | Abmaj7 | Bb7 | Ebmaj7 | Cm7 | Fm7 | Bb7",
  }),
  jam({
    name: "Ballade", decor: "brume", style: "swing", bpm: 72, swing: 0.6, notes: FIVE, turns: ["light", "groove"], calm: true,
    grid: "Ebmaj7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Fm7 Bb7 | Eb6 Bb7",
  }),
  jam({
    name: "Manouche", decor: "yeuxnoirs", style: "manouche", bpm: 152, swing: 0.6, notes: "D4 E4 A4 B4 C5", turns: ["light", "groove", "shout"],
    grid: "Cm6 | Cm6 | G7 | G7 | G7 | G7 | Cm6 | C7 | Fm6 | Fm6 | Cm6 | Cm6 | D7 | G7 | Cm6 | G7",
  }),
  jam({
    name: "Funk", decor: "trottoir", style: "funk", bpm: 100, notes: FIVE, turns: ["light", "groove", "groove", "shout"],
    grid: "Cm7 | F7 | Cm7 | F7 | Cm7 | F7 | Abmaj7 | G7",
  }),
  jam({
    name: "House", decor: "facettes", style: "house", bpm: 122, notes: FIVE, turns: ["light", "groove", "groove", "shout"],
    grid: "Cm7 | Abmaj7 | Ebmaj7 | Bb7 | Cm7 | Abmaj7 | Fm7 | Bb7",
  }),
];
