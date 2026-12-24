import type { SongSource } from "../core/notation";

/**
 * « Tiger Rag » (Original Dixieland Jazz Band, 1917), en sol écrit (si♭ réel) : la dernière partie, la plus connue, un solo
 * écrit pour le jeu, puis sa fin. Contrôle : docs/sources.md.
 */
export const tigerrag: SongSource = {
  id: "tigerrag",
  title: "Tiger Rag",
  credit: "Original Dixieland Jazz Band, 1917",
  level: "Moyen",
  mood: "Dixieland rugissant",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 158,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 G4:2 G4:4 | G4:2 B4:8 r:8 r:4 |
    r:4 G4:2 G4:4 | G4:2 B4:8 r:8 r:4 | r:4 G4:2 G4:4 | G4:2 B4:8 r:8 r:4 |
    r:4 G4:2 G4:4 | G4:2 D4:8 r:8 r:4 | r:4 F#4:2 F#4:4 | G4:2 A4:8 r:8 r:4 |
    r:4 F#4:2 F#4:4 | G4:2 A4:8 r:8 r:4 | r:4 F#4:2 F#4:4 | G4:2 A4:8 r:8 r:4 |
    G4:4 B3:4 C4:4 C#4:4 | D4:8 D4:8 D#4:4 E4:4 F#4:4 | r:4 G4:2 G4:4 | G4:2 B4:8 r:8 r:4 |
    r:4 G4:2 G4:4 | G4:2 B4:8 r:8 r:4 | G4:1~ | G4:4 G4:8 A4:8~ A4:8 G4:8 A4:4 |
    G4:1~ | G4:4 r:4 r:2 | r:4 Bb4:2 Bb4:4 | Bb4:2 G4:8 r:8 r:4 |
    r:4 B4:2 B4:4 | B4:2 G#4:8 r:8 r:4 | r:4 B4:4 A4:4 G4:4 | A4:8 B4:4 D5:8~ D5:4 Bb4:4 |
    G4:1~ | G4:4 r:4 r:2 | r:4 B4:8 D5:8 G5:4 D5:4 | B4:4 G4:8 B4:8 D5:2 |
    E5:8 D5:8 B4:8 G4:8 E4:4 G4:4 | D4:2 r:4 D5:4 | r:4 G4:8 A4:8 B4:4 D5:4 | E5:4 D5:8 B4:8 G4:2 |
    A4:4 C5:8 A4:8 F#4:4 D4:4 | F#4:4 A4:4 D5:2 | r:4 C5:8 D5:8 E5:4 D5:4 | C5:4 A4:8 C5:8 D5:2 |
    F#5:8 E5:8 D5:8 C5:8 A4:4 F#4:4 | D4:2 r:4 A4:4 | C5:4 C5:8 A4:8 F#4:4 A4:4 | E5:4 D5:8 C5:8 A4:4 F#4:4 |
    G4:4 B4:4 D5:4 B4:4 | A4:4 F#4:4 D4:2 | r:4 Bb4:2 Bb4:4 | Bb4:2 G4:8 r:8 r:4 |
    r:4 B4:2 B4:4 | B4:2 G#4:8 r:8 r:4 | r:4 B4:4 A4:4 G4:4 | A4:8 B4:4 D5:8~ D5:4 Bb4:4 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb |
    Bb | Bb | Bb | Bb |
    F7 | F7 | F7 | F7 |
    F7 | F7 | F7 | F7 |
    Bb | F7 | Bb | Bb |
    Bb | Bb | Bb7 | Bb7 |
    Eb | Eb | Edim7 | Edim7 |
    Bb | G7 | C7 | F7 Faug |
    Bb | Bb F7 | Bb | Bb |
    Bb | Bb | Bb | Bb |
    F7 | F7 | F7 | F7 |
    F7 | F7 | F7 | F7 |
    Bb | F7 | Edim7 | Edim7 |
    Bb | G7 | C7 | F7 Faug |
    Bb F7 | Bb`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain du tigre", from: 3, to: 18 },
    { name: "Suite et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
