import type { SongSource } from "../core/notation";

/**
 * « Am I Blue? » (Harry Akst, 1929), en fa écrit (la♭ réel), en soul : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const amiblue: SongSource = {
  id: "amiblue",
  title: "Am I Blue?",
  credit: "Harry Akst, 1929",
  level: "Facile",
  mood: "Soul au cœur bleu",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:2 C4:8 D4:4 A4:8~ | A4:1~ | A4:2 C4:8 D4:4 Bb4:8~ |
    Bb4:1~ | Bb4:2 C4:8 D4:4 C5:8~ | C5:2 C#5:8 D5:4 F4:8~ | F4:2 Ab4:8 G4:4 F4:8~ |
    F4:2. r:4 | r:2 C4:8 D4:4 A4:8~ | A4:1~ | A4:2 C4:8 D4:4 Bb4:8~ |
    Bb4:1~ | Bb4:2 C4:8 D4:4 C5:8~ | C5:2 C#5:8 D5:4 F4:8~ | F4:2 Ab4:8 G4:4 F4:8~ |
    F4:1~ | F4:2 D#4:8 E4:4 C5:8~ | C5:1~ | C5:4 E5:4 D5:4 C5:4 |
    B4:8 D5:4 B4:8~ B4:2~ | B4:2 D#4:8 E4:4 B4:8~ | B4:1~ | B4:4 D5:4 C5:4 B4:4 |
    A4:8 C5:4 C5:8~ C5:2 | A4:4 G4:8 r:8 C4:8 D4:4 A4:8~ | A4:1~ | A4:2 C4:8 D4:4 Bb4:8~ |
    Bb4:1~ | Bb4:2 C4:8 D4:4 C5:8~ | C5:2 Eb5:8 D5:4 F4:8~ | F4:2 Ab4:8 G4:4 F4:8~ |
    F4:1~ | F4:2 r:2 | A4:1~ | A4:2 C4:8 D4:4 Bb4:8~ |
    Bb4:1~ | Bb4:2 C4:8 D4:4 C5:8~ | C5:2 Eb5:8 D5:4 F4:8~ | F4:2 Ab4:8 G4:4 F4:8~ |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab |
    Eb9 | Eb9 | Ab F7 | Bb7 Eb7 |
    Ab6 Adim7 | Eb7 | Ab | Ab |
    Eb9 | Eb9 | Ab F7 | Bb7 Eb7 |
    Db Dbm | Ab | Cm | Cm |
    G7 Fm6 | G7 | G7 | G7 |
    Cm Adim7 | Bbm7 Eb7 | Ab | Ab |
    Eb9 | Eb9 | Ab F7 | Bb7 Eb7 |
    Ab | Ab | Ab | Ab |
    Eb9 | Eb9 | Ab F7 | Bb7 Eb7 |
    Ab | Ab`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
