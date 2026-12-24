import type { SongSource } from "../core/notation";

/**
 * « The Birth of the Blues » (Ray Henderson, 1926), en do écrit (mi♭ réel), façon Nouvelle-Orléans : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const birthblues: SongSource = {
  id: "birthblues",
  title: "The Birth of the Blues",
  credit: "Ray Henderson, 1926",
  level: "Moyen",
  mood: "Naissance du blues",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 124,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:4 G4:4 Gb4:4 F4:4 | E4:2 A4:8 G4:4 F4:8~ | F4:2 B4:8 A4:4 G4:8~ |
    G4:2 C5:8 B4:4 A4:8~ | A4:2 D5:8 C5:4 B4:8~ | B4:2 B4:2~ | B4:4 B4:8 B4:8~ B4:8 C5:8 D5:4 |
    C5:1~ | C5:4 G4:4 Gb4:4 F4:4 | E4:2 A4:8 G4:4 F4:8~ | F4:2 B4:8 A4:4 G4:8~ |
    G4:2 C5:8 B4:4 A4:8~ | A4:2 D5:8 C5:4 B4:8~ | B4:2 B4:2~ | B4:4 B4:8 B4:8~ B4:8 C5:8 D5:4 |
    C5:1~ | C5:2 B4:8 C5:8 D5:8 D#5:8 | E5:2 D5:8 B4:8 D5:8 B4:8~ | B4:2 D5:8 B4:8 D5:8 B4:8~ |
    B4:2 B4:2~ | B4:2 B4:8 C5:8 D5:8 D#5:8 | E5:2 C#5:8 A4:8 C#5:8 A4:8~ | A4:2 C#5:8 A4:8 C#5:8 A4:8~ |
    A4:2 A4:2~ | A4:4 G4:4 Gb4:4 F4:4 | E4:2 A4:8 G4:4 F4:8~ | F4:2 B4:8 A4:4 G4:8~ |
    G4:2 C5:8 B4:4 A4:8~ | A4:2 D5:8 C5:4 B4:8~ | B4:2 B4:2~ | B4:4 B4:8 B4:8~ B4:8 C5:8 D5:4 |
    C5:1~ | C5:4 G4:4 Gb4:4 F4:4 | E4:2 A4:8 G4:4 F4:8~ | F4:2 B4:8 A4:4 G4:8~ |
    G4:2 C5:8 B4:4 A4:8~ | A4:2 D5:8 C5:4 B4:8~ | B4:2 B4:2~ | B4:4 B4:8 B4:8~ B4:8 C5:8 D5:4 |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Bb7 |
    Eb G7 | Ab F7 | Bb7 | Bb7 |
    Eb | Eb Bb7 | Eb | Bb7 |
    Eb G7 | Ab F7 | Bb7 | Bb7 |
    Eb | Eb | G7 Dm7b5 | G Dm7b5 |
    G G7 | Dm7 G7 | C7 | C7 |
    Cm7 F7 | Bb7 | Eb | Bb7 |
    Eb G7 | Ab F7 | Bb7 | Bb7 |
    Eb | Eb Bb7 | Eb | Bb7 |
    Eb G7 | Ab F7 | Bb7 | Bb7 |
    Eb Db7 | B7 Eb`,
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
