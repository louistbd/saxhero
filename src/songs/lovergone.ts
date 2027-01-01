import type { SongSource } from "../core/notation";

/**
 * « When Your Lover Has Gone » (Einar Aaron Swan, 1931), en do écrit (mi♭ réel), en ballade : le refrain entier.
 * Contrôle : docs/sources.md.
 */
export const lovergone: SongSource = {
  id: "lovergone",
  title: "When Your Lover Has Gone",
  credit: "Einar Aaron Swan, 1931",
  level: "Facile",
  mood: "Après le départ, en noires",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 B4:4 B4:4 Bb4:4 | A4:2. r:4 | r:4 B4:4 B4:4 Bb4:4 | Bb4:4 A4:4 A4:2 | r:4 E5:4 E5:4 Eb5:4 |
    D5:2. r:4 | r:4 E5:4 E5:4 Eb5:4 | Eb5:4 D5:4 D5:2 | r:4 G5:4 G5:4 E5:4 | C5:2. r:4 | r:4 E5:4 E5:4 C5:4 |
    B4:2 A4:2 | r:2 G4:4 A4:4 | B4:4 G4:4 B4:2 | G4:1~ | G4:2. r:4 | r:4 B4:4 B4:4 Bb4:4 | A4:2. r:4 |
    r:4 B4:4 B4:4 Bb4:4 | Bb4:4 A4:4 A4:2 | r:4 E5:4 E5:4 Eb5:4 | D5:2. r:4 | r:4 E5:4 E5:4 Eb5:4 |
    Eb5:4 D5:4 D5:2 | r:4 G5:4 G5:4 E5:4 | C5:2. r:4 | r:4 G5:4 G5:4 G#5:4 | G#5:4 A5:4 A5:2 | r:2 C5:4 D5:4 |
    Eb5:4 C5:4 Eb5:2 | C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Ebmaj7 | Eb6 |
    Ab7 | Ab7 | F7 | F7 |
    Db9 | Db9 | Eb6 | Cm7 |
    F7 | F7 | Fm7 | Bbaug |
    Gm7 Gb7 | Fm7 E7 | Ebmaj7 | Eb6 |
    Ab7 | Ab7 | F7 | F7 |
    Db9 | Db9 | Eb | Cm7 Cm7 Cm7 Abm7 |
    Gm7 | C7 | Fm | B7 Bbaug |
    Eb Eb7 Ab Abm | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première moitié", from: 3, to: 18 },
    { name: "Deuxième moitié", from: 19, to: 34 },
  ],
};
