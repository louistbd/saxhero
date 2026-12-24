import type { SongSource } from "../core/notation";

/**
 * « Dinah » (Harry Akst, 1925), en sol écrit (si♭ réel) : le refrain, un solo écrit pour le jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const dinah: SongSource = {
  id: "dinah",
  title: "Dinah",
  credit: "Harry Akst, 1925",
  level: "Moyen",
  mood: "Swing enjoué",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 134,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | D4:2 E4:2~ | E4:4 D4:8 E4:8 G4:8 A4:8 B4:4 |
    D5:8 B4:4.~ B4:2~ | B4:4 G4:8 A4:8 B4:8 G4:8 A4:8 B4:8 | D5:8 B4:4.~ B4:2~ | B4:4 A4:8 B4:8 D5:8 B4:8 A4:4 |
    G4:8 E4:4.~ E4:2 | E4:8 D4:8 D4:8 D4:8~ D4:2 | D4:2 E4:2~ | E4:4 D4:8 E4:8 G4:8 A4:8 B4:4 |
    D5:8 B4:4.~ B4:2~ | B4:4 G4:8 A4:8 B4:8 G4:8 A4:8 B4:8 | D5:8 B4:4.~ B4:2~ | B4:4 A4:8 B4:8 D5:8 B4:8 A4:8 B4:8 |
    G4:1~ | G4:4 r:4 r:2 | B4:8 G4:4 B4:8~ B4:2 | B4:8 G4:4 B4:8~ B4:2 |
    B4:8 G4:4 B4:8~ B4:2~ | B4:4 B4:4 D5:4 C5:4 | B4:8 G4:4 B4:8~ B4:2 | B4:8 G4:4 G4:8~ G4:8 A4:8 B4:4 |
    A4:1~ | A4:4 r:4 r:2 | D4:2 E4:2~ | E4:4 D4:8 E4:8 G4:8 A4:8 B4:4 |
    D5:8 B4:4.~ B4:2~ | B4:4 G4:8 A4:8 B4:8 G4:8 A4:8 B4:8 | D5:8 B4:4.~ B4:2~ | B4:4 A4:8 B4:8 D5:8 B4:8 A4:8 B4:8 |
    G4:1~ | G4:2. r:4 | r:8 D4:8 G4:8 B4:8 D5:4 B4:4 | A4:8 G4:8 E4:8 D4:8 G4:2 |
    r:4 B4:8 D5:8 E5:4 D5:4 | B4:8 G4:8 E4:8 G4:8 B4:4 G4:4 | C5:4 E5:8 C5:8 A4:4 E4:4 | F#4:8 A4:8 C5:8 D5:8 C5:8 A4:8 F#4:4 |
    G4:4 B4:4 Bb4:8 Db5:8 E5:8 Db5:8 | C5:4 A4:4 F#4:4 A4:4 | D4:2 E4:2~ | E4:4 D4:8 E4:8 G4:8 A4:8 B4:4 |
    D5:8 B4:4.~ B4:2~ | B4:4 G4:8 A4:8 B4:8 G4:8 A4:8 B4:8 | D5:8 B4:4.~ B4:2~ | B4:4 A4:8 B4:8 D5:8 B4:8 A4:8 B4:8 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb |
    Bb | Gm7 | Cm7 | F7 |
    Bb Dbdim7 | Cm7 F7 | Bb | Bb |
    Bb | Gm7 | Cm7 | F7 |
    Bb Eb7 | Bb D7 | Gm | F#aug |
    Gm7/F | Em7b5 D7 | Gm7 | C7 |
    Cm7 | F7 | Bb | Bb |
    Bb | Gm7 | Cm7 | F7 |
    Bb Eb7 | Bb F7 | Bb | Bb |
    Bb | Gm7 | Cm7 | F7 |
    Bb Dbdim7 | Cm7 F7 | Bb | Bb |
    Bb | Gm7 | Cm7 | F7 |
    Bb Eb7 | Bb6`,
  arrangement: `light | light+ | groove | groove |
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
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
