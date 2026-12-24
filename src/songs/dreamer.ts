import type { SongSource } from "../core/notation";

/**
 * « I'm a Dreamer, Aren't We All » (Ray Henderson, 1929), en do écrit (mi♭ réel), en bossa : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const dreamer: SongSource = {
  id: "dreamer",
  title: "I'm a Dreamer, Aren't We All",
  credit: "Ray Henderson, 1929",
  level: "Facile",
  mood: "Bossa rêveuse",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 0,
  style: "bossa",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | C5:2. B4:4 | D5:2 C5:2 |
    B4:2 F#4:4 B4:4~ | B4:1 | Bb4:2. A4:4 | C5:2 Bb4:2 |
    A4:2 E4:4 G4:4~ | G4:1 | F4:2. E4:4 | G4:2. F4:4 |
    A4:2. G4:4 | B4:2. A4:4 | C5:2. B4:4 | D5:2. A4:4 |
    D5:1~ | D5:1 | C5:2. B4:4 | D5:2 C5:2 |
    B4:2 F#4:4 B4:4~ | B4:1 | Bb4:2. A4:4 | C5:2 Bb4:2 |
    A4:2 E4:4 G4:4~ | G4:1 | F4:2. E4:4 | G4:2. F4:4 |
    A4:4 G4:4 B4:4 A4:4 | C5:4 B4:4 D5:4 C5:4 | E5:1 | r:4 B4:4 A4:4 G4:4 |
    C5:1~ | C5:2. r:4 | F4:2. E4:4 | G4:2. F4:4 |
    A4:4 G4:4 B4:4 A4:4 | C5:4 B4:4 D5:4 C5:4 | E5:1 | r:4 B4:4 A4:4 G4:4 |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    D7 | D7 | Db7 | Db7 |
    C7 | C7 | Fm7 | Fm7b5 |
    Eb6 | Ebmaj7 | Cm7 F#aug | F7 |
    Abm6 | Bb7 | Eb | Eb |
    D7 | D7 | Db7 | Db7 |
    C7 | C7 | Fm7 | Fm7b5 |
    Eb6 D7 | G7 Cm7 | F9 | Bb7 |
    Eb Ab7 | Eb | Fm7 | Fm7b5 |
    Eb6 D7 | G7 Cm7 | F9 | Bb7 |
    Eb Ab7 | Eb`,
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
