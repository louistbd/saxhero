import type { SongSource } from "../core/notation";

/**
 * « Make Believe » (Jerome Kern, 1927), en ré écrit (fa réel), en bossa : le refrain, puis sa dernière phrase. Contrôle
 * : docs/sources.md.
 */
export const makebelieve: SongSource = {
  id: "makebelieve",
  title: "Make Believe",
  credit: "Jerome Kern, 1927",
  level: "Facile",
  mood: "Bossa des faux-semblants",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 2,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:2 A4:4. F#4:8 | A4:4. G4:8 C#4:2~ | C#4:2 C#5:2 |
    B4:2 B4:2~ | B4:2 B4:4. A4:8 | B4:4. A4:8 D4:2~ | D4:2 r:4 F#4:8t A4:8t F#5:8t |
    E5:1~ | E5:2 D5:4. B4:8 | C#5:2 B4:4. E5:8 | A4:2 G4:4. D5:8 |
    F#4:2 F#4:2~ | F#4:2 E4:4. B4:8 | A4:2 D4:4. C#5:8 | B4:2 E4:4. D5:8 |
    C#5:1~ | C#5:2 A4:4. F#4:8 | A4:4. G4:8 C#4:2~ | C#4:2 C#5:2 |
    B4:2 B4:2~ | B4:2 B4:4. A4:8 | B4:4. A4:8 D4:2~ | D4:2 r:4 F#4:8t A4:8t F#5:8t |
    E5:1~ | E5:2 E5:4. D5:8 | E5:2 E5:4. D5:8 | F5:2 E5:4. D5:8 |
    F#5:1~ | F#5:2 A4:4. F#4:8 | A4:4. G4:8 C#4:2~ | C#4:2 E5:2 |
    D5:1~ | D5:2 E5:4. D5:8 | E5:2 E5:4. D5:8 | F5:2 E5:4. D5:8 |
    F#5:1~ | F#5:2 A4:4. F#4:8 | A4:4. G4:8 C#4:2~ | C#4:2 E5:2 |
    D5:1~ | D5:2 r:2`,
  chords: `F Dm7 | Gm7 C7 | C7 | C7 |
    C7 | C7 | F | F |
    F | F | C7 Gm | C7 Gm |
    C7 | C7 | F | G7 |
    C7 | C7 | C7 | C7 |
    C7 | C7 | F | F |
    G7 | G7 | Bb | G7 |
    F | F | C7 | C7 |
    F | F | Bb | G7 |
    F | F | C7 | C7 |
    F | F`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | shout | shout |
    shout | shout | shout | shout+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
