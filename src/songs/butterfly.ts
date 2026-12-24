import type { SongSource } from "../core/notation";

/**
 * « Poor Butterfly » (Raymond Hubbell, 1916), en sol écrit (si♭ réel), en bossa : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const butterfly: SongSource = {
  id: "butterfly",
  title: "Poor Butterfly",
  credit: "Raymond Hubbell, 1916",
  level: "Facile",
  mood: "Bossa du papillon",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:4 D4:4 D#4:4 E4:4 | C5:1~ | C5:4 B4:8 A4:8 C5:4 B4:4 |
    A4:2 A4:2~ | A4:4 G4:4 A#3:4 B3:4 | G4:1~ | G4:4 A#3:8 B3:8 G4:4 F#4:4 |
    F#4:1~ | F#4:4 E4:4 A#3:4 B3:4 | F#4:4 E4:8 F#4:8 E4:2~ | E4:4 D4:4 C#4:4 D4:4 |
    A4:4 G4:8 A4:8 G4:2~ | G4:4 E4:4 F#4:4 G4:4 | B4:4 A4:8 B4:8 A4:2~ | A4:4 G4:4 D#4:4 E4:4 |
    A4:1~ | A4:4 D4:4 D#4:4 E4:4 | C5:1~ | C5:4 B4:8 A4:8 C5:4 B4:4 |
    A4:2 A4:2~ | A4:4 G4:4 A#3:4 B3:4 | G4:1~ | G4:4 A#3:8 B3:8 G4:4 F#4:4 |
    F#4:1~ | F#4:2 E4:4 B3:4 | C4:4 D4:8 E4:8 D5:2~ | D5:4 C5:8 B4:8 D5:4 C5:4 |
    C5:4 A#4:8 B4:8 F#4:2~ | F#4:4 G4:4 B3:4 F#4:4 | E4:1~ | E4:4 C#4:8 D4:8 C5:4 B4:4 |
    G4:1~ | G4:4 r:4 r:2 | C4:4 D4:8 E4:8 D5:2~ | D5:4 C5:8 B4:8 D5:4 C5:4 |
    C5:4 A#4:8 B4:8 F#4:2~ | F#4:4 G4:4 B3:4 F#4:4 | E4:1~ | E4:4 C#4:8 D4:8 C5:4 B4:4 |
    G4:1~ | G4:4 r:4 r:2`,
  chords: `Bb Gm7 | Cm7 F7 | Cm7 | F7 |
    Bbmaj7 | Bbmaj7 | Daug | Daug |
    G7 | G7 | Cm7 | F7 |
    Am7b5 Daug | Gm7 | C7 | C7 |
    Cm7 | F7 | Cm7 | F7 |
    Bbmaj7 | Bbmaj7 | Daug | Daug |
    G7 | G7 | Cm7 | Ebm7 Ab7 |
    Bbmaj7 | Dm7 G7 | Cm7 | F7 |
    Bb | Bb | Cm7 | Ebm7 Ab7 |
    Bbmaj7 | Dm7 G7 | Cm7 | F7 |
    Bb | Bb`,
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
