import type { SongSource } from "../core/notation";

/**
 * « Avalon » (Vincent Rose, 1920), en fa écrit (la♭ réel) : le refrain, un petit solo écrit pour le jeu, puis la dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const avalon: SongSource = {
  id: "avalon",
  title: "Avalon",
  credit: "Vincent Rose, 1920",
  level: "Facile",
  mood: "Swing du large",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:4 C4:4 | G4:2 A4:2 | Bb4:2 C5:2 |
    Bb4:4 A4:4 G4:2~ | G4:2 C4:2 | F4:1~ | F4:2 G4:2 |
    A4:1~ | A4:2 C4:2 | E4:2 F4:2 | G4:2 F4:2 |
    E4:4 D4:4 C4:2~ | C4:2 D4:2 | A4:1~ | A4:2 D4:2 |
    A4:1~ | A4:2 D4:2 | A4:2 Bb4:2 | C5:2 D5:2 |
    C5:4 Bb4:4 A4:2~ | A4:2 D4:2 | G4:1~ | G4:2 A4:2 |
    Bb4:1~ | Bb4:4 r:4 D4:2 | C4:2 F4:2 | A4:2 C5:2 |
    E5:4 D5:4 E5:2~ | E5:4 r:4 D5:2 | Bb4:1 | A4:1 |
    F4:1~ | F4:2. r:4 | E4:4 G4:4 Bb4:4 C5:4 | D5:4 C5:4 Bb4:2 |
    G4:4 Bb4:4 D5:4 E5:4 | C5:2 r:2 | A4:4 C5:4 F4:2 | A4:4 F4:4 E4:4 G4:4 |
    F4:4 A4:4 C5:4 D5:4 | C5:2 r:2 | C4:2 F4:2 | A4:2 C5:2 |
    E5:4 D5:4 E5:2~ | E5:4 r:4 D5:2 | Bb4:1 | A4:1 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Eb7 | Eb7 |
    Eb7 | Eb7 | Ab | Ab Eb7 |
    Ab | Ab | Eb7 Bbm7 | Eb7 Bbm7 |
    Eb7 | Eb7 | Ab | Ab Eb7 |
    Ab | Ab | F7 | F7 |
    F7 | F7 | F7 | F7 |
    Bbm | Bbm | Ab | Ab |
    F7 | F7 | Bbm | Eb7 |
    Ab | Ab | Eb7 | Eb7 |
    Eb7 | Eb7 | Ab | Ab Eb7 |
    Ab | Ab | Ab | Ab |
    F7 | F7 | Bbm | Eb7 |
    Ab Db7 | Ab6`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
