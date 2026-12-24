import type { SongSource } from "../core/notation";

/**
 * « Whispering » (John Schonberger, Vincent Rose, 1920), en do écrit (mi♭ réel) : le refrain, un petit solo écrit pour le
 * jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const whispering: SongSource = {
  id: "whispering",
  title: "Whispering",
  credit: "John Schonberger et Vincent Rose, 1920",
  level: "Facile",
  mood: "Swing murmuré",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C5:2 B4:4 C5:4 | D5:4 C5:4 B4:4 C5:4 |
    B4:1 | A4:1 | G4:2 F#4:4 G4:4 | A4:4 G4:4 F#4:4 G4:4 |
    F4:1 | E4:1 | E4:2 D4:4 E4:4 | A4:4 E4:4 D4:4 E4:4 |
    E4:1 | D4:1 | C4:2 D4:4 E4:4 | G4:2 A4:4 B4:4 |
    A4:2 G4:4 B4:4 | A4:2 G4:2 | C5:2 B4:4 C5:4 | D5:4 C5:4 B4:4 C5:4 |
    B4:1 | A4:1 | G4:2 F#4:4 G4:4 | A4:4 G4:4 F#4:4 G4:4 |
    F4:1 | E4:1 | E4:2 D4:4 E4:4 | A4:4 E4:4 D4:4 E4:4 |
    E4:1 | D4:1 | D4:4 E4:4 F4:4 G4:4 | A4:2 C5:2 |
    C5:2 E5:4 D5:4 | C5:4 B4:4 A4:4 G4:4 | C5:4 E5:4 G4:2 | A4:4 G4:4 E4:2 |
    D#4:4 F#4:4 A4:4 B4:4 | D#5:2 B4:2 | E4:4 G4:4 C5:4 E5:4 | D5:4 C5:4 G4:2 |
    C#5:4 E5:4 A4:2 | G4:4 E4:4 C#4:2 | E4:2 D4:4 E4:4 | A4:4 E4:4 D4:4 E4:4 |
    E4:1 | D4:1 | D4:4 E4:4 F4:4 G4:4 | A4:2 C5:2 |
    C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    D7 | D7 | Eb | Eb |
    C7 | C7 | F7 | F7 |
    Bb7 | Bb7 | Eb | Fm |
    Bb7 | Bb7 | Eb | Eb |
    D7 | D7 | Eb | Eb |
    C7 | C7 | F7 | F7 |
    Bb7 | Bb7 | Fm | Ab Abm |
    Eb | Bb7 | Eb | Eb |
    D7 | D7 | Eb | Eb |
    C7 | C7 | F7 | F7 |
    Bb7 | Bb7 | Fm | Ab Abm |
    Eb Abm6 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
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
