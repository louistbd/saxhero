import type { SongSource } from "../core/notation";

/**
 * « Softly, as in a Morning Sunrise » (Sigmund Romberg, 1928), en ré mineur écrit (fa mineur réel), en swing : le refrain,
 * un solo écrit pour le jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const softly: SongSource = {
  id: "softly",
  title: "Softly, as in a Morning Sunrise",
  credit: "Sigmund Romberg, 1928",
  level: "Difficile",
  mood: "Hard bop en mineur",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | D5:2 A4:2 | r:8 G4:8 A4:8 G4:8 A4:4 G4:4 |
    D5:2 F4:2 | r:8 E4:8 F4:8 E4:8 F4:4 E4:4 | A4:2 D4:2 | r:8 A4:8 Bb4:8 A4:8 F4:4 E4:4 |
    D4:1 | A4:1 | D5:2 A4:2 | r:8 G4:8 A4:8 G4:8 A4:4 G4:4 |
    D5:2 F4:2 | r:8 E4:8 F4:8 E4:8 F4:4 E4:4 | A4:2 D4:2 | r:8 A4:8 Bb4:8 A4:8 F4:4 E4:4 |
    D4:1 | r:4t E4:4t F4:4t G4:4t A4:4t Bb4:4t | C5:2 F4:2 | r:8 C5:8 D5:8 C5:8 D5:4 C5:4 |
    C5:2 F#4:2~ | F#4:4t F#4:4t G4:4t A4:4t Bb4:4t C5:4t | D5:2 G4:2 | r:8 D5:8 E5:8 D5:8 E5:4 D5:4 |
    E5:2. E5:4 | G5:4 G5:4 F5:4 E5:4 | D5:2 A4:2 | r:8 G4:8 A4:8 G4:8 A4:4 G4:4 |
    D5:2 F4:2 | r:8 E4:8 F4:8 E4:8 F4:4 E4:4 | A4:2 D4:2 | r:8 A4:8 Bb4:8 A4:8 F5:4 E5:4 |
    D5:1~ | D5:2 r:2 | r:8 A4:8 D5:8 E5:8 F5:4 D5:4 | E5:8 D5:8 Bb4:8 G4:8 A4:4 C#5:4 |
    D5:4 r:8 A4:8 F4:4 D4:4 | E4:8 G4:8 Bb4:8 D5:8 C#5:4 A4:4 | r:8 D4:8 F4:8 A4:8 C5:4 A4:4 | Bb4:8 A4:8 G4:8 E4:8 C#4:4 E4:4 |
    D4:4 F4:8 A4:8 D5:2 | r:4 E5:4 C#5:8 Bb4:8 A4:8 G4:8 | F4:4 A4:4 C5:8 D5:8 C5:8 A4:8 | G4:4 Bb4:4 E4:8 G4:8 C#5:8 E5:8 |
    F5:4 D5:8 A4:8 F4:4 A4:4 | G4:8 A4:8 Bb4:8 D5:8 C#5:4 E5:4 | D5:4 r:8 F5:8 E5:8 D5:8 C5:8 A4:8 | Bb4:8 G4:8 E4:8 G4:8 A4:4 C#5:4 |
    D5:8 A4:8 F4:8 A4:8 D4:2 | r:4 E4:8 G4:8 A4:4 C#5:4 | D5:2 A4:2 | r:8 G4:8 A4:8 G4:8 A4:4 G4:4 |
    D5:2 F4:2 | r:8 E4:8 F4:8 E4:8 F4:4 E4:4 | A4:2 D4:2 | r:8 A4:8 Bb4:8 A4:8 F5:4 E5:4 |
    D5:1~ | D5:1`,
  chords: `Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 |
    F7 | F7 | Bbm7 | Bdim7 |
    C7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Fm7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Gm7b5 C7 | Fm7 | Gm7b5 C7 |
    Fm7 | Fm6`,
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
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
