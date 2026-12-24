import type { SongSource } from "../core/notation";

/**
 * « Black and Tan Fantasy » (Duke Ellington et Bubber Miley, 1927), en la mineur écrit (do mineur réel), en swing : le
 * blues en mineur, le thème en majeur, puis le retour du blues. Contrôle : docs/sources.md.
 */
export const blackandtan: SongSource = {
  id: "blackandtan",
  title: "Black and Tan Fantasy",
  credit: "Duke Ellington et Bubber Miley, 1927",
  level: "Moyen",
  mood: "Blues de la jungle",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:1 | E4:4 r:4 r:4 E4:4 |
    C5:8 B4:8 C5:4~ C5:2 | A4:4 r:4 r:4 A4:4 | A4:2 A4:4. G#4:8 | A4:2 D5:2 |
    C5:1 | A4:4 r:4 r:4 C5:4 | B4:2. G#4:4 | E4:2 C5:4 B4:4 |
    A4:1~ | A4:2 r:2 | Eb4:8 F4:8 Eb4:8 F4:8 G4:2 | r:8 D#4:8 F4:8 G4:8 A4:4 G4:8 F4:8 |
    E4:8 F#4:8 A4:8 C#5:8 E5:2 | r:8 C#5:8 B4:8 A4:8 G#4:8 B4:8 A4:8 G#4:8 | F#4:8 A4:8 E5:8 F4:8 A4:8 D5:8 E4:8 A4:8 | C#5:8 D#4:8 A4:8 C5:8 B4:8 A4:8 F#4:8 A4:8~ |
    A4:4 D5:8 C#5:8 G#4:8 F#4:8 C#5:8 B4:8 | F#4:8 E4:8 B4:8 A4:8 E4:8 D4:8 A4:8 G4:8 | Eb4:8 F4:8 Eb4:8 F4:8 G4:2 | r:8 D#4:8 F4:8 G4:8 A4:4 G4:8 F4:8 |
    E4:8 F#4:8 A4:8 C#5:8 E5:2 | r:8 C#5:8 B4:8 A4:8 G#4:8 B4:8 A4:8 G#4:8 | F#4:8 A4:8 E5:8 F4:8 A4:8 D5:8 E4:8 A4:8 | C#5:8 D#4:8 A4:8 C5:8 B4:8 A4:8 F#4:8 A4:8~ |
    A4:4 r:4 r:2 | r:1 | A4:1 | E4:4 r:4 r:4 E4:4 |
    C5:8 B4:8 C5:4~ C5:2 | A4:4 r:4 r:4 A4:4 | A4:2 A4:4. G#4:8 | A4:2 D5:2 |
    C5:1 | A4:4 r:4 r:4 C5:4 | B4:2. G#4:4 | E4:2 C5:4 B4:4 |
    A4:1~ | A4:2 r:2`,
  chords: `Cm | Dm7b5 G7 | Cm7 | Cm7 |
    Cm7 | Cm7 | Fm7 | Fm7 |
    Cm7 | Cm7 | G7 | G7 |
    Cm7 | Ab7 G7 | Ab7 | Ab7 |
    C | Em7 Ebdim7 | Dm7 C | D7 G7 |
    C7 G7 | C7 Eb7 | Ab7 | Ab7 |
    C | Em7 Ebdim7 | Dm7 C | D7 G7 |
    C7 | C7 | Cm7 | Cm7 |
    Cm7 | Cm7 | Fm7 | Fm7 |
    Cm7 | Cm7 | G7 | G7 |
    Cm7 | Cm`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | break+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Blues", from: 3, to: 14 },
    { name: "Thème en majeur", from: 15, to: 30 },
    { name: "Retour du blues", from: 31, to: 42 },
  ],
};
