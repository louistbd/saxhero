import type { SongSource } from "../core/notation";

/**
 * « I Can't Give You Anything but Love » (Jimmy McHugh, 1928), en sol écrit (si♭ réel), façon Nouvelle-Orléans : le
 * refrain, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const anythinglove: SongSource = {
  id: "anythinglove",
  title: "I Can't Give You Anything but Love",
  credit: "Jimmy McHugh, 1928",
  level: "Facile",
  mood: "Swing sans le sou",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:4 F#4:4 E4:4 G4:4 | F#4:4 E4:4 G4:4 E4:4 |
    A4:1 | A4:8 A#4:8 B4:2. | G4:4 F#4:4 E4:4 G4:4 | F#4:4 E4:4 G4:4 B4:4 |
    D5:1 | B4:8 Bb4:8 A4:2. | G4:8 G#4:8 A4:2. | A4:8 A#4:8 B4:2. |
    D5:4 C5:4 B4:4 A4:4~ | A4:1 | A4:8 A#4:8 B4:2. | B4:8 C5:8 C#5:2. |
    E5:4 D5:4 C5:4 B4:4 | D5:4 C5:4 E4:4 F#4:4 | G4:4 F#4:4 E4:4 G4:4 | F#4:4 E4:4 G4:4 E4:4 |
    A4:1 | A4:8 A#4:8 B4:2. | D5:4 C5:4 B4:4 D5:4 | C5:4 B4:4 D5:4 C5:4 |
    B4:1 | A4:4 G4:2. | E4:4 F#4:4 G4:4 F#4:4 | A4:4 G4:4 F#4:4 G4:4 |
    D5:1 | F#4:4 E4:2. | D#4:4 E4:4 D5:4 C5:4 | E5:4 E5:4 B4:4 B4:4 |
    G4:1~ | G4:2. r:4 | E4:4 F#4:4 G4:4 F#4:4 | A4:4 G4:4 F#4:4 G4:4 |
    D5:1 | F#4:4 E4:2. | D#4:4 E4:4 D5:4 C5:4 | E5:4 E5:4 B4:4 B4:4 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bb/D Dbdim7 |
    Cm7 | F7 | Bb | Bb Gm7 |
    Cm7 | F7 | Bb7 | Bb7 |
    Ebmaj7 | Ebmaj7 Db7 | C7 | C7 |
    F7 | F7 | Bb | Bb/D Dbdim7 |
    Cm7 | F7 | Fm7 | Bb7 |
    Ebmaj7 | Ebmaj7 | Ebmaj7 | Edim7 |
    Bbmaj7/F | G7 | Cm7 | C7 F7 |
    Bb Ebm | Bb/F Bb6 | Ebmaj7 | Edim7 |
    Bbmaj7/F | G7 | Cm7 | C7 F7 |
    Bb Ebm | Bb/F Bb6`,
  arrangement: `drums | drums+ | groove | groove |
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
