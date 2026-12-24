import type { SongSource } from "../core/notation";

/**
 * « Ol' Man River » (Jerome Kern, 1927), en fa écrit (la♭ réel), en soul : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const olmanriver: SongSource = {
  id: "olmanriver",
  title: "Ol' Man River",
  credit: "Jerome Kern, 1927",
  level: "Moyen",
  mood: "Soul du grand fleuve",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 90,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | C4:4 C4:4 D4:8 F4:4 D4:8 | C4:4 C4:4 D4:8 F4:4 G4:8 |
    A4:4 A4:4 G4:8 F4:4 G4:8 | A4:4 C5:4 D5:8 C5:4 D5:8 | C5:4 C5:4 A4:8 G4:4 A4:8 | C5:4 C5:4 A4:8 G4:4 A4:8 |
    F4:1~ | F4:2. r:8 C4:8 | C4:4 C4:4 D4:8 F4:4 D4:8 | C4:4 C4:4 D4:8 F4:4 G4:8 |
    A4:4 C5:4 D5:8 C5:4 D5:8 | F5:4 F5:4 E5:8 D5:4 E5:8 | C5:4 C5:4 A4:8 G4:4 A4:8 | C5:4 C5:4 A4:8 G4:4 A4:8 |
    F4:1~ | F4:4 r:4 r:2 | E5:4 C5:4 D5:4. F5:8 | E5:4 C5:4 D5:2 |
    E5:8 E5:8 C5:4 D5:8 D5:8 F5:4 | E5:4 C5:4 D5:2 | C5:8 r:8 A4:4 B4:2 | C5:4 A4:4 B4:2 |
    C5:8 C5:8 A4:8 A4:8 B4:4 D5:8 D5:8 | C5:4 A4:4 G4:2 | C4:4 C4:4 D4:8 F4:4 D4:8 | C4:4 C4:4 D4:8 F4:4 G4:8 |
    A4:4 C5:4 D5:8 C5:4 D5:8 | F5:4 F5:4 G5:8 F5:4 G5:8 | A5:4 A5:4 G5:8 F5:4 G5:8 | A5:4 A5:4 G5:8 F5:8 G5:4 |
    F5:1~ | F5:4 r:4 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Fm7 | Ab Db |
    Ab Db | Ab Fm7 | Bbm7 Eb9 | Bbm7 Eb9 |
    Ab Db6 | Ab | Ab Fm7 | Ab Db |
    Ab Fm | Ab Bdim7 | Bbm7 Eb7 | Bbm7 Eb9 |
    Ab Db | Ab G7 | Cm G7 | Cm G7 |
    Cm G7 | Cm G7 | Cm Fm6 | Cm G7 |
    Cm G7 | Cm Eb7 | Ab Fm7 | Ab Db |
    Ab Eb9 | Fm7 Bb7 | Ab/Eb Fm7 | Bbm7 Eb7 |
    Ab Eb7 | Ab`,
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
