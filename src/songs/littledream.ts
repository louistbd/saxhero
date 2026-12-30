import type { SongSource } from "../core/notation";

/**
 * « Dream a Little Dream of Me » (Fabian Andre et Wilbur Schwandt, déposé en 1930), en sol écrit (si♭ réel), en ballade
 * : le refrain, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const littledream: SongSource = {
  id: "littledream",
  title: "Dream a Little Dream of Me",
  credit: "Fabian Andre et Wilbur Schwandt, déposé en 1930",
  level: "Moyen",
  mood: "Ballade au clair de lune",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 106,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:2 F#4:8 G4:8 F#4:8 E4:8 | G4:2 F#4:2 |
    G4:2 F#4:8 G4:8 F#4:8 E4:8 | G#4:4t B4:4t G#4:4t F4:4 E4:4 | A4:2 G4:8 A4:8 G4:8 E4:8 | A4:4t G4:4t Eb4:4t G4:2 |
    D4:8 E4:8 G4:8 A4:8 B4:4 E5:4 | D5:1 | G4:2 F#4:8 G4:8 F#4:8 E4:8 | G4:2 F#4:2 |
    G4:2 F#4:8 G4:8 F#4:8 E4:8 | G#4:4t B4:4t G#4:4t F4:4 E4:4 | A4:2 G4:8 A4:8 G4:8 E4:8 | A4:4t G4:4t Eb4:4t G4:2 |
    D4:8 E4:8 G4:8 A4:8 Bb4:4 A4:4 | G4:2 r:2 | Eb5:2 C5:4t Eb5:4t C5:4t | Bb4:4t G4:4t Bb4:4t C4:4 D4:4 |
    Eb5:2 C5:4t Eb5:4t C5:4t | Bb4:1 | Eb5:2 C5:4t Eb5:4t C5:4t | Bb4:4t G4:4t Bb4:4t C4:4 D4:4 |
    Eb5:2 Bb4:4 C5:4 | D5:1 | G4:2 F#4:8 G4:8 F#4:8 E4:8 | G4:2 F#4:2 |
    G4:2 F#4:8 G4:8 F#4:8 E4:8 | G#4:4t B4:4t G#4:4t F4:4 E4:4 | A4:2 G4:8 A4:8 G4:8 E4:8 | A4:4t G4:4t Eb4:4t G4:2 |
    D4:8 E4:8 G4:8 A4:8 Bb4:4 A4:4 | G4:1 | G4:2 F#4:8 G4:8 F#4:8 E4:8 | G4:2 F#4:2 |
    G4:2 F#4:8 G4:8 F#4:8 E4:8 | G#4:4t B4:4t G#4:4t F4:4 E4:4 | A4:2 G4:8 A4:8 G4:8 E4:8 | A4:4t G4:4t Eb4:4t G4:2 |
    D4:8 E4:8 G4:8 A4:8 Bb4:4 A4:4 | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | F#9 F9 |
    Bb | G7 | Cm | Ebm6 |
    Bb C7 | F7 | Bb | F#9 F9 |
    Bb | G7 | Cm | Ebm6 |
    Bb F9 | Bb Db9 | F# Ebm7 | Abm7 Db9 |
    F# Ebm7 | Abm7 Db9 | F# Ebm7 | Abm7 Db9 |
    F# Ebm7 | Cm7 F9 | Bb | F#9 F9 |
    Bb | G7 | Cm | Ebm6 |
    Bb F9 | Bb | Bb | F#9 F9 |
    Bb | G7 | Cm | Ebm6 |
    Bb F9 | Bb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
