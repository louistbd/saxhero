import type { SongSource } from "../core/notation";

/**
 * « Georgia on My Mind » (Hoagy Carmichael, 1930), en fa écrit (la♭ réel), en ballade : la phrase, le pont, la phrase. Contrôle : docs/sources.md.
 */
export const georgia: SongSource = {
  id: "georgia",
  title: "Georgia on My Mind",
  credit: "Hoagy Carmichael, 1930",
  level: "Facile",
  mood: "Ballade du Sud",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 76,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:8 C5:8~ C5:2. | A4:8 G4:8~ G4:2. |
    r:4 A4:4 D5:4 A4:4 | G4:2. F4:8 G4:8 | A4:4 C5:4 E5:4 D5:4 | Bb4:4 D4:4 A4:4 A4:4 |
    F4:1~ | F4:2 r:2 | D4:8 F4:4 G4:8~ G4:4 A4:4 | F4:8 D4:4 F4:8~ F4:2 |
    D4:8 F4:4 G4:8~ G4:4 A4:4 | C5:8 A4:4 B4:8~ B4:2 | D4:8 F4:4 G4:8~ G4:4 A4:4 | C5:8 D5:4 E5:8~ E5:4. D5:8 |
    C5:4 A4:4 C5:4 C5:4 | A4:2 G4:2 | A4:8 C5:8~ C5:2. | A4:8 G4:8~ G4:2. |
    r:4 A4:4 D5:4 A4:4 | G4:2. F4:8 G4:8 | A4:4 C5:4 E5:4 D5:4 | Bb4:4 D4:4 A4:4 A4:4 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | C7 |
    Fm Fm/Eb | Bb/D Dbm6 | Cm7 F7 | Bbm7 Eb13 |
    Ab F#9 | Ab C7 | Fm Bbm6 | Fm Db7 |
    Fm Bbm6 | Fm7 Bb7 | Fm Edim7 | Ab6/Eb G7 |
    Cm7 Adim7 | Bbm7 Eb7 | Ab | C7 |
    Fm Fm/Eb | Bb/D Dbm6 | Cm7 F7 | Bbm7 Eb13 |
    Ab Db7 | Ab6`,
  arrangement: `light | light | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 10 },
    { name: "Pont", from: 11, to: 18 },
    { name: "Dernier thème", from: 19, to: 26 },
  ],
};
