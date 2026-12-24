import type { SongSource } from "../core/notation";

/**
 * « Deux fenêtres » : thème modal original sur deux accords mineurs seulement (fa et la♭ réels) : le thème, un solo écrit, le
 * début du thème.
 */
export const deuxfenetres: SongSource = {
  id: "deuxfenetres",
  title: "Deux fenêtres",
  credit: "Composition originale",
  level: "Moyen",
  mood: "Jazz modal",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 136,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 D4:4 G4:4 A4:4 | C5:2. r:4 |
    r:4 B4:4 A4:4 G4:4 | A4:2. r:4 | r:4 D4:4 G4:4 A4:4 | D5:2. r:4 |
    E5:4 D5:4 B4:4 G4:4 | A4:1 | r:4 F4:4 Bb4:4 C5:4 | Eb5:2. r:4 |
    r:4 D5:4 C5:4 Bb4:4 | C5:2. r:4 | r:4 F4:4 Bb4:4 C5:4 | F5:2. r:4 |
    G5:4 F5:4 D5:4 Bb4:4 | C5:1 | r:4 D4:4 G4:4 A4:4 | C5:2. r:4 |
    r:4 B4:4 A4:4 G4:4 | A4:2. r:4 | r:4 D4:4 G4:4 A4:4 | D5:2. r:4 |
    E5:4 D5:4 B4:4 G4:4 | A4:1 | r:8 D4:8 F4:8 G4:8 A4:4 C5:4 | B4:8 A4:8 G4:8 F4:8 D4:2 |
    r:4 A4:8 C5:8 D5:4 E5:4 | F5:8 E5:8 D5:8 C5:8 A4:2 | D5:4 C5:8 A4:8 B4:4 G4:4 | A4:8 G4:8 F4:8 D4:8 E4:4 G4:4 |
    A4:8 B4:8 C5:8 D5:8 E5:8 C5:8 A4:4 | D5:2 r:2 | r:8 F4:8 Ab4:8 Bb4:8 C5:4 Eb5:4 | D5:8 C5:8 Bb4:8 Ab4:8 F4:2 |
    r:4 C5:8 Eb5:8 F5:4 G5:4 | Ab5:8 G5:8 F5:8 Eb5:8 C5:2 | F5:4 Eb5:8 C5:8 D5:4 Bb4:4 | C5:8 Bb4:8 Ab4:8 F4:8 G4:4 Bb4:4 |
    C5:8 D5:8 Eb5:8 F5:8 Eb5:8 C5:8 Bb4:4 | C5:4 Bb4:4 G4:2 | r:4 D4:4 G4:4 A4:4 | C5:2. r:4 |
    r:4 B4:4 A4:4 G4:4 | A4:2. r:4 | r:4 D4:4 G4:4 A4:4 | D5:2. r:4 |
    E5:4 D5:4 B4:4 G4:4 | A4:1 | D5:1`,
  chords: `Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Abm7 | Abm7 |
    Abm7 | Abm7 | Abm7 | Abm7 |
    Abm7 | Abm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Abm7 | Abm7 |
    Abm7 | Abm7 | Abm7 | Abm7 |
    Abm7 | Abm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7 | Fm7 |
    Fm7 | Fm7 | Fm7`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Retour du thème", from: 19, to: 26 },
    { name: "Solo", from: 27, to: 42 },
    { name: "Dernier thème", from: 43, to: 51 },
  ],
};
