import type { SongSource } from "../core/notation";

/**
 * « Dancing in the Dark » (Arthur Schwartz, 1931), en sol écrit (si♭ réel), en swing souple : le refrain entier.
 * Contrôle : docs/sources.md.
 */
export const dancingdark: SongSource = {
  id: "dancingdark",
  title: "Dancing in the Dark",
  credit: "Arthur Schwartz, 1931",
  level: "Facile",
  mood: "Longues notes, lumière basse",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | F#4:4. F#4:8 F#4:4. F#4:8 | F#4:1~ | F#4:2 E4:4. F#4:8 | G4:2 F#4:4. E4:8 | C5:4. C5:8 C5:4. C5:8 |
    C5:1~ | C5:2 A4:4. B4:8 | C5:2 B4:4. A4:8 | D5:4. D5:8 D5:4. D5:8 | D5:4 E5:2 D5:4 | F5:4. E5:8 D5:2~ | D5:1 |
    C5:4 D5:2 C5:4 | Eb5:4. D5:8 C5:2~ | C5:2 Bb4:2 | A4:1 | F#4:4. F#4:8 F#4:4. F#4:8 | F#4:1~ |
    F#4:2 E4:4. F#4:8 | G4:2 F#4:4. E4:8 | C5:4. C5:8 C5:4. C5:8 | C5:1~ | C5:2 A4:4. B4:8 | C5:2 B4:4. A4:8 |
    D5:4. D5:8 D5:4. D5:8 | D5:4 E5:2 D5:4 | F5:1 | F#5:1 | G5:2. G5:4 | G5:2. G5:4 | G5:1~ | G5:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Bbdim7 | Bbdim7 | Cm7 | Cm7 |
    Cm7b5 | F7 | Bb | Bbm |
    Dm7b5 | G7 | Cm7b5 | B7 |
    B7 F#9 | F9 | Bbmaj7 | Bbmaj7 |
    Bbdim7 | Bbdim7 | Cm7 | Cm7 |
    Cm7b5 | F7 | Bb | Bbm |
    Fm7b5 | F7 | Bb Bb Bb Db | C7 C7 C7 Bmaj7 |
    C7 Bbdim7 | Bb`,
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
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première moitié", from: 3, to: 18 },
    { name: "Deuxième moitié", from: 19, to: 34 },
  ],
};
