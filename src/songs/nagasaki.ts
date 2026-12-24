import type { SongSource } from "../core/notation";

/**
 * « Nagasaki » (Harry Warren, 1928), en do écrit (mi♭ réel), à la manouche : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const nagasaki: SongSource = {
  id: "nagasaki",
  title: "Nagasaki",
  credit: "Harry Warren, 1928",
  level: "Difficile",
  mood: "Manouche survolté",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 154,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 |
    r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 | E5:8 E5:8 B4:8 B4:8 C5:8 C5:8 G#4:8 G#4:8 | A4:8 A4:8 E4:8 E4:8 F4:8 F4:8 F#4:8 F#4:8 |
    G4:8 A4:8 F#4:8 G4:8 Eb5:8 D5:4. | C5:2. r:4 | r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 |
    r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 | E5:8 E5:8 B4:8 B4:8 C5:8 C5:8 G#4:8 G#4:8 | A4:8 A4:8 E4:8 E4:8 F4:8 F4:8 F#4:8 F#4:8 |
    G4:8 A4:8 F#4:8 G4:8 Eb5:8 D5:4. | C5:2. r:4 | r:8 C5:8 D5:8 E5:8 D5:8 C5:4. | r:8 C5:8 D5:8 E5:8 D5:8 C5:4. |
    r:8 C5:8 D5:8 E5:8 D5:8 C5:8 E4:8 G4:8~ | G4:1 | r:8 C5:8 D5:8 E5:8 D5:8 C5:4. | r:8 C5:8 D5:8 E5:8 D5:8 C5:4 Ab4:8 |
    G4:4 A4:4 G4:4 A4:4 | Bb4:4 F#4:8 A4:8 G4:2 | r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 |
    r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 | E5:8 E5:8 B4:8 B4:8 C5:8 C5:8 G#4:8 G#4:8 | A4:8 A4:8 E4:8 E4:8 F4:8 F4:8 F#4:8 F#4:8 |
    G4:8 A4:8 F#4:8 G4:8 Eb5:8 D5:4. | C5:2. r:4 | r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 |
    r:4 G4:4 G4:8 G4:4 G4:8 | G4:4 G4:8 D5:8~ D5:2 | E5:8 E5:8 B4:8 B4:8 C5:8 C5:8 G#4:8 G#4:8 | A4:8 A4:8 E4:8 E4:8 F4:8 F4:8 F#4:8 F#4:8 |
    G4:8 A4:8 F#4:8 G4:8 Eb5:8 D5:4. | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Bbdim7 | Bb7 |
    Eb Bbdim7 | Bb7 | Eb G7 | Ab B7 |
    Eb Bb7 | Eb | Eb Bbdim7 | Bb7 |
    Eb Bbdim7 | Bb7 | Eb G7 | Ab B7 |
    Eb Bb7 | Eb | Ab | Abm |
    Eb | Eb7 | Ab | Abm |
    Eb Ab | F#7 Bb7 | Eb Bbdim7 | Bb7 |
    Eb | Bb7 | Eb G7 | Ab B7 |
    Eb Bb7 | Eb | Eb Bbdim7 | Bb7 |
    Eb | Bb7 | Eb G7 | Ab B7 |
    Eb Bb7 | Eb`,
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
