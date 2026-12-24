import type { SongSource } from "../core/notation";

/**
 * « You Took Advantage of Me » (Richard Rodgers, 1928), en do écrit (mi♭ réel), en swing : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const tookadvantage: SongSource = {
  id: "tookadvantage",
  title: "You Took Advantage of Me",
  credit: "Richard Rodgers, 1928",
  level: "Moyen",
  mood: "Swing enjôleur",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:8 G4:8 C4:8 B3:8 Bb3:8 A4:4. | A4:4 G4:8 G4:8~ G4:2 |
    G4:8 G4:8 A4:8 G4:8 F#4:8 C5:4. | C5:4 B4:8 B4:8~ B4:4 D5:4 | D5:4 C5:8 C5:8~ C5:4 G4:4 | G4:4 F4:8 F4:8~ F4:4 C4:8 D4:8 |
    E4:4 E4:4 D4:8 C4:8 D4:4 | C4:1 | G4:8 G4:8 C4:8 B3:8 Bb3:8 A4:4. | A4:4 G4:8 G4:8~ G4:2 |
    G4:8 G4:8 A4:8 G4:8 F#4:8 C5:4. | C5:4 B4:8 B4:8~ B4:4 D5:4 | D5:4 C5:8 C5:8~ C5:4 G4:4 | G4:4 F4:8 F4:8~ F4:4 C4:8 D4:8 |
    E4:4 E4:4 D4:8 C4:8 D4:4 | C4:1 | C5:8 C5:8 D5:8 C5:8 B4:8 B4:4 A4:8 | G#4:4 Bb4:8 A4:8~ A4:4. G4:8 |
    F#4:4 Ab4:8 G4:8~ G4:4 D4:4 | E4:2~ E4:4 r:8 B4:8 | C5:8 C5:8 D5:8 C5:8 B4:8 B4:4 A4:8 | G#4:4 Bb4:8 A4:8~ A4:4. G4:8 |
    F#4:4 Ab4:8 G4:8~ G4:4 D4:4 | G4:1 | G4:8 G4:8 C4:8 B3:8 Bb3:8 A4:4. | A4:4 G4:8 G4:8~ G4:2 |
    G4:8 G4:8 A4:8 G4:8 F#4:8 C5:4. | C5:4 B4:8 B4:8~ B4:4 D5:4 | D5:4 C5:8 C5:8~ C5:4 G4:4 | G4:4 F4:8 F4:8~ F4:4 C4:8 D4:8 |
    E4:4 E4:4 D4:8 C4:8 D4:4 | C4:2. r:4 | G4:8 G4:8 C4:8 B3:8 Bb3:8 A4:4. | A4:4 G4:8 G4:8~ G4:2 |
    G4:8 G4:8 A4:8 G4:8 F#4:8 C5:4. | C5:4 B4:8 B4:8~ B4:4 D5:4 | D5:4 C5:8 C5:8~ C5:4 G4:4 | G4:4 F4:8 F4:8~ F4:4 C4:8 D4:8 |
    E4:4 E4:4 D4:8 C4:8 D4:4 | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Edim7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb Eb7 | Ab Abm6 |
    Eb Bb7 | Eb Bb7 | Eb Edim7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb Eb7 | Ab Abm6 |
    Eb Bb7 | Eb | Cm D7 | G7 C7 |
    F7 Bb7 | Eb | Cm D7 | G7 C7 |
    F7 Bb7 | Bb Bb7 | Eb Edim7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb Eb7 | Ab Abm6 |
    Eb Bb7 | Eb Bb7 | Eb Edim7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb Eb7 | Ab Abm6 |
    Eb Bb7 | Eb`,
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
