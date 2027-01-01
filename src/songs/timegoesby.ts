import type { SongSource } from "../core/notation";

/**
 * « As Time Goes By » (Herman Hupfeld, 1931), en sol écrit (si♭ réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const timegoesby: SongSource = {
  id: "timegoesby",
  title: "As Time Goes By",
  credit: "Herman Hupfeld, 1931",
  level: "Moyen",
  mood: "La ballade de Casablanca",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 92,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. r:8 B4:8 | C5:8 B4:8 A4:8 G4:8 A4:4. B4:8 | D5:8 C5:8 B4:8 A4:8 C5:4. D5:8 |
    G5:8 F#5:8 E5:8 D5:8 E5:2 | r:2. F#5:4 | A5:8 G5:8 F#5:8 E5:8 F#5:4 G5:4 | D5:4 D5:4 G4:4 A4:4 | B4:1~ |
    B4:2 r:4. B4:8 | C5:8 B4:8 A4:8 G4:8 A4:4. B4:8 | D5:8 C5:8 B4:8 A4:8 C5:4. D5:8 | G5:8 F#5:8 E5:8 D5:8 E5:2 |
    r:2. F#5:4 | A5:8 G5:8 F#5:8 E5:8 F#5:4 G5:4 | D5:4 D5:4 G4:4 A4:4 | G4:1~ | G4:2 r:2 |
    G4:8 A4:8 G4:8 E5:8~ E5:4 E5:4 | E5:8 F5:8 E5:8 D#5:8 E5:2 | A4:8 B4:8 A4:8 E5:8~ E5:4 E5:4 |
    E5:8 F5:8 E5:8 D#5:8 E5:2 | B4:8 C5:8 B4:8 G5:8~ G5:4 G5:4 | G5:8 F#5:8 G5:8 F#5:8 A5:4 F#5:4 |
    E5:4 E5:4 B4:4 B4:4 | D5:2. r:8 B4:8 | C5:8 B4:8 A4:8 G4:8 A4:8 A4:4 B4:8 |
    D5:8 C5:8 B4:8 A4:8 C5:8 C5:4 D5:8 | G5:8 F#5:8 E5:8 D5:8 E5:2 | r:2. F#5:4 | A5:8 G5:8 F#5:8 E5:8 F#5:4 G5:4 |
    D5:4 D5:2 B4:4 | D5:2 D5:2 | G5:1`,
  chords: `Bb6 Gm7 | Cm7 F7 | Cm7 F7 | Fm6 F7 |
    Bb6 Cm7 | C#dim7 Dm7 | C7 | Cm7 F7 |
    Bbmaj7 | Cm7 F7 | Cm7 F7 | Fm6 F7 |
    Bb6 Cm7 | C#dim7 Dm7 | C7 | Cm7 F7 |
    Bb6 | Fm7 Bb7 | Ebmaj7 | G7 |
    Cm | Edim7 | Gm Eb7 | C7 |
    F7 Fdim7 | F7 | Cm7 F7 | Fm6 F7 |
    Bb6 Cm7 | C#dim7 Dm7 | C7 | Dm7 G7 |
    Cm7 F7 | Bb6`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Première phrase", from: 2, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
  ],
};
