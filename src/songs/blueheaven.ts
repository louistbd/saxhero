import type { SongSource } from "../core/notation";

/**
 * « My Blue Heaven » (Walter Donaldson, 1927), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const blueheaven: SongSource = {
  id: "blueheaven",
  title: "My Blue Heaven",
  credit: "Walter Donaldson, 1927",
  level: "Facile",
  mood: "Swing du soir",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:4 A4:4 C5:8 D5:8 F5:4 | D5:1~ | D5:4 F4:4 A4:8 C5:8 D5:4 |
    C5:1~ | C5:4 C4:4 D4:8 F4:8 A4:4 | G4:1 | A4:1 |
    G4:4 F4:4~ F4:2 | r:4 A4:4 C5:8 D5:8 F5:4 | D5:1~ | D5:4 F4:4 A4:8 C5:8 D5:4 |
    C5:1~ | C5:4 C4:4 D4:8 F4:8 A4:4 | G4:1 | A4:1 |
    G4:4 F4:4~ F4:2 | r:4 F5:4 F5:4 F5:4 | F5:4 E5:4 E5:4 D5:4 | D5:4 C5:4 C5:4 D5:4 |
    C5:4 Bb4:4 D5:2~ | D5:2. E5:4 | C5:4 C5:4 D5:4 C5:4 | C5:4 Bb4:4 Bb4:4 C5:4 |
    Bb4:4 A4:4 C5:2~ | C5:4 A4:4 C5:8 D5:8 F5:4 | D5:1~ | D5:4 F4:4 A4:8 C5:8 D5:4 |
    C5:1~ | C5:4 C4:4 D4:8 F4:8 A4:4 | G4:1 | A4:1 |
    G4:4 F4:4~ F4:2 | r:4 A4:4 C5:8 D5:8 F5:4 | D5:1~ | D5:4 F4:4 A4:8 C5:8 D5:4 |
    C5:1~ | C5:4 C4:4 D4:8 F4:8 A4:4 | G4:1 | A4:1 |
    G4:4 F4:2.~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab |
    Ab | F7 | Bb7 | Eb7 |
    Ab | Bbm7 Eb7 | Ab | Ab |
    Ab | F7 | Bb7 | Eb7 |
    Ab | Ebm7 Ab7 | Db | F7 |
    Bbm | Bbm | Eb7 | Eb7 |
    Ab Adim7 | Bbm7 Eb7 | Ab | Ab |
    Ab | F7 | Bb7 | Eb7 |
    Ab Db | Ab Eb7 | Ab | Ab |
    Ab | F7 | Bb7 | Eb7 |
    Ab Db | Ab Eb7`,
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
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
