import type { SongSource } from "../core/notation";

/**
 * « I Surrender, Dear » (Harry Barris, 1931), en do écrit (mi♭ réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const isurrender: SongSource = {
  id: "isurrender",
  title: "I Surrender, Dear",
  credit: "Harry Barris, 1931",
  level: "Facile",
  mood: "Ballade qui rend les armes",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 F4:8 F4:8 F4:8 A4:2 | r:8 G4:8 G4:8 G4:8 Bb4:2 | r:8 A4:8 A4:8 A4:8 B4:2 |
    r:8 C5:8 C5:8 C5:8 E5:2 | r:8 E5:8 E5:8 C5:8 C5:8 A4:8 A4:8 E4:8 | E4:1 | r:4 D4:8 E4:8 G4:4 G4:4 | G4:1 |
    r:8 F4:8 F4:8 F4:8 A4:2 | r:8 G4:8 G4:8 G4:8 Bb4:2 | r:8 A4:8 A4:8 A4:8 B4:2 | r:8 C5:8 C5:8 C5:8 E5:2 |
    r:8 E5:8 E5:8 C5:8 C5:8 A4:8 A4:8 E4:8 | E4:1 | r:4 D4:8 E4:8 G4:4 G4:4 | G4:1 |
    B4:8 B4:4 B4:8 B4:8 C5:4 D5:8 | C5:8 C5:8~ C5:2. | B4:8 B4:4 B4:8 B4:8 C5:4 D5:8 | C5:1 |
    B4:8 B4:4 B4:8 B4:8 C5:4 D5:8 | C5:8 C5:8~ C5:2 C5:8 C5:8 | E5:4 E5:4 E5:4 A4:4 | D5:1 |
    r:8 F4:8 F4:8 F4:8 A4:2 | r:8 G4:8 G4:8 G4:8 Bb4:2 | r:8 A4:8 A4:8 A4:8 B4:2 | r:8 C5:8 C5:8 C5:8 E5:2 |
    r:8 E5:8 E5:8 C5:8 C5:8 A4:8 A4:8 E4:8 | E4:1 | r:4 D4:8 E4:8 G4:4 G4:4 | G4:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Fm | C7 |
    Fm G7 | Cm F9 | Eb Cm | F9 |
    Fm Fm Bb7 Bbaug | Eb Eb7 Eb7 C7 | Fm | C7 |
    Fm G7 | Cm F9 | Eb Cm | F9 |
    Fm Fm Bb7 Bbaug | Eb | G7 | Ab Cm Cm Cm |
    G7 | Ab Cm | G7 | Ab Cm Cm Cm |
    F9 | Bb9 Fm7 Fm7 Bb7 | Fm | C7 |
    Fm G7 | Cm F9 | Eb Cm | F9 |
    Fm Fm Bb7 Bbaug | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première phrase", from: 3, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
  ],
};
