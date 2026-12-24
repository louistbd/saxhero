import type { SongSource } from "../core/notation";

/**
 * « Ain't She Sweet » (Milton Ager, 1927), en do écrit (mi♭ réel), façon Nouvelle-Orléans : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const aintshesweet: SongSource = {
  id: "aintshesweet",
  title: "Ain't She Sweet",
  credit: "Milton Ager, 1927",
  level: "Facile",
  mood: "Fanfare sucrée",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:2 G#4:2 | G4:2 r:4 A4:8 G4:8 |
    A4:4 A4:4 G#4:4 G#4:4 | G4:2 r:4 A4:8 G4:8 | C5:4 C5:4 B4:4 B4:4 | A4:4 A4:4 A4:8 G4:8 F4:4 |
    E4:2 D4:2 | C4:2. r:4 | A4:2 G#4:2 | G4:2 r:4 A4:8 G4:8 |
    A4:4 A4:4 G#4:4 G#4:4 | G4:2 r:4 A4:8 G4:8 | C5:4 C5:4 B4:4 B4:4 | A4:4 A4:4 A4:8 G4:8 F4:4 |
    E4:2 D4:2 | C4:4 C5:4 C5:4 C5:4 | C5:1~ | C5:4 C5:4 C5:4 C5:4 |
    C5:2 G4:2 | r:4 C5:4 C5:4 C5:4 | C5:1~ | C5:4 C5:4 C5:4 C5:4 |
    C5:2 G4:2~ | G4:1 | A4:2 G#4:2 | G4:2 r:4 A4:8 G4:8 |
    A4:4 A4:4 G#4:4 G#4:4 | G4:2 r:4 A4:8 G4:8 | C5:4 C5:4 B4:4 B4:4 | A4:4 A4:4 A4:8 G4:8 F4:4 |
    E4:2 D4:2 | C4:2 r:2 | A4:2 G#4:2 | G4:2 r:4 A4:8 G4:8 |
    A4:4 A4:4 G#4:4 G#4:4 | G4:2 r:4 A4:8 G4:8 | C5:4 C5:4 B4:4 B4:4 | A4:4 A4:4 A4:8 G4:8 F4:4 |
    E4:2 D4:2 | C4:2 r:2`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Bb7 |
    Eb B | Bb7 | Eb G7 | C7 |
    F7 Bb7 | Eb | Eb B | Bb7 |
    Eb B | Bb7 | Eb G7 | C7 |
    F7 Bb7 | Eb | Ab | Ab |
    Eb | Eb | Ab | Ab |
    Eb | Bb7 | Eb B | Bb7 |
    Eb B | Bb7 | Eb G7 | C7 |
    F7 Bb7 | Eb | Eb B | Bb7 |
    Eb B | Bb7 | Eb G7 | C7 |
    F7 Bb7 | Eb`,
  arrangement: `drums | drums+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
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
