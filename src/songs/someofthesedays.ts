import type { SongSource } from "../core/notation";

/**
 * « Some of These Days » (Shelton Brooks, 1910), en sol écrit (si♭ réel), façon Nouvelle-Orléans : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const someofthesedays: SongSource = {
  id: "someofthesedays",
  title: "Some of These Days",
  credit: "Shelton Brooks, 1910",
  level: "Moyen",
  mood: "Dixieland d'adieu",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 154,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 B4:8 A#4:8 B4:8 | A4:1~ | A4:4 B4:8 B4:8~ B4:4 A4:4 |
    G4:2 E4:2~ | E4:4 B4:4 A#4:4 B4:4 | A4:1~ | A4:4 B4:8 B4:8~ B4:4 A4:4 |
    G4:2 E4:2~ | E4:4 E4:4 D#4:4 E4:4 | C5:2 C5:2~ | C5:4 B4:4 G#4:4 E4:4 |
    B4:2 B4:2~ | B4:4 E4:4 F#4:4 G4:4 | B4:2 B4:2~ | B4:4 B4:8 B4:8 E5:4 B4:4 |
    D5:1~ | D5:4 D5:4 D5:4 B4:4 | G4:2 G4:2~ | G4:4 B4:4 B4:4 E5:4 |
    C5:2 C5:2~ | C5:4 C5:4 C5:4 C5:4 | B4:2 B4:2~ | B4:4 B4:4 B4:4 C5:4 |
    A4:1~ | A4:4 E4:4 D#4:4 E4:4 | E5:2 E5:2~ | E5:4 E5:4 D#5:4 E5:4 |
    D5:2 B4:2~ | B4:4 D5:8 E5:8~ E5:8 D5:8 B4:8 G#4:8 | B4:2 B4:2 | r:4 B4:8 D5:8~ D5:8 B4:8 A4:4 |
    G4:1~ | G4:4 B4:4 A#4:4 B4:4 | E5:2 E5:2~ | E5:4 E5:4 D#5:4 E5:4 |
    D5:2 B4:2~ | B4:4 D5:8 E5:8~ E5:8 D5:8 B4:8 G#4:8 | B4:2 B4:2 | r:4 B4:8 D5:8~ D5:8 B4:8 A4:4 |
    G4:1~ | G4:4 r:4 r:2`,
  chords: `Bb Gm7 | Cm7 F7 | D7 | D7 |
    Gm | Gm | D7 | D7 |
    Gm | Gm | Gaug | G7 |
    C7 | C7 | C7 | C7 |
    F7 | F7 | Bb | Bb7 |
    Eb | Eb | G7 | G7 |
    Cm | Cm/Bb D7 | Eb | Edim7 |
    Bb/F Ab9 | G7 | C7 | F7 |
    Bb Cm7 | Bb | Eb | Edim7 |
    Bb/F Ab9 | G7 | C7 | F7 |
    Bb Cm7 | Bb`,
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
