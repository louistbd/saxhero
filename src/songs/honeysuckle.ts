import type { SongSource } from "../core/notation";

/**
 * « Honeysuckle Rose » (Thomas « Fats » Waller, 1929), en fa écrit (la♭ réel) : le refrain, un solo be-bop écrit pour le
 * jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const honeysuckle: SongSource = {
  id: "honeysuckle",
  title: "Honeysuckle Rose",
  credit: "Fats Waller, 1929",
  level: "Difficile",
  mood: "Swing gourmand",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | C5:8 Bb4:8 D4:8 F4:8 A4:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 |
    C5:8 Bb4:8 D4:8 F4:8 A4:4 A4:4 | A4:2 A4:8 G4:8 F4:8 D4:8 | F4:4 F4:4 F4:2~ | F4:2 A4:8 G4:8 F4:8 D4:8 |
    F4:1~ | F4:4 r:4 r:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 |
    C5:8 Bb4:8 D4:8 F4:8 A4:4 A4:4 | A4:2 A4:8 G4:8 F4:8 D4:8 | F4:4 F4:4 F4:2~ | F4:2 A4:8 G4:8 F4:8 D4:8 |
    F4:1~ | F4:4 r:4 r:2 | F4:2 G4:2 | G#4:2 A4:2 |
    r:4 Bb4:8 C5:8~ C5:8 Bb4:8 C5:4 | Db5:4 C5:8 Bb4:8~ Bb4:2 | G4:2 A4:2 | A#4:2 B4:2 |
    r:4 C5:8 D5:8~ D5:8 C5:8 D5:4 | Eb5:4 D5:8 C5:8~ C5:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 |
    C5:8 Bb4:8 D4:8 F4:8 A4:4 A4:4 | A4:2 A4:8 G4:8 F4:8 D4:8 | F4:4 F4:4 F4:2~ | F4:2 A4:8 G4:8 F4:8 D4:8 |
    F4:1~ | F4:4 r:4 r:2 | r:8 G4:8 Bb4:8 D5:8 F5:4 D5:4 | C5:8 Bb4:8 G4:8 E4:8 G4:4 Bb4:4 |
    D5:4 r:8 Bb4:8 C5:8 D5:8 Bb4:8 G4:8 | E4:8 G4:8 Bb4:8 D5:8 C5:4 r:4 | A4:8 C5:8 F5:8 C5:8 B4:8 G#4:8 F4:8 D4:8 | G4:4 Bb4:8 D5:8 C5:8 Bb4:8 G4:8 E4:8 |
    F4:4 A4:8 C5:8 D5:4 C5:4 | A4:8 C5:8 Eb5:8 C5:8 F#4:4 D4:4 | r:8 D5:8 F5:8 D5:8 Bb4:4 G4:4 | r:8 E5:8 G5:8 E5:8 C5:4 Bb4:4 |
    G4:8 A4:8 Bb4:8 C5:8 D5:4 F5:4 | E5:8 D5:8 C5:8 Bb4:8 G4:4 E4:4 | F4:8 A4:8 C5:8 A4:8 D5:4 B4:4 | Bb4:8 G4:8 D4:8 G4:8 E4:8 G4:8 Bb4:8 D5:8 |
    C5:8 A4:8 F4:8 A4:8 B4:4 Ab4:4 | G4:4 Bb4:4 F4:4 r:4 | C5:8 Bb4:8 D4:8 F4:8 A4:2 | C5:8 Bb4:8 D4:8 F4:8 A4:2 |
    C5:8 Bb4:8 D4:8 F4:8 A4:4 A4:4 | A4:2 A4:8 G4:8 F4:8 D4:8 | F4:4 F4:4 F4:2~ | F4:2 A4:8 G4:8 F4:8 D4:8 |
    F4:1~ | F4:1`,
  chords: `Bbm7 | Eb7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Fm7 | Bbm7 Eb7 |
    Ab | Cm7b5 F7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab E7 | Bbm7 Ab | Ab7 Ebm7 | Abdim7 Ab7 |
    Db Ab9 | A9 Db | Bb7 Fm7 | Bbdim7 Bb7 |
    Eb7 Bbm7 | B9 Eb7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab | Cm7b5 F7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Fm7 | Bbm7 Eb7 |
    Ab | Cm7b5 F7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab E7 | Bbm7 Ab | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab E7 | Ab6`,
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
