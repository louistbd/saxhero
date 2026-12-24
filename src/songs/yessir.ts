import type { SongSource } from "../core/notation";

/**
 * « Yes Sir, That's My Baby » (Walter Donaldson, 1925), en do écrit (mi♭ réel), à la manouche : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const yessir: SongSource = {
  id: "yessir",
  title: "Yes Sir, That's My Baby",
  credit: "Walter Donaldson, 1925",
  level: "Facile",
  mood: "Manouche enthousiaste",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 |
    G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 | G4:2 A4:2 | G4:4 A4:4 E4:4 D4:4 |
    C4:1~ | C4:1 | G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 |
    G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 | G4:2 A4:2 | G4:4 A4:4 E4:4 D4:4 |
    C4:1~ | C4:2 D#4:4 E4:4 | C4:1~ | C4:2 G#4:4 A4:4 |
    F4:1~ | F4:2 E4:4 Eb4:4 | D4:2 D4:2 | C5:4 A4:4 C5:2 |
    B4:1~ | B4:4 r:4 r:2 | G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 |
    G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 | G4:2 A4:2 | G4:4 A4:4 E4:4 D4:4 |
    C4:1~ | C4:2 r:2 | G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 |
    G4:2 A4:2 | G4:4 A4:4 A4:4 G4:4 | G4:2 A4:2 | G4:4 A4:4 E4:4 D4:4 |
    C4:1~ | C4:4 r:4 r:2`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb Edim7 |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Eb | Eb | Eb Edim7 |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Eb Bb7 | Eb7 | Eb7 |
    Ab | Ab F#7 | F7 | F7 |
    Bb7 | Bb7 | Eb | Eb Edim7 |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Fm7/Bb Bb7 | Eb | Eb Edim7 |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Eb`,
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
