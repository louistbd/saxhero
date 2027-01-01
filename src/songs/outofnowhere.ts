import type { SongSource } from "../core/notation";

/**
 * « Out of Nowhere » (Johnny Green, 1931), en sol écrit (si♭ réel), en swing moyen : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const outofnowhere: SongSource = {
  id: "outofnowhere",
  title: "Out of Nowhere",
  credit: "Johnny Green, 1931",
  level: "Facile",
  mood: "Une rencontre venue de nulle part",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | D4:8 E4:8 F#4:8 A4:8~ A4:2~ | A4:4 G4:4 D4:4 E4:4 | F4:2 F4:2~ | F4:1 |
    D4:8 E4:8 F#4:8 A4:8~ A4:2~ | A4:4 G4:4 D4:4 E4:4 | F#4:1~ | F#4:2 r:2 | E4:8 F4:8 E4:8 C5:8~ C5:2 |
    E4:8 F4:8 E4:8 B4:8~ B4:4 E4:4 | B4:1 | A4:1 | Bb4:4t A4:4t G4:4t G4:2 |
    G4:4t A4:4t Bb4:4t Bb4:4t G4:4t Bb4:4t | E5:1 | D5:2 r:2 | D4:8 E4:8 F#4:8 A4:8~ A4:2~ | A4:4 G4:4 D4:4 E4:4 |
    F4:2 F4:2~ | F4:1 | D4:8 E4:8 F#4:8 A4:8~ A4:2~ | A4:4 G4:4 D4:4 E4:4 | F#4:1~ | F#4:2 r:2 |
    E4:8 F4:8 E4:8 C5:8~ C5:2 | E4:4t F4:4t E4:4t B4:4t C5:4t D5:4t | E5:1 | B4:1 | A4:8 F#4:4 G4:8 E4:4 F#4:4 |
    D4:2 B4:2 | G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Dbm7 | Gb7 | Bbmaj7 | Bbmaj7 |
    Dm7 | G7 | Cm7 | Fm7b5 G7 |
    Cm7 | Cm7 | Gb7 | Gb7 |
    Cm7 | F7 | Bbmaj7 | Bbmaj7 |
    Dbm7 | Gb7 | Bbmaj7 | Bbmaj7 |
    Dm7 | G7 | Cm7 | Dm7b5 G7 |
    Cm7 | Ab7 | Dm7 Db | Cm7 F7 |
    Bbmaj7 | Bb`,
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
    { name: "Première moitié", from: 3, to: 18 },
    { name: "Deuxième moitié", from: 19, to: 34 },
  ],
};
