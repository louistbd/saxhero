import type { SongSource } from "../core/notation";

/**
 * « Liza » (George Gershwin, 1929), en do écrit (mi♭ réel), en hard bop : le refrain, puis sa dernière phrase. Contrôle
 * : docs/sources.md.
 */
export const liza: SongSource = {
  id: "liza",
  title: "Liza",
  credit: "George Gershwin, 1929",
  level: "Facile",
  mood: "Hard bop dégagé",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:2 G4:2 | A4:2 A4:2 |
    C5:2 C5:2 | D5:1 | r:4 C5:4 A4:4 F4:4 | B4:4 G4:4 E4:2 |
    r:4 A4:8 F4:8 D4:8 C4:8 B3:8 D4:8 | C4:1 | G4:2 G4:2 | A4:2 A4:2 |
    C5:2 C5:2 | D5:1 | r:4 C5:4 A4:4 F4:4 | B4:4 G4:4 E4:2 |
    r:4 A4:8 F4:8 D4:8 C4:8 B3:8 D4:8 | C4:2. r:4 | C5:1 | r:8 D5:8 C5:8 B4:8 C5:4 B4:4 |
    A4:2. E4:4 | G4:1 | A4:1 | r:8 Bb4:8 A4:8 G4:8 A4:4 G4:4 |
    F4:2. C4:4 | Eb4:2. E4:4 | G4:2 G4:2 | A4:2 A4:2 |
    C5:2 C5:2 | D5:1 | r:4 C5:4 A4:4 F4:4 | B4:4 G4:4 E4:2 |
    r:4 A4:8 F4:8 D4:8 C4:8 B3:8 D4:8 | C4:2. r:4 | G4:2 G4:2 | A4:2 A4:2 |
    C5:2 C5:2 | D5:1 | r:4 C5:4 A4:4 F4:4 | B4:4 G4:4 E4:2 |
    r:4 A4:8 F4:8 D4:8 C4:8 B3:8 D4:8 | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Bb7 | Cdim7 C7 |
    Abm6 Cdim7 | Bbm6 Eb9 | Ab Fm7 | Gm C9 |
    Fm Bb7 | Eb Fm7 | Eb Bb7 | Cdim7 C7 |
    Ab Cdim7 | Bbm6 Eb9 | Ab Fm7 | Gm C9 |
    Fm Bb7 | Eb G7 | C C7 | Cdim7 G7 |
    Cm | Cdim7 Eb7 | Ab Fm | Bbm7 Eb7 |
    Ab6 | Ebm6 Bb7 | Eb Bb7 | Cdim7 C7 |
    Abm6 Cdim7 | Bbm6 Eb9 | Ab Fm7 | Gm C9 |
    Fm Bb7 | Eb Bb7 | Eb Bb7 | Cdim7 C7 |
    Abm6 Cdim7 | Bbm6 Eb9 | Ab Fm7 | Gm C9 |
    Fm Bb7 | Eb`,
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
