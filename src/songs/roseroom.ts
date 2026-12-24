import type { SongSource } from "../core/notation";

/**
 * « Rose Room » (Art Hickman, 1917), en sol écrit (si♭ réel), à la manouche : le refrain, puis sa seconde moitié.
 * Contrôle : docs/sources.md.
 */
export const roseroom: SongSource = {
  id: "roseroom",
  title: "Rose Room",
  credit: "Art Hickman, 1917",
  level: "Moyen",
  mood: "Manouche parfumé",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:4 D4:4 D4:4 D#4:4 | E4:4. B4:8~ B4:2 | r:8 D4:8 E4:8 F4:8 F#4:8 B4:4 F#4:8 |
    A4:1 | G4:1 | G4:1 | r:8 G4:8 A4:8 A#4:8 B4:8 E5:4 B4:8 |
    D5:1 | C5:1 | C5:1~ | C5:4 G4:8 A4:8 C5:8 G4:8 A4:8 B4:8~ |
    B4:1 | D4:1 | C#4:2 C#4:2~ | C#4:4 E4:8 F#4:8 G4:8 A4:8 B4:8 A4:8~ |
    A4:1~ | A4:4 D4:4 D4:4 D#4:4 | E4:4. B4:8~ B4:2 | r:8 D4:8 E4:8 F4:8 F#4:8 B4:4 F#4:8 |
    A4:1 | G4:1 | G4:1 | r:8 G4:8 A4:8 A#4:8 B4:8 E5:4 B4:8 |
    D5:1 | C5:1 | C5:4. C5:8~ C5:2~ | C5:4 G4:8 A4:8 C5:8 G4:8 A4:8 B4:8~ |
    B4:1 | D5:4 D4:4 D4:4 D#4:4 | E4:4. B4:8~ B4:2 | r:8 D4:8 E4:8 F4:8 F#4:8 D5:4 B4:8 |
    G4:1~ | G4:4 D4:4 D4:4 D#4:4 | E4:4. B4:8~ B4:2 | r:8 D4:8 E4:8 F4:8 F#4:8 B4:4 F#4:8 |
    A4:1 | G4:1 | G4:1 | r:8 G4:8 A4:8 A#4:8 B4:8 E5:4 B4:8 |
    D5:1 | C5:1 | C5:4. C5:8~ C5:2~ | C5:4 G4:8 A4:8 C5:8 G4:8 A4:8 B4:8~ |
    B4:1 | D5:4 D4:4 D4:4 D#4:4 | E4:4. B4:8~ B4:2 | r:8 D4:8 E4:8 F4:8 F#4:8 D5:4 B4:8 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | C7 | F7 |
    Bb | Bb | Bb7 | Bb7 |
    Eb | Eb | Ebm | Ebm |
    Bb | G7 | C7 | C7 |
    F7 | F7 | C7 | F7 |
    Bb | Bb | Bb7 | Bb7 |
    Eb | Eb | Ebm | Ebm |
    Bb | G7 | C7 | F7 |
    Bb | Bb | C7 | F7 |
    Bb | Bb | Bb7 | Bb7 |
    Eb | Eb | Ebm | Ebm |
    Bb | G7 | C7 | F7 |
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
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 50 },
  ],
};
