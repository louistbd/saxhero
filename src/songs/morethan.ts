import type { SongSource } from "../core/notation";

/**
 * « More Than You Know » (Vincent Youmans, 1929), en do écrit (mi♭ réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const morethan: SongSource = {
  id: "morethan",
  title: "More Than You Know",
  credit: "Vincent Youmans, 1929",
  level: "Facile",
  mood: "Ballade avouée",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 86,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t |
    C5:4 A4:4 G4:4 E4:4 | D4:2 D4:4t D#4:4t E4:4t | E4:2 D4:4t D#4:4t E4:4t | E4:2 D4:4t D#4:4t E4:4t |
    G4:1~ | G4:4 r:4 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t |
    C5:4 A4:4 G4:4 E4:4 | D4:2 D4:4t D#4:4t E4:4t | G4:2 G4:4t G#4:4t A4:4t | C5:2 D5:2 |
    C5:1~ | C5:4 r:4 B4:8 A4:8 G4:8 F#4:8 | A4:4 G4:8 F#4:8 E4:4 G4:4 | F#4:8 E4:8 D4:8 C4:8 E4:4 D4:4 |
    C4:4 B3:2.~ | B3:4 r:4 D5:8 C5:8 B4:8 A4:8 | C5:4 B4:8 A4:8 G4:4 B4:4 | A4:8 G4:8 F#4:8 E4:8 G4:4 F4:4 |
    E4:4 D4:2 r:4 | r:2 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t | A4:2 G4:4t G#4:4t A4:4t |
    C5:4 A4:4 G4:4 E4:4 | D4:2 D4:4t Eb4:4t E4:4t | G4:2 G4:4t G#4:4t A4:4t | D5:2 E5:2 |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb6 Bbaug | Bbm7 Eb7 |
    Ab6 C7 | Fm7 Fm7b5 | Bb7 F7 | Fm7 Bb7 |
    Gm7 C7 | Fm7 Bbaug | Eb6 Bbaug | Bbm7 Eb7 |
    Ab6 C7 | Fm7 Db9 | Gm7 C7 | F7 Bb7 |
    Eb | Am7b5 D7 | Gm7 | Am7b5 Ab7 |
    Gm | Gm F7 | Bb Gm7 | C7 F7 |
    Bb7 Bbdim7 | Bb7 Bbaug | Eb6 Bbaug | Bbm7 Eb7 |
    Ab6 C7 | Fm7 Db9 | Gm7 C7 | F7 Bb7 |
    Eb B | Eb`,
  arrangement: `light | light+ | light | light |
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
  ],
};
