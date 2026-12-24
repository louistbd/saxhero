import type { SongSource } from "../core/notation";

/**
 * Be-bop original écrit pour le jeu, en sol écrit (si♭ réel) : trois fois le même virage de huit mesures autour d'un pont,
 * puis seize mesures de solo en croches.
 */
export const zigzag: SongSource = {
  id: "zigzag",
  title: "Zigzag",
  credit: "Composition originale, 2026",
  level: "Difficile",
  mood: "Be-bop",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 158,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 D5:8 B4:8 G4:8 G#4:8 B4:8 D5:4 | C5:8 E5:8 G5:8 E5:8 F#5:8 D5:8 r:4 |
    r:8 F#5:8 D5:8 B4:8 G#4:4 r:8 B4:8 | C5:8 A4:8 F#4:8 A4:8 D4:4 r:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:8 F5:8 | E5:8 C5:8 Bb4:8 G4:8 C#5:4 E5:4 |
    G5:8 E5:8 C5:8 A4:8 F#4:8 A4:8 C5:4 | B4:4 r:8 D5:8 G4:4 r:4 | r:8 D5:8 B4:8 G4:8 G#4:8 B4:8 D5:4 | C5:8 E5:8 G5:8 E5:8 F#5:8 D5:8 r:4 |
    r:8 F#5:8 D5:8 B4:8 G#4:4 r:8 B4:8 | C5:8 A4:8 F#4:8 A4:8 D4:4 r:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:8 F5:8 | E5:8 C5:8 Bb4:8 G4:8 C#5:4 E5:4 |
    G5:8 E5:8 C5:8 A4:8 F#4:8 A4:8 C5:4 | G4:4 r:8 D5:8 G5:4 r:4 | r:8 D#5:8 F#5:8 A5:8 G#5:4 F#5:4 | D#5:8 B4:8 A4:8 F#4:8 D#4:4 r:4 |
    r:8 G#4:8 B4:8 D5:8 C#5:4 B4:4 | G#4:8 B4:8 D5:8 E5:8 G#5:4 r:4 | r:8 C#5:8 E5:8 G5:8 F#5:4 E5:4 | C#5:8 A4:8 G4:8 E4:8 C#4:4 r:4 |
    r:8 E4:8 A4:8 C5:8 E5:8 C5:8 A4:4 | F#4:8 A4:8 C5:8 Eb5:8 D5:4 r:4 | r:8 D5:8 B4:8 G4:8 G#4:8 B4:8 D5:4 | C5:8 E5:8 G5:8 E5:8 F#5:8 D5:8 r:4 |
    r:8 F#5:8 D5:8 B4:8 G#4:4 r:8 B4:8 | C5:8 A4:8 F#4:8 A4:8 D4:4 r:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:8 F5:8 | E5:8 C5:8 Bb4:8 G4:8 C#5:4 E5:4 |
    G5:8 E5:8 C5:8 A4:8 F#4:8 A4:8 C5:4 | G4:4 r:8 D5:8 G5:4 r:4 | G4:8 B4:8 D5:8 E5:8 D5:8 B4:8 G#4:4 | A4:8 C5:8 E5:8 G5:8 F#5:8 E5:8 D5:8 C5:8 |
    B4:4 D5:8 F#5:8 E5:8 D5:8 B4:8 G#4:8 | A4:8 B4:8 C5:8 E5:8 D5:4 r:4 | r:8 B4:8 D5:8 F5:8 A5:8 F5:8 D5:8 B4:8 | C5:8 E5:8 G5:8 Bb5:8 A5:4 G5:4 |
    E5:8 G5:8 E5:8 C5:8 D5:8 C5:8 A4:8 F#4:8 | G4:4 B4:8 D5:8 G5:4 r:4 | r:4 B5:4 G5:8 E5:8 D5:8 B4:8 | C5:4 E5:8 A5:8 F#5:8 D5:8 C5:8 A4:8 |
    D5:8 B4:8 F#4:8 B4:8 G#4:8 B4:8 D5:8 E5:8 | C5:8 A4:8 G4:8 E4:8 F#4:8 A4:8 C5:4 | F5:8 D5:8 B4:8 G4:8 F4:4 G4:4 | C5:8 G4:8 C5:8 E5:8 G5:8 E5:8 C#5:8 Bb4:8 |
    A4:8 C5:8 E5:8 G5:8 F#5:4 A5:4 | G5:4 D5:8 B4:8 G4:4 r:4 | r:8 D5:8 B4:8 G4:8 G#4:8 B4:8 D5:4 | C5:8 E5:8 G5:8 E5:8 F#5:8 D5:8 r:4 |
    r:8 F#5:8 D5:8 B4:8 G#4:4 r:8 B4:8 | C5:8 A4:8 F#4:8 A4:8 D4:4 r:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:8 F5:8 | E5:8 C5:8 Bb4:8 G4:8 C#5:4 E5:4 |
    G5:8 E5:8 C5:8 A4:8 F#4:8 A4:8 C5:4 | G5:1`,
  chords: `Bb6 G7 | Cm7 F7 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6 | D7 | D7 |
    G7 | G7 | C7 | C7 |
    Cm7 | F7 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6 | Bb6 G7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb7 | Eb7 Edim7 |
    Cm7 F7 | Bb6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour du thème", from: 27, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernier thème", from: 51, to: 58 },
  ],
};
