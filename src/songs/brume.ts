import type { SongSource } from "../core/notation";

/**
 * Ballade originale écrite pour le jeu, en do écrit (mi♭ réel) : de longues notes, un pont, puis le thème varié en guise
 * de solo.
 */
export const brume: SongSource = {
  id: "brume",
  title: "Brume sur le quai",
  credit: "Composition originale, 2026",
  level: "Facile",
  mood: "Ballade cool",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 74,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:4 G4:4 B4:2 | A4:4. G4:8 E4:2 |
    F4:4 A4:4 C5:2 | B4:4. A4:8 F4:2 | G4:4 B4:4 D5:2 | C#5:4. B4:8 G4:2 |
    A4:4 F4:4 D4:4 G4:4 | E4:2. r:4 | C5:4 A4:4 F4:4 A4:4 | C5:4. B4:8 Ab4:2 |
    B4:4 G4:4 E4:4 G4:4 | C#5:2 A4:2 | D5:4 C5:4 A4:4 F4:4 | D5:4. C5:8 A4:2 |
    B4:4 D5:4 F4:4 A4:4 | G4:2. r:4 | E4:4 G4:8 A4:8 B4:4 D5:4 | C5:8 B4:8 A4:4 E4:2 |
    F4:8 G4:8 A4:4 C5:4 E5:4 | D5:4 B4:8 A4:8 F4:2 | G4:4 B4:4 D5:4 E5:4 | C#5:8 D5:8 C#5:8 A4:8 G4:2 |
    A4:4 F4:4 D4:4 B4:4 | C5:1`,
  chords: `Ebmaj7 Cm7 | Fm7 Bb7 | Ebmaj7 | Cm7 |
    Fm7 | Bb7 | Gm7 | C7 |
    Fm7 Bb7 | Eb6 | Abmaj7 | Abm6 |
    Gm7 | C7 | Fm7 | F7 |
    Bb7 | Bb7 | Ebmaj7 | Cm7 |
    Fm7 | Bb7 | Gm7 | C7 |
    Fm7 Bb7 | Eb6`,
  arrangement: `light | light | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | break+ | groove | groove |
    groove | groove | groove | groove |
    light+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 10 },
    { name: "Pont", from: 11, to: 18 },
    { name: "Thème varié", from: 19, to: 26 },
  ],
};
