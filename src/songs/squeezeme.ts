import type { SongSource } from "../core/notation";

/**
 * « Squeeze Me » (Fats Waller et Clarence Williams, 1925), en fa écrit (la♭ réel), en soul : le couplet, puis le refrain
 * joué deux fois. Contrôle : docs/sources.md.
 */
export const squeezeme: SongSource = {
  id: "squeezeme",
  title: "Squeeze Me",
  credit: "Fats Waller et Clarence Williams, 1925",
  level: "Moyen",
  mood: "Soul serrée",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:2. C4:8 C#4:8 | D4:8 F4:8 G4:8 F4:8 G#4:8 A4:4 D4:8~ | D4:2 r:4 C4:8 C#4:8 |
    D4:8 F4:8 G4:8 F4:8 G#4:8 A4:4 F4:8~ | F4:2 r:8 F4:8 G4:8 G#4:8 | A4:8 A4:4 A4:8~ A4:4 B4:4 | F4:8 F4:4 F4:8~ F4:4 F4:4 |
    E4:8 G4:4 D4:8~ D4:8 E4:8 D4:4 | G4:2 r:4 D4:8 E4:8 | F4:8 F4:8 F4:4 E4:8 D4:4 G4:8~ | G4:2. A4:8 E4:8 |
    G4:8 F4:8 G4:8 F4:8 E4:8 D4:4 C4:8~ | C4:2 r:8 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 |
    A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 C5:8 | C5:2 Ab4:2 |
    G4:8 G4:4 G4:8 G4:4 G4:4 | G4:2 r:8 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 |
    A4:8 A4:4 D5:8 A4:8 A4:4 D5:8 | G4:2. F4:4 | D5:8 Db5:4 C5:8~ C5:8 r:8 r:4 | A4:8 Ab4:4 G4:8~ G4:4 r:8 E4:8 |
    A4:8 G4:8 A4:8 G4:8 A4:8 G4:8 A4:8 G4:8 | C5:8 A4:4 F4:4 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 |
    A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 C5:8 | C5:2 Ab4:2 |
    G4:8 G4:4 G4:8 G4:4 G4:4 | G4:2 r:8 C5:8 C#5:8 D5:8 | A4:8 A4:4 D5:8 A4:8 A4:4 E4:8 | F4:8 D4:4. r:8 C5:8 C#5:8 D5:8 |
    A4:8 A4:4 D5:8 A4:8 A4:4 D5:8 | G4:2. F4:4 | D5:8 Db5:4 C5:8~ C5:8 r:8 r:4 | A4:8 Ab4:4 G4:8~ G4:4 r:8 E4:8 |
    A4:8 G4:8 A4:8 G4:8 A4:8 G4:8 A4:8 G4:8 | C5:8 A4:4 F4:8~ F4:2~ | F4:2 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Bb7 Eb7 | Ab6 |
    Bb7 Eb7 | Ab6 B7 | C7 C7/E | Fm Ddim7 |
    Eb Bb7 | Bbm7 Eb7 | Fm7 Bb7 | Eb C7 |
    Fm7 Bb7 | Eb F#7 | Bb7 Eb7 | Ab6 F7 |
    Bb7 Eb7 | Ab6 F#7 | Bb7 Eb7 | Abm Fm7b5 |
    Eb/Bb Bb7 | Bbm7 F#7 | Bb7 Eb7 | Ab6 F7 |
    Bb7 Eb7 | Ab9 Ab7 | Ddim7 Bbdim7 | Adim7 Fdim7 |
    Bb7 | Eb7 F#7 | Bb7 Eb7 | Ab6 F7 |
    Bb7 Eb7 | Ab6 F#7 | Bb7 Eb7 | Abm Fm7b5 |
    Eb/Bb Bb7 | Bbm7 F#7 | Bb7 Eb7 | Ab6 F7 |
    Bb7 Eb7 | Ab9 Ab7 | Ddim7 Bbdim7 | Adim7 Fdim7 |
    Bb7 | Eb7 Ab6 | Ab6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light | light | light |
    light | break | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | break | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout+ | groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Couplet", from: 2, to: 14 },
    { name: "Refrain", from: 15, to: 30 },
    { name: "Second refrain", from: 31, to: 47 },
  ],
};
