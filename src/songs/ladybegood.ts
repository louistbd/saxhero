import type { SongSource } from "../core/notation";

/**
 * « Oh, Lady Be Good! » (George Gershwin, 1924), en sol écrit (si♭ réel) : le refrain, un solo be-bop écrit pour le jeu,
 * puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const ladybegood: SongSource = {
  id: "ladybegood",
  title: "Oh, Lady Be Good!",
  credit: "George Gershwin, 1924",
  level: "Moyen",
  mood: "Swing bien balancé",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | D5:2 C5:4 B4:4 | D5:2 D5:2 |
    D5:4t B4:4t G4:4t D4:2~ | D4:2 D5:2 | D5:4t C5:4t A4:4t D4:2~ | D4:2 B4:2 |
    G4:1~ | G4:2. r:4 | D5:2 C5:4 B4:4 | D5:2 D5:2 |
    D5:4t B4:4t G4:4t D4:2~ | D4:2 D5:2 | D5:4t C5:4t A4:4t D4:2~ | D4:2 B4:2 |
    G4:1~ | G4:2 r:2 | E5:1 | r:4 E5:4 E5:4 E5:4 |
    E5:2 D5:2~ | D5:2 r:2 | r:4 B4:4 B4:4 B4:4 | B4:4 B4:4 B4:4 B4:4 |
    B4:2 A4:2 | r:4 B4:4 C5:4 C#5:4 | D5:2 C5:4 B4:4 | D5:2 D5:2 |
    D5:4t B4:4t G4:4t D4:2~ | D4:2 D5:2 | D5:4t C5:4t A4:4t D4:2~ | D4:2 B4:2 |
    G4:1~ | G4:4 r:4 r:2 | r:8 D4:8 G4:8 A4:8 B4:4 D5:4 | E5:8 D5:8 Bb4:8 G4:8 E4:4 G4:4 |
    r:8 B4:8 D5:8 B4:8 G4:4 E4:4 | D4:8 E4:8 G4:8 B4:8 G#4:4 F4:4 | r:8 A4:8 C5:8 E5:8 D5:4 C5:4 | A4:8 F#4:8 D4:8 F#4:8 A4:4 C5:4 |
    B4:8 C5:8 B4:8 A4:8 G4:4 D4:4 | G4:2 r:2 | D5:8 B4:8 G4:8 B4:8 D5:4 F5:4 | E5:8 G5:8 E5:8 C5:8 Bb4:4 G4:4 |
    r:8 G4:8 B4:8 D5:8 E5:8 D5:8 B4:4 | D5:4 B4:8 G4:8 G#4:4 B4:4 | C5:8 B4:8 A4:8 F#4:8 D4:4 F#4:4 | A4:8 C5:8 Eb5:8 D5:8 C5:8 A4:8 F#4:4 |
    G4:4 B4:8 D5:8 G5:4 E5:4 | D5:2 r:2 | D5:2 C5:4 B4:4 | D5:2 D5:2 |
    D5:4t B4:4t G4:4t D4:2~ | D4:2 D5:2 | D5:4t C5:4t A4:4t D4:2~ | D4:2 B4:2 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb | Bb | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb | Bb Bb7 | Eb | F7 |
    Eb6 Bb | Bb F7 | Gm Daug | Gm C7 |
    Cm7 F7 | Gm C7 | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb F7 | Cm7 F7 | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb | Bb | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb | Bb F7 | Bb | Eb7 |
    Bb | Bb Bdim7 | F7 | F7 |
    Bb F7 | Bb6`,
  arrangement: `light | light+ | groove | groove |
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
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo be-bop", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
