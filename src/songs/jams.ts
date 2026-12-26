/**
 * Les grilles du jeu libre : l'orchestre tourne en boucle, le joueur improvise, ou rejoue des phrases dans « L'écho ». Accords courants, écrits pour le jeu.
 * Presque toutes gardent les mêmes cinq notes : une fois sous les doigts, elles servent partout.
 */
import { CALL_BARS, EXCHANGES } from "../core/echo";
import type { SongSource } from "../core/notation";

export interface Jam {
  readonly name: string;
  /** Accords d'un tour, en notes RÉELLES, une case par mesure. */
  readonly grid: readonly string[];
  /** Notes ÉCRITES pour l'alto qui sonnent bien du début à la fin, sans la clé d'octave. */
  readonly notes: readonly string[];
  /** Celles où une phrase peut se poser : la tonique, puis les autres notes de l'accord principal. */
  readonly rests: readonly string[];
  /** Morceau dont on emprunte le décor. */
  readonly decor: string;
  /** Ce qui tourne en boucle pour improviser. */
  readonly song: SongSource;
  /** La même grille, avec un début et une fin, pour « L'écho ». */
  readonly echo: SongSource;
}

type Mode = "light" | "groove" | "shout";
interface Plan {
  readonly name: string;
  readonly grid: string;
  readonly notes: string;
  readonly rests: string;
  readonly decor: string;
  readonly style: SongSource["style"];
  readonly bpm: number;
  readonly swing?: number;
  /** Un mot par tour. L'orchestre laisse un trou à la fin de l'avant-dernier, sauf `calm`. */
  readonly turns: readonly Mode[];
  readonly calm?: boolean;
}

/** Les mots de l'orchestre pour « L'écho » : il commence léger, laisse le joueur seul un instant, puis revient en force et finit. */
function echoWords(turn: number, calm: boolean): string[] {
  const talk = CALL_BARS * 2;
  /** Les échanges où l'orchestre change de force. */
  const [groove, shout] = calm ? [4, EXCHANGES] : [3, 9];
  const words = Array.from({ length: EXCHANGES * talk }, (_, bar) => {
    const exchange = Math.floor(bar / talk);
    if (bar === shout * talk - 1 && !calm) return "break+";
    return (exchange < groove ? "light" : exchange < shout ? "groove" : "shout") + ((bar + 1) % turn === 0 ? "+" : "");
  });
  return [...words, "end"];
}

function jam({ name, grid, notes, rests, decor, style, bpm, swing = 0.5, turns, calm = false }: Plan): Jam {
  const bars = grid.split("|").map((bar) => bar.trim());
  const count = bars.length * turns.length;
  const arrangement = turns.flatMap((mode, turn) => bars.map((_, i) =>
    i < bars.length - 1 ? mode : !calm && turn === turns.length - 2 ? "break+" : `${mode}+`));
  const song = (id: string, chords: readonly string[], words: readonly string[]): SongSource => ({
    id, title: name, credit: "Grille du jeu", level: "Facile", mood: "Jeu libre", preview: { from: 1, to: bars.length },
    reed: "2", bpm, beats: 4, beatUnit: 4, swing, fifths: 0, style, melody: chords.map(() => "r:1").join(" | "), chords: chords.join(" | "),
    arrangement: words.join(" | "), sections: [{ name, from: 1, to: chords.length }],
  });
  const words = echoWords(bars.length, calm);
  return {
    name, notes: notes.split(" "), rests: rests.split(" "), decor, grid: bars,
    song: song(`jam-${decor}`, Array.from({ length: count }, (_, i) => bars[i % bars.length]!), arrangement),
    echo: song(`echo-${decor}`, words.map((word, i) => (word === "end" ? bars[0]!.split(" ")[0]! : bars[i % bars.length]!)), words),
  };
}

/** Ré, mi, sol, la, do : la gamme à cinq notes de la mineur, qui est aussi celle de do majeur. */
const FIVE = "D4 E4 G4 A4 C5";
const [MINOR, MAJOR] = ["A4 E4 C5", "C5 G4 E4"];

export const JAMS: readonly Jam[] = [
  jam({
    name: "Blues mineur", decor: "velours", style: "swing", bpm: 112, swing: 0.62, notes: FIVE, rests: MINOR, turns: ["light", "groove", "shout"],
    grid: "Cm7 | Fm7 | Cm7 | Cm7 | Fm7 | Fm7 | Cm7 | Cm7 | Ab7 | G7 | Cm7 | G7",
  }),
  jam({
    name: "Blues", decor: "stlouis", style: "swing", bpm: 132, swing: 0.62, notes: "D4 F4 G4 Bb4 C5", rests: "G4 D4", turns: ["light", "groove", "shout"],
    grid: "Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Eb7 | Bb7 | G7 | C9 | F7 | Bb7 | F7",
  }),
  jam({
    name: "Bossa", decor: "indiana", style: "bossa", bpm: 132, notes: FIVE, rests: MAJOR, turns: ["light", "groove", "groove", "shout"],
    grid: "Ebmaj7 | Cm7 | Abmaj7 | Bb7 | Ebmaj7 | Cm7 | Fm7 | Bb7",
  }),
  jam({
    name: "Ballade", decor: "brume", style: "swing", bpm: 72, swing: 0.6, notes: FIVE, rests: MAJOR, turns: ["light", "groove"], calm: true,
    grid: "Ebmaj7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Fm7 Bb7 | Eb6 Bb7",
  }),
  jam({
    name: "Manouche", decor: "yeuxnoirs", style: "manouche", bpm: 152, swing: 0.6, notes: "D4 E4 A4 B4 C5", rests: MINOR, turns: ["light", "groove", "shout"],
    grid: "Cm6 | Cm6 | G7 | G7 | G7 | G7 | Cm6 | C7 | Fm6 | Fm6 | Cm6 | Cm6 | D7 | G7 | Cm6 | G7",
  }),
  jam({
    name: "Funk", decor: "trottoir", style: "funk", bpm: 100, notes: FIVE, rests: MINOR, turns: ["light", "groove", "groove", "shout"],
    grid: "Cm7 | F7 | Cm7 | F7 | Cm7 | F7 | Abmaj7 | G7",
  }),
  jam({
    name: "House", decor: "facettes", style: "house", bpm: 122, notes: FIVE, rests: MINOR, turns: ["light", "groove", "groove", "shout"],
    grid: "Cm7 | Abmaj7 | Ebmaj7 | Bb7 | Cm7 | Abmaj7 | Fm7 | Bb7",
  }),
];
