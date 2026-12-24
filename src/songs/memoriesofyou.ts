import type { SongSource } from "../core/notation";

/**
 * « Memories of You » (Eubie Blake, 1930), en fa écrit (la♭ réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const memoriesofyou: SongSource = {
  id: "memoriesofyou",
  title: "Memories of You",
  credit: "Eubie Blake, 1930",
  level: "Facile",
  mood: "Ballade des souvenirs",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 90,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C4:4 D4:4 D4:2 | D4:4 E4:4 E4:2 |
    E4:4 F4:4 A4:4 C5:4 | G5:1 | F5:4 D5:4 D5:2 | C5:4 A4:4 A4:2 |
    G4:4 D4:4 D4:4 D4:4 | F4:2. r:4 | C4:4 D4:4 D4:2 | D4:4 E4:4 E4:2 |
    E4:4 F4:4 A4:4 C5:4 | G5:1 | F5:4 D5:4 D5:2 | C5:4 A4:4 A4:2 |
    G4:4 D4:4 D4:4 D4:4 | F4:2 r:2 | A4:4 D5:4 E5:4 F5:4 | Bb4:4 D5:4 E5:4 F5:4 |
    A4:4 D5:4 E5:4 F5:4 | A4:1 | A4:4 D5:4 E5:4 F5:4 | F5:4 D5:4 D5:4 A4:4 |
    C5:1~ | C5:2 r:2 | C4:4 D4:4 D4:2 | D4:4 E4:4 E4:2 |
    E4:4 F4:4 A4:4 C5:4 | G5:1 | F5:4 D5:4 D5:2 | C5:4 A4:4 A4:2 |
    G4:4 D4:4 D4:4 D4:4 | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Adim7 | Bbm7 Bdim7 |
    Ab/C Fm7 | Bb7 | Ab/Eb Fm7 | Cm7 F9 |
    Bb7 Eb9 | Ab Eb9 | Ab Adim7 | Bbm7 Bdim7 |
    Ab Fm7 | Bb7 | Ab/Eb Fm7 | Cm7 F9 |
    Bb7 Eb9 | Ab C7 | Fm | Bbm7 |
    Fm | Bb9 | Ab Fm7 | Bb9 |
    Cm7 B7 | Bbm7 Eb7 | Ab Adim7 | Bbm7 Bdim7 |
    Ab/C Fm7 | Bb7 | Ab Fm7 | Cm7 F9 |
    Bb7 Eb9 | Ab6 Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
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
  ],
};
