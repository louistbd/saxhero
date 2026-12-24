import type { SongSource } from "../core/notation";

/**
 * « Rockin' Chair » (Hoagy Carmichael, 1929), en ré écrit (fa réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const rockinchair: SongSource = {
  id: "rockinchair",
  title: "Rockin' Chair",
  credit: "Hoagy Carmichael, 1929",
  level: "Facile",
  mood: "Ballade à bascule",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 90,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 F#4:4 F#4:8 G4:8 A4:4 | E4:8 E4:8~ E4:2. |
    r:4 F#4:4 G4:4 A4:4 | D4:1 | r:4 F#4:4 G4:4 A4:4 | G4:2 F#4:2 |
    E4:4 E4:4 E4:4 E4:4 | A4:1 | r:4 F#4:4 F#4:8 E4:8 D4:4 | F#4:8 F#4:8~ F#4:2. |
    B4:2 C#5:2 | A4:1 | r:4 D4:4 D4:8 E4:8 F4:4 | E4:4 D4:2 D4:8 E4:8 |
    F#4:4 F#4:8 G4:8 G#4:4 A4:4 | D4:1 | r:4 A4:4 A4:8 G4:8 F4:4 | A4:8 F4:8 A4:2. |
    r:4 A4:4 A4:8 G4:8 F#4:4 | A4:1 | B4:4 B4:2 C#5:4 | A4:16 G#4:16 F#4:8~ F#4:4. r:8 D4:8 E4:8 |
    F#4:4 F#4:8 F#4:8 F#4:8 E4:8 D4:4 | E4:1 | r:4 F#4:4 F#4:8 G4:8 A4:4 | E4:8 E4:8~ E4:2. |
    F#4:8 F#4:4. G4:4 A4:4 | D4:1 | r:4 F#4:4 G4:4 A4:4 | D4:2 D4:2 |
    D4:1~ | D4:2 r:2`,
  chords: `F Dm7 | Gm7 C7 | F Fmaj7 | Cm7 F9 |
    Bbmaj7 | Eb7 | Am7 | D7 |
    G7 G7/Db | Gm7 C7 | F6 | Dm7 |
    Bm7b5 E7 | Am | Dm7b5 | G7 |
    F/C C7 | F F7 | Bb9 | Bb9 |
    Fmaj7 | Fmaj7 | Bm7b5 E7 | Am7 |
    Dm7 G9 | Gm7 C7 | F Fmaj7 | Cm7 F9 |
    Bbmaj7 | Eb9 | Am7 D7 | Gm7 F#maj7 |
    F Bb9 | F6`,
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
