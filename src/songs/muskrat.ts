import type { SongSource } from "../core/notation";

/**
 * « Muskrat Ramble » (Kid Ory, 1926), en sol écrit (si♭ réel), façon Nouvelle-Orléans : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const muskrat: SongSource = {
  id: "muskrat",
  title: "Muskrat Ramble",
  credit: "Kid Ory, 1926",
  level: "Moyen",
  mood: "Dixieland qui gambade",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:8 B3:8 D4:8 G4:8~ G4:8 B3:8 D4:8 G4:8 | F#4:8 C4:8 D4:8 F#4:8~ F#4:4 r:4 |
    F#4:8 C4:8 D4:8 F#4:8~ F#4:8 C4:8 D4:8 F#4:8 | G4:8 B3:8 D4:8 G4:8~ G4:4 r:4 | G4:8 B3:8 D4:8 G4:8~ G4:8 B3:8 D4:8 G4:8 | F#4:8 C4:8 D4:8 F#4:8~ F#4:4 r:4 |
    F#4:8 F4:8 F#4:8 G4:8 F#4:8 E4:8 D4:8 C4:8 | B3:4 D4:2. | G4:8 B3:8 D4:8 G4:8~ G4:8 B3:8 D4:8 G4:8 | F#4:8 C4:8 D4:8 F#4:8~ F#4:4 r:4 |
    F#4:8 C4:8 D4:8 F#4:8~ F#4:8 C4:8 D4:8 F#4:8 | G4:8 B3:8 D4:8 G4:8~ G4:4 r:4 | E4:8 G#4:4 E4:8 G#4:4. E4:8 | A4:4 G4:8 E4:8~ E4:4 A#4:8 B4:8~ |
    B4:8 A#4:8 B4:8 A4:8 G4:8 G4:8 F#4:4 | G4:4 r:4 r:8 D4:8 D4:8 D#4:8 | E4:4 r:4 F4:4 r:4 | F#4:4 r:4 B4:4 r:4 |
    A4:4 G4:4 G4:2 | r:8 G4:8 F#4:8 G4:8 A4:8 G4:8 F#4:8 E4:8 | G4:4 F#4:8 F#4:8~ F#4:2 | r:4 A#4:8 B4:8~ B4:8 A4:8 G4:8 D4:8 |
    E4:4 D4:8 D4:8~ D4:2 | r:8 B4:4 A4:8 G4:8 G4:8 F#4:4 | E4:4 r:4 F4:4 r:4 | F#4:4. F#4:8 B4:8 A4:8 D5:8 B4:8 |
    A4:4 G4:4 G4:2 | r:8 G4:4 G4:8 F#4:8 F#4:8 F4:4 | E4:8 E4:4 E4:8 G#4:8 E4:8 G#4:4 | A4:4 G4:8 E4:8~ E4:2 |
    B4:8 B4:4 A#4:8 B4:8 G4:8 A4:4 | G4:2. r:4 | E4:4 r:4 F4:4 r:4 | F#4:4. F#4:8 B4:8 A4:8 D5:8 B4:8 |
    A4:4 G4:4 G4:2 | r:8 G4:4 G4:8 F#4:8 F#4:8 F4:4 | E4:8 E4:4 E4:8 G#4:8 E4:8 G#4:4 | A4:4 G4:8 E4:8~ E4:2 |
    B4:8 B4:4 A#4:8 B4:8 G4:8 A4:4 | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | F7 |
    F7 | Bb | Bb | Dm |
    A7 | Dm F7 | Bb | F7 |
    F7 | Bb | G7 | Cm7 B9 |
    C9 F7 | Bb | C7 E | F7 |
    Bb | Bb Gdim7 | Cm7 F7 | F7 |
    Bb | Bb | C7 E | F7 |
    Bb | Bb7 Ab7 | G7 | Cm7 |
    C7 F7 | Bb | C7 E | F7 |
    Bb | Bb7 Ab7 | G7 | Cm7 |
    C7 F7 | Bb`,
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
