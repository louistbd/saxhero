import type { SongSource } from "../core/notation";

/**
 * « All of Me » (Gerald Marks et Seymour Simons, 1931), en do écrit (mi♭ réel), en swing vif : le refrain, puis sa
 * deuxième moitié. Contrôle : docs/sources.md.
 */
export const allofme: SongSource = {
  id: "allofme",
  title: "All of Me",
  credit: "Gerald Marks et Seymour Simons, 1931",
  level: "Moyen",
  mood: "Le tube de tous les bœufs",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C5:4 G4:8 E4:8~ E4:2~ | E4:2 C5:4t D5:4t C5:4t | B4:4 G#4:8 E4:8~ E4:2~ | E4:1 | A4:4. G4:8 E4:2~ |
    E4:4 D#4:4 E4:4t Bb4:4t A4:4t | G4:2 F4:2~ | F4:1 | E4:4. Eb4:8 D4:2~ | D4:2 E4:4t G#4:4t B4:4t | D5:2 C5:2~ |
    C5:1 | B4:4. Bb4:8 A4:2~ | A4:2 A4:4t D5:4t B4:4t | A4:1 | B4:1 | C5:4 G4:8 E4:8~ E4:2~ |
    E4:2 C5:4t D5:4t C5:4t | B4:4 G#4:8 E4:8~ E4:2~ | E4:1 | A4:4. G4:8 E4:2~ | E4:4 D#4:4 E4:4t Bb4:4t A4:4t |
    G4:2 F4:2~ | F4:1 | D5:2 C5:4 B4:4 | D5:2. C5:4 | B4:2 E4:4 G4:4 | B4:2. A4:4 | C5:2 A4:4 C5:4 | E5:2 E5:2 |
    C5:1~ | C5:1 | C5:4 G4:8 E4:8~ E4:2~ | E4:2 C5:4t D5:4t C5:4t | B4:4 G#4:8 E4:8~ E4:2~ | E4:1 |
    A4:4. G4:8 E4:2~ | E4:4 D#4:4 E4:4t Bb4:4t A4:4t | G4:2 F4:2~ | F4:1 | D5:2 C5:4 B4:4 | D5:2. C5:4 |
    B4:2 E4:4 G4:4 | B4:2. A4:4 | C5:2 A4:4 C5:4 | E5:2 E5:2 | C5:1~ | C5:1`,
  chords: `Eb6 Gbdim7 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 |
    G7 | G7 | C7 | C7 |
    Fm | Fm | G7 | G7 |
    Cm | Cm | F7 | F7 |
    Fm7 | Bb7 | Ebmaj7 | Ebmaj7 |
    G7 | G7 | C7 | C7 |
    Fm | Fm | Ab | Abm |
    Ebmaj7 Gm7 | C7 | Fm7 | Bb7 |
    Eb6 Gbdim7 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 |
    G7 | G7 | C7 | C7 |
    Fm | Fm | Ab | Abm |
    Ebmaj7 Gm7 | C7 | Fm7 | Bb7 |
    Eb6 Gbdim7 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Encore le refrain", from: 35, to: 50 },
  ],
};
