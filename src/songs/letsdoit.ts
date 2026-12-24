import type { SongSource } from "../core/notation";

/**
 * « Let's Do It » (Cole Porter, 1928), en do écrit (mi♭ réel), à la manouche : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const letsdoit: SongSource = {
  id: "letsdoit",
  title: "Let's Do It",
  credit: "Cole Porter, 1928",
  level: "Moyen",
  mood: "Manouche espiègle",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 140,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:4 A4:4 A4:4 A4:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    r:4 A4:8 G#4:8 A4:8 B4:8 C5:8 C5:8 | D5:4 r:4 Db5:4 C5:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    E4:1 | E4:4 A4:4 A4:4 A4:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    r:4 A4:8 G#4:8 A4:8 B4:8 C5:8 C#5:8 | D5:4 r:4 Db5:4 C5:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    C5:1~ | C5:4 C5:4 C5:4 C5:4 | C5:2 B4:4 A4:4 | C5:2 B4:4 A4:4 |
    r:4 B4:8 A#4:8 B4:8 A#4:8 G4:4 | Bb4:1 | A4:2 G4:4 F4:4 | Ab4:2 G4:4 F4:4 |
    r:4 G4:8 F#4:8 G4:8 F#4:8 Eb4:8 r:8 | G4:4 A4:4 A4:4 A4:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    A4:8 G#4:8 A4:8 B4:8 C5:8 B4:8 C5:8 D5:8 | Eb5:4 r:4 D5:4 C5:4 | E5:4 r:4 D5:4 C5:4 | F5:4 r:4 E5:4 D5:4 |
    C5:2. r:4 | r:4 A4:4 A4:4 A4:4 | A4:4 r:4 Ab4:4 G4:4 | A4:4 r:4 Ab4:4 G4:4 |
    A4:8 G#4:8 A4:8 B4:8 C5:8 B4:8 C5:8 D5:8 | Eb5:4 r:4 D5:4 C5:4 | E5:4 r:4 D5:4 C5:4 | F5:4 r:4 E5:4 D5:4 |
    C5:1~ | C5:2 r:2`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Fm7 Bb7 |
    Eb Eb7 | Fm7 | Gm7 C7 | Fm7 Bb7 |
    Eb | Bb7 | Eb | Bb7 |
    Eb | Fm7 | Eb | Bb7 |
    Eb | Eb | Cm | Fm7 |
    Gm7 | Bbm7 Eb7 | Ab | Abm7 Db7 |
    F#6 | Bb7 | Eb | Bb7 |
    Cm | Ab7 | Eb | Ab Bb7 |
    Eb | Fm7 Bb7 | Eb | Bb7 |
    Cm | Ab7 | Eb | Ab Bb7 |
    Eb | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
