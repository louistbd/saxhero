import type { SongSource } from "../core/notation";

/**
 * « Black and Blue » (Fats Waller et Harry Brooks, 1929), en la mineur écrit (do mineur réel), en swing : le refrain,
 * puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const blackandblue: SongSource = {
  id: "blackandblue",
  title: "Black and Blue",
  credit: "Fats Waller et Harry Brooks, 1929",
  level: "Facile",
  mood: "Blues digne et grave",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:8 A4:8 B4:8 C5:8~ C5:2 | F4:8 A4:8 B4:8 C5:8~ C5:2 |
    E4:8 A4:8 B4:8 C5:8~ C5:2 | F#4:8 A4:8 B4:8 C5:8~ C5:2 | G4:8 A4:8 E4:8 G4:8~ G4:2~ | G4:8 G4:8 A4:8 G4:8 A4:4 A4:4 |
    E4:1 | r:1 | E4:8 A4:8 B4:8 C5:8~ C5:2 | F4:8 A4:8 B4:8 C5:8~ C5:2 |
    E4:8 A4:8 B4:8 C5:8~ C5:2 | F#4:8 A4:8 B4:8 C5:8~ C5:2 | G4:8 A4:8 E4:8 G4:8~ G4:2~ | G4:8 G4:8 A4:8 G4:8 Eb5:4 D5:4 |
    C5:1~ | C5:4 r:4 r:2 | C5:4. Ab4:8~ Ab4:4. r:8 | C5:4. Ab4:8~ Ab4:4. Ab4:8 |
    C5:4 A4:4 G4:8 E4:4 G4:8~ | G4:1 | C5:4. Ab4:8~ Ab4:2 | C5:4. Ab4:8~ Ab4:2 |
    C5:4 C5:4 D5:4 Eb5:4 | E5:2 E5:2 | E4:8 A4:8 B4:8 C5:8~ C5:2 | F4:8 A4:8 B4:8 C5:8~ C5:2 |
    E4:8 A4:8 B4:8 C5:8~ C5:2 | F#4:8 A4:8 B4:8 C5:8~ C5:2 | G4:8 A4:8 E4:8 G4:8~ G4:2~ | G4:8 G4:8 A4:8 G4:8 Eb5:4 D5:4 |
    C5:1~ | C5:2. r:4 | E4:8 A4:8 B4:8 C5:8~ C5:2 | F4:8 A4:8 B4:8 C5:8~ C5:2 |
    E4:8 A4:8 B4:8 C5:8~ C5:2 | F#4:8 A4:8 B4:8 C5:8~ C5:2 | G4:8 A4:8 E4:8 G4:8~ G4:2~ | G4:8 G4:8 A4:8 G4:8 Eb5:4 D5:4 |
    C5:1~ | C5:2. r:4`,
  chords: `Cm | Dm7b5 G7 | Cm | Fm/C |
    Cm | F9 | Eb/Bb Edim7 | Bb7/F Bb9 |
    Eb Ebmaj7 | G9/D G7 | Cm | Fm/C |
    Cm | F9 | Eb/Bb Edim7 | Bb7/F Bb7 |
    Eb | Eb | B7 Bb7 | B7 Bb7 |
    Eb | F#7 | B7 | B7 |
    Cm Ab7 | Ab7 G7 | Cm | Fm/C |
    Cm | F9 | Eb/Bb Edim7 | Bb7/F Bb9 |
    Eb Ab7 | Eb | Cm | Fm/C |
    Cm | F9 | Eb/Bb Edim7 | Bb7/F Bb9 |
    Eb Ab7 | Eb`,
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
