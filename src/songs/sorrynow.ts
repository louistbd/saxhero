import type { SongSource } from "../core/notation";

/**
 * « Who's Sorry Now? » (Ted Snyder, 1923), en sol écrit (si♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const sorrynow: SongSource = {
  id: "sorrynow",
  title: "Who's Sorry Now?",
  credit: "Ted Snyder, 1923",
  level: "Facile",
  mood: "Swing sans regret",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | B3:2 D4:4 G4:4 | B4:1 |
    B3:2 D#4:4 F#4:4 | B4:1 | C5:2 B4:4 G#4:4 | E4:2 D#4:4 D4:4 |
    C#4:2 E4:4 B4:4 | A4:1 | C4:2 D4:4 F#4:4 | A4:1 |
    B3:2 D4:4 G4:4 | B4:1 | A4:2 F#4:4 A4:4 | G4:2 F#4:4 E4:4 |
    A4:1~ | A4:2 r:4 r:4 | B3:2 D4:4 G4:4 | B4:1 |
    B3:2 D#4:4 F#4:4 | B4:1 | C5:2 B4:4 A#4:4 | B4:4 C5:2 B4:4 |
    E4:1~ | E4:4 r:4 r:2 | C5:2 B4:4 A4:4 | C5:1 |
    B4:2 A4:4 G4:4 | B4:1 | E4:2 F#4:4 G4:4 | A4:4 B4:2 D4:4 |
    G4:1~ | G4:2 r:2 | C5:2 B4:4 A4:4 | C5:1 |
    B4:2 A4:4 G4:4 | B4:1 | E4:2 F#4:4 G4:4 | A4:4 B4:2 D4:4 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb |
    D7 | D7 | Gaug G7 | G7 |
    C7 | C7 | F7 | F7 |
    Bb | Bdim7 | F | C7 |
    F7 | F7 | Bb | Bb |
    D7 | D7 | Gaug Gdim7 | G7 |
    Cm | G7 | Cm | Cm7b5 |
    Bb | G7 | C7 | Cm7b5 F7 |
    Bb Bdim7 | Cm7 Bb | Cm | Cm7b5 |
    Bb | G7 | C7 | Cm7b5 F7 |
    Bb | Bb`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
