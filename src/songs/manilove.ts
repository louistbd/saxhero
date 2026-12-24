import type { SongSource } from "../core/notation";

/**
 * « The Man I Love » (George Gershwin, 1924), en do écrit (mi♭ réel), en ballade : le refrain entier. Contrôle : docs/sources.md.
 */
export const manilove: SongSource = {
  id: "manilove",
  title: "The Man I Love",
  credit: "George Gershwin, 1924",
  level: "Facile",
  mood: "Ballade rêveuse",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 92,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 G4:8 A4:8 G4:8 Bb4:2 |
    r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 F4:8 G4:8 F4:8 A4:2 | r:8 F4:8 G4:8 F4:8 G4:8 F4:8 Ab4:4 | r:8 E4:8 F4:8 E4:8 G4:4 F4:4 |
    E4:2 E4:2 | E4:1 | r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 G4:8 A4:8 G4:8 Bb4:2 |
    r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 F4:8 G4:8 F4:8 A4:2 | r:8 F4:8 G4:8 F4:8 G4:8 F4:8 Ab4:4 | r:8 E4:8 F4:8 E4:8 G4:4 E4:4 |
    C4:2 C4:2 | C4:1 | C4:8 D4:8 E4:8 D#4:8 E4:4 C5:4 | C5:4 B4:4 G4:4 G#4:4 |
    B4:4 A4:4 E4:4 F#4:4 | G#4:1 | C4:8 D4:8 E4:8 D#4:8 E4:4 C5:4 | C5:4 B4:4 G4:4 G#4:4 |
    B4:4 A4:4 G4:4 F4:4 | E4:4 D4:4 E4:4 F4:4 | r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 G4:8 A4:8 G4:8 Bb4:2 |
    r:8 G4:8 A4:8 G4:8 A4:8 G4:8 Bb4:4 | r:8 F4:8 G4:8 F4:8 A4:2 | r:8 F4:8 G4:8 F4:8 G4:8 F4:8 Ab4:4 | r:8 E4:8 F4:8 E4:8 G4:4 E4:4 |
    C4:2 C4:2 | C4:2 D4:2 | C4:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Eb7 | Ebm7 |
    Bbm | Caug C7 | Abm6 | Bb7 |
    Eb Abmaj7 | Gm Bb7 | Eb Eb7 | Ebm7 |
    Bbm | Caug C7 | Abm6 | Bb7 |
    Eb Ab | Eb G7 | Cm7 | D7 Ddim7 |
    Cm | G7 | Cm7 | D7 Ddim7 |
    Cm Gdim7 | Ab Bb7 | Eb Eb7 | Ebm7 |
    Bbm | Caug C7 | Abm | Bb7 |
    Eb Ab | Eb Bb7 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Dernier thème", from: 27, to: 35 },
  ],
};
