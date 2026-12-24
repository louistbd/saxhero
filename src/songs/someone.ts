import type { SongSource } from "../core/notation";

/**
 * « Someone to Watch Over Me » (George Gershwin, 1926), en do écrit (mi♭ réel), en ballade : le refrain entier. Contrôle : docs/sources.md.
 */
export const someone: SongSource = {
  id: "someone",
  title: "Someone to Watch Over Me",
  credit: "George Gershwin, 1926",
  level: "Facile",
  mood: "Ballade du soir",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 88,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 C4:8 D4:8 E4:8 G4:8 A4:8 C5:8 | D5:8 D5:4 C5:8 B4:2 |
    C5:8 C5:4 B4:8 A4:2 | B4:8 B4:4 A4:8 G4:2 | r:4 A4:4 G4:4 F4:4 | C5:2 C4:8 D4:4. |
    E4:1~ | E4:2 r:2 | r:4 C4:8 D4:8 E4:8 G4:8 A4:8 C5:8 | D5:8 D5:4 C5:8 B4:2 |
    C5:8 C5:4 B4:8 A4:2 | B4:8 B4:4 A4:8 G4:2 | r:4 A4:4 G4:4 F4:4 | C5:2 C4:8 D4:4. |
    C4:1 | r:4 D4:4 E4:4 G4:4 | B4:4 C5:4 B4:4 C5:4 | D5:4 C5:2 B4:4 |
    D5:4 C5:2 B4:4 | D5:4 C5:2 A4:4 | C5:4 B4:2 A4:4 | C5:4 B4:2 G#4:4 |
    E4:1~ | E4:2 r:2 | r:4 C4:8 D4:8 E4:8 G4:8 A4:8 C5:8 | D5:8 D5:4 C5:8 B4:2 |
    C5:8 C5:4 B4:8 A4:2 | B4:8 B4:4 A4:8 G4:2 | r:4 A4:4 G4:4 F4:4 | C5:2 C4:8 D4:4. |
    C4:1 | C4:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Ebmaj7 Eb7 | Am7b5 Abdim7 |
    Gm7 F#dim7 | Fm6 Caug | Fm7 Ab6 | Adim7 Bb7 |
    Gm7 C7 | Fm7 Bb7 | Ebmaj7 Eb7 | Am7b5 Abdim7 |
    Gm7 F#dim7 | Fm6 Caug | Fm7 Ab6 | Adim7 Bb7 |
    Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abmaj7 |
    Abmaj7 Adim7 | Ebmaj7/Bb | Am7b5 | D7 |
    Gm7 C7 | Fm7 Bb7 | Ebmaj7 Eb7 | Am7b5 Abdim7 |
    Gm7 F#dim7 | Fm6 Caug | Fm7 Ab6 | Adim7 Bb7 |
    Eb Abm6 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Dernier thème", from: 27, to: 34 },
  ],
};
