import type { SongSource } from "../core/notation";

/**
 * « Strike Up the Band » (George Gershwin, 1927), en sol écrit (si♭ réel), façon Nouvelle-Orléans : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const strikeup: SongSource = {
  id: "strikeup",
  title: "Strike Up the Band",
  credit: "George Gershwin, 1927",
  level: "Facile",
  mood: "Fanfare de Broadway",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:2. D4:8 C#4:8 | D4:8 E4:4 E4:8~ E4:2~ | E4:2. D4:8 C#4:8 |
    D4:8 F4:4 F4:8~ F4:2~ | F4:2. D4:8 C#4:8 | D4:8 F#4:4 F#4:8~ F#4:2~ | F#4:2 D4:8 E4:4 D4:8 |
    G4:1~ | G4:2. G4:8 F#4:8 | G4:8 A4:4 A4:8~ A4:2 | A4:2. G4:8 F#4:8 |
    G4:8 Bb4:4 Bb4:8~ Bb4:2~ | Bb4:2. G4:8 F#4:8 | G4:8 B4:4 B4:8~ B4:2~ | B4:2 G4:8 A4:4 G4:8 |
    C5:1~ | C5:4 D5:2 C5:4 | B4:4 B4:8 G4:8 B4:4 B4:8 G4:8 | B4:2 r:8 C5:8 r:8 B4:8 |
    A4:4 A4:8 F#4:8 A4:4 A4:8 F#4:8 | A4:2 r:8 B4:8 r:8 A4:8 | G4:4 G4:8 E4:8 G4:4 G4:8 E4:8 | G4:2 G4:8 B4:8 r:8 D5:8~ |
    D5:1~ | D5:2 r:4 D4:8 C#4:8 | D4:8 E4:4 E4:8~ E4:2~ | E4:2. B4:8 A#4:8 |
    B4:8 D5:4 D5:8~ D5:2~ | D5:2. r:4 | r:4 C5:4 B4:4 A4:4 | E5:4 D5:2 B4:4 |
    G4:4 r:4 r:2 | r:2. D4:8 C#4:8 | D4:8 E4:4 E4:8~ E4:2~ | E4:2. B4:8 A#4:8 |
    B4:8 D5:4 D5:8~ D5:2~ | D5:2. r:4 | r:4 C5:4 B4:4 A4:4 | E5:4 D5:2 B4:4 |
    G4:4 r:4 r:2 | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb6 | Bb6 |
    Bdim7 | Bdim7 | F7 | F7 |
    Bb6 | Fm7 Bb7 | Eb6 | Eb6 |
    Edim7 | Edim7 | Fm7 | Bb9 |
    Eb6 | F7 | Bbmaj7 | Bbmaj7 |
    Am7 | Dm7 | Bbm7 | C7 |
    Cm7 | F7 | Bb6 | Bb6 |
    Dm7b5 | G7 | Cm7 | F9 |
    Bb6 | Cm7 F7 | Bb6 | Bb6 |
    Dm7b5 | G7 | Cm7 | F9 |
    Bb6 | Bb`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
