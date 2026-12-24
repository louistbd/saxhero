import type { SongSource } from "../core/notation";

/**
 * « Bye Bye Blackbird » (Ray Henderson, 1926), en fa écrit (la♭ réel) : le refrain, un petit solo écrit pour le jeu, puis
 * la dernière phrase. Contrôle : docs/sources.md.
 */
export const blackbird: SongSource = {
  id: "blackbird",
  title: "Bye Bye Blackbird",
  credit: "Ray Henderson, 1926",
  level: "Facile",
  mood: "Swing tranquille",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | A4:4 A4:4 A4:4 A4:4 | Bb4:4 A4:4 A4:2 |
    A4:4 G4:4 G4:2 | G4:4 F4:4 F4:2 | F4:1 | G4:1 |
    F4:2 E4:2~ | E4:1 | Bb4:4 Bb4:4 Bb4:4 Bb4:4 | C5:4 Bb4:4 Bb4:2 |
    Bb4:4 A4:4 A4:2 | A4:4 G4:4 G4:2 | G4:1 | A4:1 |
    G4:2 F4:2~ | F4:1 | F4:4 C5:4 C5:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    G4:1 | F#4:1 | D4:4 Bb4:4 Bb4:4 Bb4:4 | Bb4:4 A4:4 G4:4 F4:4 |
    F4:1 | E4:1 | A4:4 A4:4 A4:4 A4:4 | Bb4:4 A4:4 A4:2 |
    A4:4 G4:4 G4:2 | G4:4 F#4:4 F#4:2 | G4:2 Bb4:2~ | Bb4:2 E4:2 |
    F4:1 | r:1 | C5:2 A4:2 | F4:4 A4:4 F#4:2 |
    G4:4 Bb4:4 D5:2 | C5:4 A4:4 F4:2 | A4:4 C5:4 A4:2 | G#4:4 B4:4 G#4:2 |
    G4:4 Bb4:4 D5:4 Bb4:4 | C5:2. r:4 | A4:4 A4:4 A4:4 A4:4 | Bb4:4 A4:4 A4:2 |
    A4:4 G4:4 G4:2 | G4:4 F#4:4 F#4:2 | G4:2 Bb4:2~ | Bb4:2 E4:2 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab F7 |
    Bbm7 Eb7 | Ab | Ab/C | Bdim7 |
    Bbm7 Eb7 | Eb7 | Bbm F#/Bb | Bbm6 F#/Bb |
    Bbm7 | Eb7 | Bbm7 | Eb7 |
    Abmaj7 Ab6 | Ab6 | Ab7 | Ab7 |
    Cm7b5 | F7 | Bbm | Bbm |
    Bbm7b5 | Eb7 | Ab | Ab |
    F#7 | F7 | Bbm7 | Bbm7 Eb7 |
    Ab Fm7 | Bbm7 Eb7 | Ab | Ab F7 |
    Bbm7 Eb7 | Ab | Ab/C | Bdim7 |
    Bbm7 Eb7 | Eb7 | Ab | Ab |
    F#7 | F7 | Bbm7 | Bbm7 Eb7 |
    Ab Db7 | Ab6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
