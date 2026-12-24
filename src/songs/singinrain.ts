import type { SongSource } from "../core/notation";

/**
 * « Singin' in the Rain » (Nacio Herb Brown, 1929), en sol écrit (si♭ réel) : le refrain, un petit solo écrit pour le jeu,
 * puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const singinrain: SongSource = {
  id: "singinrain",
  title: "Singin' in the Rain",
  credit: "Nacio Herb Brown, 1929",
  level: "Facile",
  mood: "Swing sous la pluie",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 130,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:4 D4:4 | D5:2~ D5:8 B4:8 A4:8 G4:8 | E4:2. D4:4 |
    G4:2~ G4:8 G4:8 A4:8 B4:8 | D5:2. D4:8 E4:8 | G4:2~ G4:8 A4:8 B4:4 | D5:2 B4:4 D5:4 |
    D5:2~ D5:8 B4:8 A4:4 | E4:2. D4:4 | D5:2~ D5:8 B4:8 A4:4 | E4:2. D4:4 |
    D5:2 B4:4. A4:8 | E4:2. D4:4 | D5:2~ D5:8 B4:8 E4:4 | F#4:2~ F#4:8 B4:8 E4:4 |
    G4:2~ G4:8 E4:8 G4:4 | E4:2. D4:8 E4:8 | G4:2~ G4:8 A4:8 B4:4 | D5:2. D4:8 E4:8 |
    G4:2~ G4:8 A4:8 B4:4 | D5:2. D4:4 | G4:2~ G4:8 A4:8 B4:4 | D5:2 B4:4 D5:4 |
    D5:2~ D5:8 B4:8 A4:4 | E4:2. D4:4 | D5:2 B4:4. A4:8 | E4:2. D4:8 D4:8 |
    D5:2~ D5:8 B4:8 A4:4 | E4:2. D4:4 | D5:8 D5:4.~ D5:4 D4:4 | F#4:8 F#4:4 B4:8~ B4:4 D4:4 |
    G4:1~ | G4:2. r:4 | G4:4 B4:4 D5:2 | E5:4 D5:4 B4:2 |
    G4:4 A4:4 B4:4 D5:4 | E4:2 D4:2 | r:4 B4:4 A4:4 G4:4 | B4:4 D5:4 B4:4 G#4:4 |
    A4:4 C5:4 D5:2 | F#4:4 A4:4 D4:2 | D5:2 B4:4. A4:8 | E4:2. D4:8 D4:8 |
    D5:2~ D5:8 B4:8 A4:4 | E4:2. D4:4 | D5:8 D5:4.~ D5:4 D4:4 | F#4:8 F#4:4 B4:8~ B4:4 D4:4 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb |
    Bb | Bb | Bb | Bb Bdim7 |
    F7 | F9 F7 | F7 | F7 |
    F7 | F7 | F7 | F7 |
    Bb | Bb6 Bb | Bb | Bb |
    Bb | Bb | Bb | Bb Bdim7 |
    F7 | F9 F7 | F7 | F7 |
    F7 | F9 F7 | F7 | F7 |
    Bb | Bb | Bb | Bb |
    Bb | Bb | Bb | Bb Bdim7 |
    F7 | F7 | F7 | F7 |
    F7 | F9 F7 | F7 | F7 |
    Bb Eb7 | Bb6`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
