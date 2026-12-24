import type { SongSource } from "../core/notation";

/**
 * « Tea for Two » (Vincent Youmans, 1924), en fa écrit (la♭ réel) : le refrain, un petit solo écrit pour le jeu, puis la
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const teafortwo: SongSource = {
  id: "teafortwo",
  title: "Tea for Two",
  credit: "Vincent Youmans, 1924",
  level: "Facile",
  mood: "Swing de salon",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 134,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. C4:8 |
    E4:4. C4:8 D4:4. C4:8 | E4:4. C4:8 D4:4. C4:8 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. C4:8 |
    A4:1~ | A4:4 r:4 r:2 | A4:4 A4:8 F#4:8 G#4:4 G#4:8 F#4:8 | A4:4 A4:8 F#4:8 G#4:4 G#4:8 E4:8 |
    G#4:4 G#4:8 E4:8 F#4:4 F#4:8 E4:8 | G#4:4 G#4:8 E4:8 F#4:4 F#4:8 E4:8 | A4:4 A4:8 F#4:8 G#4:4 G#4:8 F#4:8 | A4:4 A4:8 F#4:8 G#4:4 G#4:4 |
    C#5:1 | C5:2 r:2 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. C4:8 |
    E4:4. C4:8 D4:4. C4:8 | E4:4. C4:8 D4:4. C4:8 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. C4:8 |
    C5:1~ | C5:2 r:2 | D5:4. D5:8 C5:4. C5:8 | Bb4:4. Bb4:8 A4:4. A4:8 |
    C5:4. C5:8 Bb4:4. Bb4:8 | A4:4. A4:8 G4:4. G4:8 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. A4:8 |
    F4:1~ | F4:2. r:4 | Bb4:4 D5:4 C5:4 Bb4:4 | G4:4 Bb4:4 E4:4 G4:4 |
    A4:4 C5:4 A4:2 | F4:2 r:2 | G4:4 Bb4:4 D5:4 C5:4 | Bb4:4 G4:4 C5:4 Bb4:4 |
    A4:4 C5:4 E5:2 | D5:4 C5:4 A4:4 F#4:4 | D5:4. D5:8 C5:4. C5:8 | Bb4:4. Bb4:8 A4:4. A4:8 |
    C5:4. C5:8 Bb4:4. Bb4:8 | A4:4. A4:8 G4:4. G4:8 | F4:4. D4:8 E4:4. D4:8 | F4:4. D4:8 E4:4. A4:8 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Bbm Eb7 | Bbm Eb7 |
    Ab | Ab | Bbm Eb7 | Bbm Eb7 |
    Ab | Ab | F F7 | F F7 |
    C | C | F G7 | F G7 |
    C | Eb7 | Bbm Eb7 | Bbm Eb7 |
    Ab | Ab | Bbm Eb7 | Bbm Eb7 |
    Cm | F7 | Bbm F | Bbm F7 |
    F7 Bbm | Db | Bbm Eb7 | Bbm Eb7 |
    Ab | Ab | Bbm Eb7 | Bbm Eb7 |
    Ab | Ab | Bbm Eb7 | Bbm Eb7 |
    Cm | F7 | Bbm F | Bbm F7 |
    F7 Bbm | Db | Bbm Eb7 | Bbm Eb7 |
    Ab Db7 | Ab6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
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
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
