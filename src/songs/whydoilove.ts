import type { SongSource } from "../core/notation";

/**
 * « Why Do I Love You? » (Jerome Kern, 1927), en sol écrit (si♭ réel), en bossa : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const whydoilove: SongSource = {
  id: "whydoilove",
  title: "Why Do I Love You?",
  credit: "Jerome Kern, 1927",
  level: "Facile",
  mood: "Bossa amoureuse",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 136,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "bossa",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | G4:4 D4:4 C#4:4 D4:4 | G4:1 |
    G4:4 D4:4 C#4:4 D4:4 | F#4:1 | B4:4 D4:4 C#4:4 D4:4 | B4:1 |
    B4:4 D5:4 C5:4 A4:4~ | A4:1 | A4:4 B4:4 A4:2~ | A4:4 G4:4 E4:4 G4:4 |
    D5:1 | F#4:1 | E4:4 G4:4 E4:2~ | E4:4 D4:4 E4:4 G4:4 |
    B4:1 | A4:1 | G4:4 D4:4 C#4:4 D4:4 | G4:1 |
    G4:4 D4:4 C#4:4 D4:4 | F#4:1 | B4:4 D4:4 C#4:4 D4:4 | B4:1 |
    B4:4 D5:4 C5:4 A4:4~ | A4:1 | A4:4 B4:4 A4:2~ | A4:4 G4:4 A4:4 B4:4 |
    E5:1 | C5:1 | B4:4 D4:4 C#4:4 D4:4 | D5:2 B4:2 |
    G4:1~ | G4:4 r:4 r:2 | A4:4 B4:4 A4:2~ | A4:4 G4:4 A4:4 B4:4 |
    E5:1 | C5:1 | B4:4 D4:4 C#4:4 D4:4 | D5:2 B4:2 |
    G4:1~ | G4:4 r:4 r:2`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Dbdim7 |
    F7/C | F7 | Bb | G7 |
    Cm7 | F7 | Bbmaj7 | Bb/D Dbdim7 |
    Cm7 | F7 | Bb6 | Gm7 |
    Cm7 | F7 | Bb | Dbdim7 |
    F7/C | F7 | Bb | G7 |
    Cm7 | F7 | Bbmaj7 | Bb7 |
    Ebmaj7 | Ab9 | Bb | Cm7 F7 |
    Bb Eb | Bb | Bbmaj7 | Bb7 |
    Ebmaj7 | Ab9 | Bb | Cm7 F7 |
    Bb Eb | Bb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
