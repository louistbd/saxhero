import type { SongSource } from "../core/notation";

/**
 * « Baby Won't You Please Come Home » (Charles Warfield et Clarence Williams, 1919), en sol écrit (si♭ réel), en soul :
 * le refrain, joué deux fois. Contrôle : docs/sources.md.
 */
export const babywontyou: SongSource = {
  id: "babywontyou",
  title: "Baby Won't You Please Come Home",
  credit: "Charles Warfield et Clarence Williams, 1919",
  level: "Facile",
  mood: "Soul du retour",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: 1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | B4:1 |
    B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | F#4:8 E4:8~ E4:2. | F4:8 F#4:4 B4:8~ B4:4 A4:4 | G4:2. E4:8t F#4:8t G4:8t |
    A4:4 E4:4 A4:8 A4:4 A4:8~ | A4:1 | B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | F#4:8 E4:4.~ E4:4. E4:8 |
    A4:8 G4:8 A4:8 G4:8 A4:4 A#4:4 | B4:2. F#4:8 G4:8 | A4:8 G#4:8 A4:8 Bb4:8~ Bb4:4 A4:8 G4:8 | B4:4 B4:8 B4:8~ B4:2 |
    B4:8 A#4:8 B4:8 A4:8 B4:8 D4:4. | G4:2. r:4 | B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | B4:1 |
    B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | F#4:8 E4:8~ E4:2. | F4:8 F#4:4 B4:8~ B4:4 A4:4 | G4:2. E4:8t F#4:8t G4:8t |
    A4:4 E4:4 A4:8 A4:4 A4:8~ | A4:1 | B4:8 A#4:8 B4:8 A4:8 B4:4 F#4:4 | F#4:8 E4:4.~ E4:4. E4:8 |
    A4:8 G4:8 A4:8 G4:8 A4:4 A#4:4 | B4:2. F#4:8 G4:8 | A4:8 G#4:8 A4:8 Bb4:8~ Bb4:4 A4:8 G4:8 | B4:4 B4:8 B4:8~ B4:2 |
    B4:8 A#4:8 B4:8 A4:8 B4:8 D4:4. | G4:4 A4:8t A#4:8t B4:8t F#4:8 E4:4. | A4:8 B4:8 C5:8 C#5:8 D5:4 B4:8 G4:8~ | G4:2~ G4:8 r:8 r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb6 Am7 | Ab9 G9 |
    C7 Gm7 | C7 | F7 | Gm7 Bbm6/Db |
    C7 F#7 | F9 F7 | Bb D7 | G7 |
    Cm7 Eb7 | D7 | Eb6 Edim7 | Bb7 G7 |
    C7 F7 | Bb B9 | Bb6 Am7 | Ab9 G9 |
    C7 Gm7 | C7 | F7 | Gm7 Bbm6/Db |
    C7 F#7 | F9 F7 | Bb D7 | G7 |
    Cm7 Eb7 | D7 | Eb6 Edim7 | Bb7 G7 |
    C7 F7 | Bb G7 | Cm7 B7 | Bb6`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 18 },
    { name: "Second refrain", from: 19, to: 36 },
  ],
};
