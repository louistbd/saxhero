import type { SongSource } from "../core/notation";

/**
 * « 'S Wonderful » (George Gershwin, 1927), en do écrit (mi♭ réel), en bossa : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const swonderful: SongSource = {
  id: "swonderful",
  title: "'S Wonderful",
  credit: "George Gershwin, 1927",
  level: "Facile",
  mood: "Bossa émerveillée",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 140,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 0,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:4. G4:8 E4:2~ | E4:1 |
    G4:4. G4:8 E4:2~ | E4:1 | G4:4. G4:8 E4:2~ | E4:2 G4:2 |
    C4:1~ | C4:2. r:4 | G4:4. G4:8 E4:2~ | E4:1 |
    G4:4. G4:8 E4:2~ | E4:1 | G4:4. G4:8 E4:2~ | E4:2 G4:2 |
    A4:1~ | A4:2 C5:2 | B4:1 | r:4 B4:4 B4:4 B4:4 |
    C#5:4. B4:8 B4:2~ | B4:1 | r:4 B4:4 B4:4 B4:4 | B4:4 B4:4 B4:4 B4:4 |
    B4:4. A4:8 A4:2~ | A4:2 Ab4:2 | G4:4. G4:8 E4:2~ | E4:1 |
    C5:4. C5:8 A4:2~ | A4:1 | r:8 C5:4. F4:4 E4:4 | G4:2 E4:2 |
    C4:1~ | C4:2. r:4 | G4:4. G4:8 E4:2~ | E4:1 |
    C5:4. C5:8 A4:2~ | A4:1 | r:8 C5:4. F4:4 E4:4 | G4:2 E4:2 |
    C4:1~ | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    Edim7 | Edim7 | Fm7 | Fm7 Bb7 |
    Eb C7 | F9 Bb7 | Bb7 | Bb7 |
    Edim7 | Edim7 | Fm7 | Fm7 Bb7 |
    Eb | Eb Am7b5 | G/D | D7/C |
    G/B | Am7 D7 | G9 | G9 |
    F9 | Bb13 Bb7 | Eb | Eb |
    Cm F9 | Cm F7 | Fm7 C7 | Fm7 Bb13 |
    Eb | Eb | Eb | Eb |
    Cm F9 | Cm F7 | Fm7 C7 | Fm7 Bb13 |
    Eb | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
