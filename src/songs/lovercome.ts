import type { SongSource } from "../core/notation";

/**
 * « Lover, Come Back to Me » (Sigmund Romberg, 1928), en sol écrit (si♭ réel) : le refrain, un solo écrit pour le jeu, puis
 * la dernière phrase. Contrôle : docs/sources.md.
 */
export const lovercome: SongSource = {
  id: "lovercome",
  title: "Lover, Come Back to Me",
  credit: "Sigmund Romberg, 1928",
  level: "Difficile",
  mood: "Swing brûlant",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | r:8 G4:8 G4:8 A4:8 B4:2 | r:8 F#4:8 F#4:8 G4:8 A4:2 |
    r:8 G4:8 G4:8 A4:8 B4:2 | r:8 E4:8 E4:8 F#4:8 G4:2 | r:8 D4:8 D4:8 E4:8 G4:8 A4:8 B4:8 D5:8 | B4:2 A4:2 |
    D4:8 E4:8 G4:4 G4:4 G4:4 | G4:2 D5:4 r:4 | r:8 G4:8 G4:8 A4:8 B4:2 | r:8 F#4:8 F#4:8 G4:8 A4:2 |
    r:8 G4:8 G4:8 A4:8 B4:2 | r:8 E4:8 E4:8 F#4:8 G4:2 | r:8 D4:8 D4:8 E4:8 G4:8 A4:8 B4:8 D5:8 | B4:2 A4:2 |
    D4:8 E4:8 G4:4 G4:4 G4:4 | G4:2 F#4:2 | E4:8 F#4:8 G4:8 A4:8 B4:8 E5:8 D#5:8 E5:8 | C5:8 E5:8 D#5:8 E5:8 B4:2 |
    B4:2 F#4:2 | G4:2 F#4:2 | E4:8 F#4:8 G4:8 A4:8 B4:8 E5:8 D#5:8 E5:8 | C5:8 E5:8 D#5:8 E5:8 B4:2 |
    B4:2 E4:8 F#4:8 G4:8 B4:8 | D5:2 A4:2 | r:8 G4:8 G4:8 A4:8 B4:2 | r:8 F#4:8 F#4:8 G4:8 A4:2 |
    r:8 G4:8 G4:8 A4:8 B4:2 | r:8 B4:8 B4:8 C5:8 D5:2 | r:8 C5:8 C5:8 D5:8 E5:8 G5:8 E5:8 C5:8 | B4:8 D5:8 B4:8 G4:8 A4:4 B4:4 |
    D4:8 E4:8 G4:4 G4:4 G4:4 | G4:2 r:2 | r:8 D4:8 G4:8 B4:8 D5:4 B4:4 | A4:8 B4:8 D#5:8 F#5:8 D#5:4 B4:4 |
    E5:4 B4:8 G4:8 E4:4 G4:4 | A4:8 C#5:8 E5:8 G5:8 Eb5:4 C5:4 | D5:8 B4:8 G4:8 D4:8 E4:4 G4:4 | C#5:8 A4:8 G4:8 E4:8 F#4:8 A4:8 C5:8 A4:8 |
    B4:4 D5:4 C5:8 G4:8 E4:4 | G4:4 B4:4 A4:8 F#4:8 D4:4 | G4:8 A4:8 B4:8 D5:8 G5:4 D5:4 | D#5:4 F#5:8 D#5:8 B4:4 A4:4 |
    r:8 E4:8 G4:8 B4:8 E5:8 D5:8 B4:8 G4:8 | C#5:4 E5:8 C#5:8 C5:8 Eb5:8 C5:8 G4:8 | B4:8 D5:8 G5:8 D5:8 B4:4 G4:4 | A4:8 C#5:8 E5:8 C#5:8 D5:8 C5:8 A4:8 F#4:8 |
    G4:8 B4:8 D5:8 B4:8 E5:4 C5:4 | B4:4 G4:4 D4:2 | r:8 G4:8 G4:8 A4:8 B4:2 | r:8 F#4:8 F#4:8 G4:8 A4:2 |
    r:8 G4:8 G4:8 A4:8 B4:2 | r:8 B4:8 B4:8 C5:8 D5:2 | r:8 C5:8 C5:8 D5:8 E5:8 G5:8 E5:8 C5:8 | B4:8 D5:8 B4:8 G4:8 A4:4 B4:4 |
    D4:8 E4:8 G4:4 G4:4 G4:4 | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | D7 |
    Gm Gm7 | C7 Ebm | Bb Gm | C7 F7 |
    Bb Ebm6 | Bb F7 | Bb | D7 |
    Gm Gm7 | C7 Ebm | Bb Gm | C7 F7 |
    Bb Ebm6 | Bb D7 | Gm | Cm Gm |
    D D7 | Eb7 D7 | Gm | Cm Gm |
    C7 | F7 F9 | Bb | D7 |
    Gm Gm7 | Abdim7 G7 | Cm Cm7 | Bb F7 |
    Bb Ebm6 | Bb F7 | Bb | D7 |
    Gm Gm7 | C7 Ebm | Bb Gm | C7 F7 |
    Bb Ebm6 | Bb F7 | Bb | D7 |
    Gm Gm7 | C7 Ebm | Bb Gm | C7 F7 |
    Bb Ebm6 | Bb D7 | Bb | D7 |
    Gm Gm7 | Abdim7 G7 | Cm Cm7 | Bb F7 |
    Bb Ebm6 | Bb6`,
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
    shout | shout+ | shout | shout |
    shout | shout | shout | shout |
    shout+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
