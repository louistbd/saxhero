import type { SongSource } from "../core/notation";

/**
 * « I Want to Be Happy » (Vincent Youmans, 1924), en do écrit (mi♭ réel), en hard bop : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const behappy: SongSource = {
  id: "behappy",
  title: "I Want to Be Happy",
  credit: "Vincent Youmans, 1924",
  level: "Facile",
  mood: "Hard bop heureux",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:4 G4:2 E4:4 | G4:2 E4:4 G4:4 |
    F4:4 G4:2 F4:4 | G4:2 F4:4 G4:4 | F4:4 G4:2 F4:4 | G4:2 F4:4 D5:4 |
    C5:1~ | C5:2 r:2 | E4:4 G4:2 E4:4 | G4:2 E4:4 G4:4 |
    F4:4 G4:2 F4:4 | G4:2 F4:4 G4:4 | F4:4 G4:2 F4:4 | G4:2 F4:4 D5:4 |
    C5:1~ | C5:4 r:4 r:4 r:4 | Bb4:4 C5:2 Bb4:4 | C5:2 Bb4:4 C5:4 |
    A4:4 C5:2 A4:4 | F4:1 | E4:4 G4:2 E4:4 | G4:2 E4:4 G4:4 |
    D4:1~ | D4:1 | E4:4 G4:2 E4:4 | G4:2 E4:4 G4:4 |
    F4:4 G4:2 F4:4 | G4:2 F4:4 G4:4 | F4:4 G4:2 F4:4 | G4:2 F4:4 D5:4 |
    C5:1 | r:1 | E4:4 G4:2 E4:4 | G4:2 E4:4 G4:4 |
    F4:4 G4:2 F4:4 | G4:2 F4:4 G4:4 | F4:4 G4:2 F4:4 | G4:2 F4:4 D5:4 |
    C5:1~ | C5:2~ C5:4 r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    Fm7/Bb | Bb7 | Fm7/Bb | Bb7 |
    Eb | Eb Bb7 | Eb | Eb |
    Fm7/Bb | Bb7 | Fm7/Bb | Bb7 |
    Eb | Eb Ebdim7 | Bbm7 | Eb7 Eb |
    Abmaj7 | Abm6 | Eb/Bb | Eb6/Bb |
    Fm7 Bb7 | Fm7 Bb7 | Eb | Eb |
    Fm7/Bb | Bb7 | Fm7/Bb | Bb7 |
    Eb6 Cm7 | Fm7 Bb7 | Eb | Eb |
    Fm7/Bb | Bb7 | Fm7/Bb | Bb7 |
    Eb | Eb`,
  arrangement: `drums | drums+ | groove | groove |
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
