import type { SongSource } from "../core/notation";

/**
 * « Wrap Your Troubles in Dreams » (Harry Barris, 1931), en si♭ écrit (ré♭ réel), en swing : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const wraptroubles: SongSource = {
  id: "wraptroubles",
  title: "Wrap Your Troubles in Dreams",
  credit: "Harry Barris, 1931",
  level: "Moyen",
  mood: "Range tes soucis, et joue",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 126,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. F4:4 | D4:4 D4:4 F4:8 D4:8 F4:4 | G4:2. F4:4 | G4:4 G4:4 A4:8 G4:8 A4:4 | G4:2. G4:4 |
    Bb4:4 Bb4:4 Bb4:8 G4:8 Bb4:4 | G4:2. G4:4 | Bb4:4 Bb4:4 A4:8 F4:8 A4:4 | D4:2. F4:4 |
    D4:4 D4:4 F4:8 D4:8 F4:4 | G4:2. F4:4 | G4:4 G4:4 A4:8 G4:8 A4:4 | G4:2. G4:4 | Bb4:4 Bb4:4 Bb4:8 G4:8 Bb4:4 |
    G4:2. G4:4 | Bb4:4 Bb4:4 G4:8 F4:8 G4:4 | Bb4:2 A4:2 | D5:8 Bb4:8 D5:8 C#5:8~ C#5:8 A4:4 C#5:8 |
    C5:8 A4:8 C5:8 B4:8~ B4:2 | Bb4:8 G4:8 G#4:8 A4:8~ A4:8 F4:8 G4:4 | D4:1 |
    D5:8 Bb4:8 D5:8 C#5:8~ C#5:8 A4:4 C#5:8 | C5:8 A4:8 C5:8 B4:8~ B4:2 | Bb4:8 G4:8 G#4:8 A4:8~ A4:8 F4:8 G4:4 |
    D5:2 F4:2 | D4:4 D4:4 F4:8 D4:8 F4:4 | G4:4 G4:2. | G4:4 G4:4 A4:8 G4:8 A4:4 | Bb4:2. G4:4 |
    Bb4:4 Bb4:4 Bb4:8 G4:8 Bb4:4 | D5:2. G4:4 | Bb4:4 Bb4:4 G4:8 F4:8 G4:4 | Bb4:2 r:4 F4:4 |
    D4:4 D4:4 F4:8 D4:8 F4:4 | G4:4 G4:2. | G4:4 G4:4 A4:8 G4:8 A4:4 | Bb4:2. G4:4 | Bb4:4 Bb4:4 Bb4:8 G4:8 Bb4:4 |
    D5:2. G4:4 | Bb4:4 Bb4:4 G4:8 F4:8 G4:4 | Bb4:1`,
  chords: `Db Bbm7 | Ebm7 Ab7 | Db Ab7 | Db6 Db6 Db6 Ab7 |
    Db6 F7 | Bbm | Eb9 Bbm7 | Eb9 |
    Ebm7 Ab7 | Db Db Db Ab9 | Db Ab7 | Db6 Db6 Db6 Ab7 |
    Db6 F7 | Bbm | Eb9 Bbm7 | Eb9 |
    Ebm7 Ebm7 Ab7 Ab9 | Db Db Cm7 F7 | Bbm C7 | F7 Bb7 |
    Eb7 Eb7 Ab7 Ab9 | Db F7 | Bbm C7 | F7 Bb7 |
    Eb7 Ab7 | Db Ab9 | Db Ab7 | Db6 |
    Db6 F7 | Bbm | Eb9 Bbm7 | Eb9 |
    Ebm7 Ab9 | Db Ab9 | Db Ab7 | Db6 |
    Db6 F7 | Bbm | Eb9 Bbm7 | Eb9 |
    Ebm7 Ab9 | Db6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Première phrase", from: 2, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
