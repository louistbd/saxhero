import type { SongSource } from "../core/notation";

/**
 * « Sweet Lorraine » (Cliff Burwell, 1928), en sol écrit (si♭ réel), en ballade : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const sweetlorraine: SongSource = {
  id: "sweetlorraine",
  title: "Sweet Lorraine",
  credit: "Cliff Burwell, 1928",
  level: "Moyen",
  mood: "Ballade gourmande",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:2 r:4 A#4:4 | B4:4 B4:4 B4:2~ |
    B4:4 A4:8 B4:8 C5:8 D5:8 B4:8 A4:8 | G4:4 G4:4 G4:2~ | G4:4 F#4:8 G4:8 A4:8 B4:8 G4:8 F#4:8 | E4:4 E4:4 E4:2~ |
    E4:4 D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 | D5:1~ | D5:2 r:4 A#4:4 | B4:4 B4:4 B4:2~ |
    B4:4 A4:8 B4:8 C5:8 D5:8 B4:8 A4:8 | G4:4 G4:4 G4:2~ | G4:4 F#4:8 G4:8 A4:8 B4:8 G4:8 F#4:8 | E4:4 E4:4 E4:2~ |
    E4:4 D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 | G4:1 | E5:4 D5:4 E5:4 D5:4 | C5:8 D5:8 E5:8 F#5:8 E5:4 D5:4 |
    C5:4 C5:4 C5:2 | C5:8 D5:8 E5:8 F5:8 E5:4 D5:4 | C5:2. r:4 | A4:8 B4:8 C5:8 D5:8 C5:4 B4:4 |
    A4:4 A4:4 A4:2 | A4:8 B4:8 C5:8 D5:8 C5:4 B4:4 | A4:2 r:4 A#4:4 | B4:4 B4:4 B4:2~ |
    B4:4 A4:8 B4:8 C5:8 D5:8 B4:8 A4:8 | G4:4 G4:4 G4:2~ | G4:4 F#4:8 G4:8 A4:8 B4:8 G4:8 F#4:8 | E4:4 E4:4 E4:2~ |
    E4:4 D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 | G4:2 r:4 A#4:4 | B4:4 B4:4 B4:2~ | B4:4 A4:8 B4:8 C5:8 D5:8 B4:8 A4:8 |
    G4:4 G4:4 G4:2~ | G4:4 F#4:8 G4:8 A4:8 B4:8 G4:8 F#4:8 | E4:4 E4:4 E4:2~ | E4:4 D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Cm7 F7 | Bb G7 |
    C7 F7 | Gm7 | Eb7 D7 | G7 C7 |
    F7 | Dm7 | G7 F7 | Bb G7 |
    C7 F7 | Gm7 | Eb7 D7 | G7 C7 |
    F7 | Bb | Fm7 Bb7 | Eb G7 |
    Cm7 Eb7 | Ab G7 | Cm7 Eb7 | Ab7 G7 |
    G7 F7 | Ab7 G7 | G7 F7 | Bb Ab7 |
    C7 F7 | Gm7 | Eb7 D7 | G7 C7 |
    F7 | Bb | Bb Ab7 | C7 F7 |
    Gm7 | Eb7 D7 | G7 C7 | F7 |
    Bb | Bb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
