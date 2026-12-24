import type { SongSource } from "../core/notation";

/**
 * « Blue Skies » (Irving Berlin, 1927), en mi mineur puis sol écrits (sol mineur et si♭ réels) : le refrain, un petit solo
 * écrit pour le jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const blueskies: SongSource = {
  id: "blueskies",
  title: "Blue Skies",
  credit: "Irving Berlin, 1927",
  level: "Moyen",
  mood: "Swing ciel bleu",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:2 B4:2 | r:2 A4:8 G4:8 A4:4 |
    B4:1 | r:2 A4:8 G4:8 A4:4 | B4:2 D4:2 | r:2 D4:8 E4:4. |
    G4:1~ | G4:1 | E4:2 B4:2 | r:2 A4:8 G4:8 A4:4 |
    B4:1 | r:2 A4:8 G4:8 A4:4 | B4:2 D4:2 | r:2 D4:8 E4:4. |
    G4:1~ | G4:1 | G4:8 A4:8 B4:8 C5:8 D5:2 | Eb5:8 D5:8 C5:4 D5:2 |
    C5:8 B4:8 A4:4 B4:2 | A4:8 G4:8 F#4:4 G4:2 | G4:8 A4:8 B4:8 C5:8 D5:2 | Eb5:8 D5:8 C5:4 D5:2 |
    C5:8 B4:8 A4:4 B4:2 | A4:4t G4:4t F#4:4t G4:4 F#4:4 | E4:2 B4:2 | r:2 A4:8 G4:8 A4:4 |
    B4:1 | r:2 A4:8 G4:8 A4:4 | B4:2 D4:2 | r:2 D4:4 E4:4 |
    G4:1~ | G4:1 | E4:4 G4:4 B4:2 | A4:4 G4:4 D#4:2 |
    G4:4 B4:4 D5:2 | C#5:4 A4:4 C5:4 Eb5:4 | D5:2 B4:4 G4:4 | E4:4 G4:4 F#4:4 A#4:4 |
    G4:2. B4:4 | D5:2 r:2 | E4:2 B4:2 | r:2 A4:8 G4:8 A4:4 |
    B4:1 | r:2 A4:8 G4:8 A4:4 | B4:2 D4:2 | r:2 D4:4 E4:4 |
    G4:1~ | G4:1`,
  chords: `Gm D7/F# | Bb/F D7 | Gm | D7/F# |
    Bb/F | C9/E Ebm | Bb/F | Eb9 F7 |
    Bb | Bb | Gm | D7/F# |
    Bb/F | C9/E Ebm | Bb/F | Eb9 F7 |
    Bb | Bb | Bb | Ebm Bb |
    Ebm Bb | Ebm Bb | Bb | Ebm Bb |
    Ebm Bb | F7 D7 | Gm | D7/F# |
    Bb/F | C9/E Ebm | Bb/F | Eb9 F7 |
    Bb | Bb D7 | Gm | D7/F# |
    Bb/F | C9/E Ebm | Bb/F | Eb9 F7 |
    Bb | Bb D7 | Gm | D7/F# |
    Bb/F | C9/E Ebm | Bb/F | Eb9 F7 |
    Bb Ebm6 | Bb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
