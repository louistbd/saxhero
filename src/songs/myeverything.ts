import type { SongSource } from "../core/notation";

/**
 * « You're My Everything » (Harry Warren, 1931), en ré écrit (fa réel), en swing vif : le refrain, puis sa
 * deuxième moitié. Contrôle : docs/sources.md.
 */
export const myeverything: SongSource = {
  id: "myeverything",
  title: "You're My Everything",
  credit: "Harry Warren, 1931",
  level: "Moyen",
  mood: "Déclaration sans détour",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 F#5:4. E5:8 | E5:4. D5:8 F#4:2~ | F#4:2 D4:8 F#4:8 A4:8 D5:8 | C#5:1~ | C#5:2 B4:4. F#4:8 |
    A4:4. G4:8 G4:2~ | G4:2 G4:8 B4:8 D5:8 G4:8 | F#4:1~ | F#4:2 E4:4 F#4:4 | A4:4 A4:4 A4:4 A4:4 |
    C5:4 C5:4 C5:4 C5:4 | B4:4. A4:8 A4:2~ | A4:2 B4:4 C#5:4 | D5:4 D5:4 D5:4 D5:4 | C#5:4 B4:4 C#5:4 D5:4 |
    E5:4. A4:8 A4:2~ | A4:4 r:4 F#5:4. E5:8 | E5:4. D5:8 F#4:2~ | F#4:2 D4:8 F#4:8 A4:8 D5:8 | C#5:1~ |
    C#5:2 B4:4. F#4:8 | A4:4. G4:8 G4:2~ | G4:2 G4:8 B4:8 D5:8 E5:8 | C#5:1~ | C#5:2 A#4:4 C#5:4 |
    D5:4 D5:4 D5:4 D5:4 | E5:2. F#5:4 | E5:8 D5:8 B4:8 G4:8 E4:2~ | E4:2 F#4:4 G4:4 | A4:4 A4:4 C5:4 C5:4 |
    B4:4 A4:4 E5:4 F#5:4 | D5:1 | r:2 F#5:4. E5:8 | E5:4. D5:8 F#4:2~ | F#4:2 D4:8 F#4:8 A4:8 D5:8 | C#5:1~ |
    C#5:2 B4:4. F#4:8 | A4:4. G4:8 G4:2~ | G4:2 G4:8 B4:8 D5:8 E5:8 | C#5:1~ | C#5:2 A#4:4 C#5:4 |
    D5:4 D5:4 D5:4 D5:4 | E5:2. F#5:4 | E5:8 D5:8 B4:8 G4:8 E4:2~ | E4:2 F#4:4 G4:4 | A4:4 A4:4 C5:4 C5:4 |
    B4:4 A4:4 E5:4 F#5:4 | D5:1~ | D5:1`,
  chords: `F Dm7 | Gm7 C7 | F | F |
    E7 | A7 D7 | Gm | Gm Gm7 |
    C7 | C7 | F | D7 |
    Gm7 | C7 C#dim7 | Dm Dm7 | G7 |
    Gm7 | C7 | F | F |
    E7 | A7 D7 | Gm | Gm |
    A7 Bb7 | A7 | Dm | F7/C F7/C F7/C Faug |
    Bb | Bbm6 | F D7 | Gm7 C7 |
    F Abdim7 | Gm7 C7 | F | F |
    E7 | A7 D7 | Gm | Gm |
    A7 Bb7 | A7 | Dm | F7/C F7/C F7/C Faug |
    Bb | Bbm6 | F D7 | Gm7 C7 |
    F6 Bb9 | F6`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Première moitié", from: 2, to: 18 },
    { name: "Deuxième moitié", from: 19, to: 34 },
    { name: "Encore la deuxième", from: 35, to: 50 },
  ],
};
