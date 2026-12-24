import type { SongSource } from "../core/notation";

/**
 * « Nobody Knows You When You're Down and Out » (Jimmie Cox, 1923), en fa écrit (la♭ réel), en soul : le couplet, puis
 * le refrain. Contrôle : docs/sources.md.
 */
export const nobodyknows: SongSource = {
  id: "nobodyknows",
  title: "Nobody Knows You When You're Down and Out",
  credit: "Jimmie Cox, 1923",
  level: "Difficile",
  mood: "Blues des poches vides",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 88,
  beats: 4,
  beatUnit: 4,
  swing: 0.54,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:8 A4:8 A4:8 A4:8 G4:4~ G4:8t A4:8t G4:8t | F#4:8 F#4:8 D4:2. |
    r:8 D5:8 D5:8 D5:8 C5:8 C5:4 C5:8 | Bb4:8 Bb4:8 G4:2 r:8 G4:8 | D5:8 D5:8 D5:8 E5:8~ E5:8 D5:4. | r:8 C5:8 C#5:8 D5:8 A4:4. D4:16 D4:16 |
    A4:8 A4:4 A4:8~ A4:8 A4:4. | A4:4t A4:4t F4:4t A4:8 G4:4. | r:8 A4:8 A4:8 A4:8 G4:4. G4:8 | F#4:4 F#4:8 D4:8~ D4:4 r:8 D5:8 |
    D5:8 D5:8 D5:8 D5:8 C5:4. C5:8 | Bb4:8 Bb4:8 Bb4:8 G4:8~ G4:4 r:8 G4:16 G4:16 | D5:8 D5:8 D5:8 E5:8~ E5:4~ E5:8t D5:8t A4:8t | C5:8 C#5:8 D5:8 A4:8~ A4:4. D4:16 D4:16 |
    A4:8 A4:4. A4:8 A4:8~ A4:8t D5:8t A4:8t | D5:4 D5:8 C5:8~ C5:4 r:4 | r:8 A4:8~ A4:2~ A4:8t G4:8t A4:8t | F#4:4. D4:8~ D4:2 |
    r:8 D5:8 D5:8 C5:8~ C5:4 Bb4:8 G4:8~ | G4:1 | r:8 D5:8 D5:8 E5:8~ E5:8 D5:4. | r:4t C5:4t D5:4t A4:8 D4:4. |
    r:8 A4:8 A4:8 A4:8~ A4:8 D4:4. | r:8 A4:8 D4:8 A4:8~ A4:8 G4:8 r:8 C4:16 C4:16 | A4:8 A4:8 A4:8 G4:8~ G4:4~ G4:8t A4:8t G4:8t | F#4:4 F#4:8 D4:8~ D4:2 |
    r:8 Bb4:8 Bb4:8 A4:8~ A4:4. A4:8 | G4:4 A4:8 Bb4:8~ Bb4:2 | r:8 F4:8 D5:8 D5:8 E5:8 D5:4. | r:8 C5:8 C#5:8 D5:8 A4:8 D4:4. |
    r:8 A4:8 F4:8 D4:8 A4:8 G4:8 F4:8 D4:8 | r:8 A4:4 D5:8 A4:8 F4:8 D5:8 D5:8~ | D5:8 D5:8 D5:8 C5:8~ C5:8 D5:8~ D5:8t Ab4:8t G4:8t | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab C7 | F7 |
    Bbm F7 | Bbm | Db G7 | Ab F7 |
    Bb9 | Bbm7 Eb7 | Ab C7 | F7 |
    Bbm F7 | Bbm | Db G7 | Ab F7 |
    Bb9 | Bbm7 Eb7 | Ab C7 | F7 |
    Bbm F7 | Bbm | Db G7 | Ab F7 |
    Bb9 | Bbm7 Eb7 | Ab C7 | F7 |
    Bbm F7 | Bbm | Db G7 | Ab F7 |
    Bb9 | Eb7 F7 | Bb7 Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 36 },
  ],
};
