import type { SongSource } from "../core/notation";

/**
 * « Runnin' Wild » (A. Harrington Gibbs, 1922), en sol écrit (si♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const runninwild: SongSource = {
  id: "runninwild",
  title: "Runnin' Wild",
  credit: "A. Harrington Gibbs, 1922",
  level: "Facile",
  mood: "Swing en cavale",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 D4:8 D4:4 D4:8~ | D4:1~ | D4:2 D4:8 D4:4 D4:8~ |
    D4:1~ | D4:2 G4:8 G4:4 G4:8~ | G4:1~ | G4:2 G4:8 G4:4 D4:8~ |
    D4:1~ | D4:2 D4:8 D4:4 A4:8~ | A4:1~ | A4:2 A4:8 B4:4 G4:8~ |
    G4:1~ | G4:2 G4:8 A4:4 F#4:8~ | F#4:2 F#4:8 G4:4 E4:8~ | E4:2 E4:8 A4:4 A4:8~ |
    A4:1~ | A4:4 r:4 D4:8 D4:4 D4:8~ | D4:1~ | D4:2 D4:8 D4:4 D4:8~ |
    D4:1~ | D4:2 G4:8 G4:4 G4:8~ | G4:1~ | G4:2 G4:8 A4:4 B4:8~ |
    B4:1 | r:4 B4:4 B4:4 B4:4 | B4:2 A4:2 | r:4 B4:4 B4:8 A4:4. |
    D4:1~ | D4:2 D4:8 D4:4 D4:8~ | D4:1 | A4:2 B4:2 |
    G4:1~ | G4:4 r:4 r:2 | B4:2 A4:2 | r:4 B4:4 B4:8 A4:4. |
    D4:1~ | D4:2 D4:8 D4:4 D4:8~ | D4:1 | A4:2 B4:2 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb |
    Bb7 | Bb7 | Eb | Eb |
    Bb | Bb | F7 | F7 D7 |
    Gm | Gm Bbm | F | C7 |
    F7 | F7 | Bb | Bb |
    Bb7 | Bb7 | Eb | Eb |
    D | D G7 | C7 | F7 |
    Bb | Bb | F7 | F7 |
    Bb | Bb | C7 | F7 |
    Bb | Bb | F7 | F7 |
    Bb | Bb`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
