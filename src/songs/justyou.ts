import type { SongSource } from "../core/notation";

/**
 * « Just You, Just Me » (Jesse Greer, 1929), en do écrit (mi♭ réel), en hard bop : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const justyou: SongSource = {
  id: "justyou",
  title: "Just You, Just Me",
  credit: "Jesse Greer, 1929",
  level: "Facile",
  mood: "Hard bop à deux",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:2 G4:2 | A4:1 |
    r:2 F4:2 | G4:1 | r:4 E4:4 E4:4 E4:4 | E4:4 G4:4 F4:2 |
    r:4 E4:4 D4:8 C4:8 D4:4 | C4:1 | r:2 G4:2 | A4:1 |
    r:2 F4:2 | G4:1 | r:4 E4:4 E4:4 E4:4 | E4:4 G4:4 F4:2 |
    r:4 E4:4 D4:8 C4:8 D4:4 | C4:1~ | C4:4 r:4 C5:2 | D5:1 |
    r:4 C5:4 A4:4 F4:4 | E4:2 D4:2 | r:4 C5:4 G4:4 E4:4 | D4:2 C4:2 |
    r:4 B4:4 A4:4 B4:4 | D5:4 B4:4 A4:4 Ab4:4 | r:2 G4:2 | A4:1 |
    r:2 F4:2 | G4:1 | r:4 E4:4 E4:4 E4:4 | E4:4 G4:4 F4:2 |
    r:4 E4:4 D4:8 C4:8 D4:4 | C4:1 | r:2 G4:2 | A4:1 |
    r:2 F4:2 | G4:1 | r:4 E4:4 E4:4 E4:4 | E4:4 G4:4 F4:2 |
    r:4 E4:4 D4:8 C4:8 D4:4 | C4:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Gm7b5 | C7 |
    Fm Fm7b5 | Bb | Eb | Ab Abm |
    Eb Bb7 | Eb | Eb Gm7b5 | C7 |
    Fm Fm7b5 | Bb | Eb | Ab Abm |
    Eb Bb7 | Eb | Eb Ebdim7 | Fm Bb7 |
    Ab | Abm | Eb | Bdim7 Cm |
    F7 | Bb Bb7 | Eb Bbm6 | C7 |
    Fm Fm7b5 | Bb | Eb | Ab Abm |
    Eb Bb7 | Bb7 | Eb Bbm6 | C7 |
    Fm Fm7b5 | Bb | Eb | Ab Abm |
    Eb Bb7 | Bb7`,
  arrangement: `drums | drums+ | groove | groove |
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
