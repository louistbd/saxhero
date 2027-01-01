import type { SongSource } from "../core/notation";

/**
 * « Beautiful Love » (Victor Young, Wayne King et Egbert Van Alstyne, 1931), en mi mineur écrit (sol mineur réel),
 * à quatre temps comme les jazzmen la jouent : le refrain deux fois, avec ses deux fins. Les anticipations de la
 * transcription sont remises sur le temps. Contrôle : docs/sources.md.
 */
export const beautifullove: SongSource = {
  id: "beautifullove",
  title: "Beautiful Love",
  credit: "Victor Young, Wayne King et Egbert Van Alstyne, 1931",
  level: "Facile",
  mood: "Mineur, grave et chantant",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:4 E4:4 F#4:4 G4:4 | B4:2. A4:4 | G4:4. F#4:8 E4:4 F#4:4 | G4:1 | r:4 G4:4 A4:4 B4:4 | D5:2. C5:4 |
    B4:4. A4:8 G4:4 A4:4 | B4:1 | r:4 B4:4 C#5:4 D#5:4 | F#5:2 E5:4 B4:4 | D5:2 C5:4 E4:4 | F#4:1 |
    r:4 F#4:4 G4:4 A4:4 | B4:2. E4:4 | D#4:2. E4:4 | F#4:1 | r:4 E4:4 F#4:4 G4:4 | B4:2. A4:4 |
    G4:4. F#4:8 E4:4 F#4:4 | G4:1 | r:4 G4:4 A4:4 B4:4 | D5:2. C5:4 | B4:4. A4:8 G4:4 A4:4 | B4:1 |
    r:4 B4:4 C#5:4 D#5:4 | F#5:2 E5:4 B4:4 | D5:2 C5:4 E4:4 | F#4:1 | r:4 F#4:4 G4:4 A4:4 | B4:2 D#4:4 E4:4 |
    G4:2 F#4:2 | E4:1~ | E4:1`,
  chords: `Gm | Am7b5 D7 | Am7b5 | D7 |
    Gm | Gm | Cm7 | F7 |
    Bbmaj7 | Am7b5 D7 | Gm | Cm7 |
    Eb7 | D7 | Gm | C7 |
    Am7b5 | D7 | Am7b5 | D7 |
    Gm | Gm | Cm7 | F7 |
    Bbmaj7 | Am7b5 D7 | Gm | Cm7 |
    Eb7 | D7 | Gm E7 | Eb7 D7 |
    Gm | Gm`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Premier tour", from: 2, to: 18 },
    { name: "Deuxième tour", from: 19, to: 34 },
  ],
};
