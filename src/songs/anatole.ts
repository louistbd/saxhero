import type { SongSource } from "../core/notation";

/**
 * « Anatole prend le train » : thème be-bop original sur un anatole en si♭ réel (sol écrit) : le thème, un solo écrit, le
 * début du thème.
 */
export const anatole: SongSource = {
  id: "anatole",
  title: "Anatole prend le train",
  credit: "Composition originale",
  level: "Difficile",
  mood: "Be-bop en marche",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | B4:4 r:8 G4:8 A4:8 B4:8 D5:4 | r:4 C5:4 A4:8 F#4:8 D4:4 |
    D5:4 r:8 B4:8 C5:8 B4:8 G#4:4 | r:4 A4:4 C5:8 A4:8 F#4:4 | G4:4 B4:8 D5:8 F5:4 D5:4 | E5:4 C5:8 G4:8 Eb5:4 C5:4 |
    B4:8 G4:8 A4:8 B4:8 C5:8 A4:8 F#4:4 | G4:4 r:4 D5:2 | B4:4 r:8 G4:8 A4:8 B4:8 D5:4 | r:4 C5:4 A4:8 F#4:8 D4:4 |
    D5:4 r:8 B4:8 C5:8 B4:8 G#4:4 | r:4 A4:4 C5:8 A4:8 F#4:4 | G4:4 B4:8 D5:8 F5:4 D5:4 | E5:4 C5:8 G4:8 Eb5:4 C5:4 |
    B4:8 G4:8 A4:8 B4:8 C5:8 A4:8 F#4:4 | G4:2 r:2 | D#5:2 B4:4 A4:4 | F#4:4 A4:4 B4:2 |
    D5:2 B4:4 G#4:4 | E4:4 G#4:4 B4:2 | C#5:2 A4:4 G4:4 | E4:4 G4:4 A4:2 |
    C5:2 A4:4 F#4:4 | D4:4 F#4:8 A4:8 C5:4 D5:4 | B4:4 r:8 G4:8 A4:8 B4:8 D5:4 | r:4 C5:4 A4:8 F#4:8 D4:4 |
    D5:4 r:8 B4:8 C5:8 B4:8 G#4:4 | r:4 A4:4 C5:8 A4:8 F#4:4 | G4:4 B4:8 D5:8 F5:4 D5:4 | E5:4 C5:8 G4:8 Eb5:4 C5:4 |
    B4:8 G4:8 A4:8 B4:8 C5:8 A4:8 F#4:4 | G4:2 r:2 | G4:8 B4:8 D5:8 B4:8 G4:4 E4:4 | A4:8 C5:8 E5:8 C5:8 A4:4 F#4:4 |
    B4:8 D5:8 F#5:8 D5:8 B4:4 G#4:4 | C5:8 E5:8 C5:8 A4:8 F#4:4 D4:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:4 | E5:8 C5:8 G4:8 E4:8 Eb4:4 G4:4 |
    B4:4 D5:4 C5:8 A4:8 F#4:8 A4:8 | G4:2 r:2 | D5:4 B4:8 D5:8 E5:4 B4:4 | C5:4 A4:8 C5:8 D5:4 F#4:4 |
    F#5:4 D5:8 B4:8 E5:8 D5:8 B4:8 G#4:8 | A4:4 C5:4 F#4:8 A4:8 C5:4 | D5:8 B4:8 G4:8 B4:8 F5:4 D5:4 | G5:4 E5:8 C5:8 Eb5:8 C5:8 G4:4 |
    D5:8 B4:8 G4:8 D4:8 F#4:4 A4:4 | G4:4 B4:4 D5:2 | B4:4 r:8 G4:8 A4:8 B4:8 D5:4 | r:4 C5:4 A4:8 F#4:8 D4:4 |
    D5:4 r:8 B4:8 C5:8 B4:8 G#4:4 | r:4 A4:4 C5:8 A4:8 F#4:4 | G4:4 B4:8 D5:8 F5:4 D5:4 | E5:4 C5:8 G4:8 Eb5:4 C5:4 |
    B4:8 G4:8 A4:8 B4:8 C5:8 A4:8 F#4:4 | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb | D7 | D7 |
    G7 | G7 | C7 | C7 |
    F7 | F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb F7 | Bb Gm7 | Cm7 F7 |
    Dm7 G7 | Cm7 F7 | Bb Bb7 | Eb Ebm6 |
    Bb F7 | Bb6`,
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
    shout | shout+ | groove | groove |
    groove | groove | groove | groove+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernier thème", from: 51, to: 58 },
  ],
};
