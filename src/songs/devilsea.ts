import type { SongSource } from "../core/notation";

/**
 * « Between the Devil and the Deep Blue Sea » (Harold Arlen, 1931), en fa écrit (la♭ réel), pont en la, en swing :
 * le refrain, puis sa dernière phrase. Les croches pointées sont jouées en croches balancées. Contrôle :
 * docs/sources.md.
 */
export const devilsea: SongSource = {
  id: "devilsea",
  title: "Between the Devil and the Deep Blue Sea",
  credit: "Harold Arlen, 1931",
  level: "Moyen",
  mood: "Swing du Cotton Club",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 126,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 A4:2 C4:4 | A4:2 C5:2 | r:4 A4:8 G#4:8 A4:4 C4:4 | A4:4 C5:2. | r:4 D5:4 D5:8 F4:4. |
    C5:4 Bb4:8 F5:8~ F5:4. Db5:8 | C5:8 F5:8 C5:8 B4:8 Bb4:4 A4:8 F4:8~ | F4:2 r:2 | r:4 A4:2 C4:4 | A4:2 C5:2 |
    r:4 A4:8 G#4:8 A4:4 C4:4 | A4:4 C5:2. | r:4 D5:4 D5:8 F4:4. | C5:4 Bb4:8 F5:8~ F5:4. Db5:8 |
    C5:8 F5:8 C5:8 B4:8 Bb4:4 A4:8 F4:8~ | F4:1 | r:4. E5:8 C#5:8 B4:8 A4:8 F#4:8 | A4:8 F#4:4 F#4:8~ F#4:2 |
    A4:4 A4:4 A4:8 B4:8 A4:8 F#4:8 | A4:4 C#5:8 E5:8~ E5:2 | r:4. E5:8 D5:8 C5:8 A4:8 C5:8 |
    D5:8 D5:4 D5:8~ D5:4. D5:8 | Eb5:8 E5:8 D5:8 C5:8 Bb4:4 Ab4:4 | G4:1 | r:4 A4:2 C4:4 | A4:2 C5:2 |
    r:4 A4:8 G#4:8 A4:4 C4:4 | A4:4 C5:2. | r:4 D5:4 D5:8 F4:4. | C5:4 Bb4:8 F5:8~ F5:4. Db5:8 |
    C5:8 F5:8 C5:8 B4:8 Bb4:4 A4:8 F4:8~ | F4:2 r:2 | r:4 A4:2 C4:4 | A4:2 C5:2 | r:4 A4:8 G#4:8 A4:4 C4:4 |
    A4:4 C5:2. | r:4 D5:4 D5:8 F4:4. | C5:4 Bb4:8 F5:8~ F5:4. Db5:8 | C5:8 F5:8 C5:8 B4:8 Bb4:4 A4:8 F4:8~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Ab Ab F7 | Bbm7 Eb7 |
    Ab F7 | Bbm7 Eb7 Eb7 Eb7 | Ab7 Ab13 | Dbmaj7 Gb9 |
    Gb9 Gb9 Bbm7 Eb7 | Ab Eb7 | Ab Ab Ab F7 | Bbm7 Eb7 |
    Ab F7 | Bbm7 Eb7 Eb7 Eb7 | Ab Ab13 | Db Dbm |
    Ab/Eb Ab/Eb Bbm7 Eb7 | Ab G7 | C6 Am7 | Dm7 G7 |
    C/E Cdim7 | C G7 | Eb/Bb Cm7 | Abm6 Bb7 |
    B7 | Bb7 Eb7 | Ab Ab Ab F7 | Bbm7 Eb7 |
    Ab F7 | Bbm7 Eb7 Eb7 Eb7 | Ab7 Ab13 | Db Dbm |
    Ab/Eb Ab/Eb Bbm7 Eb7 | Ab | Ab Ab Ab F7 | Bbm7 Eb7 |
    Ab F7 | Bbm7 Eb7 Eb7 Eb7 | Ab7 Ab13 | Db Dbm |
    Ab/Eb Ab/Eb Bbm7 Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première phrase", from: 3, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
