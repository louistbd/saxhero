import type { SongSource } from "../core/notation";

/**
 * « On the Sunny Side of the Street » (Jimmy McHugh, 1930), en ré écrit (fa réel) : phrase, solo écrit pour le jeu, pont,
 * phrase. Les croches pointées du thème sont devenues des croches balancées. Contrôle : docs/sources.md.
 */
export const sunnyside: SongSource = {
  id: "sunnyside",
  title: "On the Sunny Side of the Street",
  credit: "Jimmy McHugh, 1930",
  level: "Facile",
  mood: "Swing ensoleillé",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.6666666666666666,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. F#4:8 E4:8 | D4:4 E4:4 F#4:4 A4:4 | F#5:2. F#5:8 F5:8 |
    E5:4 D5:4 B4:4 G4:4 | F#4:2 E4:2 | D4:4 E4:4 F#4:4 D5:4 | C#5:2. A#4:8 B4:8 |
    D5:4 B4:8 G4:8~ G4:8 F#4:8 E4:4 | D4:2. r:4 | r:4 A4:4 F#4:8 A4:8 D5:4 | C#5:4 A#4:4 F#4:2 |
    r:4 B4:4 D5:8 B4:8 G4:4 | E4:4 G4:4 F#4:4 A#4:4 | B4:4 D5:8 B4:8 F#4:2 | G#4:4 B4:4 D5:4 B4:4 |
    E5:4 D5:8 B4:8 C#5:4 A4:4 | D5:8 r:8 D5:4 D5:4 D5:4 | D5:2 E4:8 G4:4 F#4:8~ | F#4:2 D5:4 D5:4 |
    D5:2 F#4:8 A4:4 G4:8~ | G4:2. D5:4 | D5:2 F#4:8 A4:4 G#4:8~ | G#4:2. B4:4 |
    C#5:4 E5:4 r:4 F#4:4 | G4:4 B4:4 r:4 F#4:8 E4:8 | D4:4 E4:4 F#4:4 A4:4 | F#5:2. F#5:8 F5:8 |
    E5:4 D5:4 B4:4 G4:4 | F#4:2 E4:2 | D4:4 E4:4 F#4:4 D5:4 | C#5:2. A#4:8 B4:8 |
    D5:4 B4:8 G4:8~ G4:8 F#4:8 E4:4 | D4:4 r:4 r:2 | D4:4 E4:4 F#4:4 D5:4 | C#5:2. A#4:8 B4:8 |
    D5:4 B4:8 G4:8~ G4:8 F#4:8 E4:4 | D4:1`,
  chords: `F Dm7 | Gm7 C7 | F | A7 |
    Bb | Em7b5 A7 | Dm7 | G7 |
    Gm7 C7 | F C7 | F | A7 |
    Bb | Em7b5 A7 | Dm7 | G7 |
    Gm7 C7 | F | F7 Cm7 | F7 |
    Bb6 F9 | Bb6 Ab7 | G7 Dm7 | G7 |
    C7 C7/G | C7 | F | A7 |
    Bb | Em7b5 A7 | Dm7 | G7 |
    Gm7 C7 | F D7 | Dm7 | G7 |
    Gm7 C7 | F6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Thème", from: 2, to: 10 },
    { name: "Solo", from: 11, to: 17 },
    { name: "Pont", from: 18, to: 26 },
    { name: "Dernier thème", from: 27, to: 38 },
  ],
};
