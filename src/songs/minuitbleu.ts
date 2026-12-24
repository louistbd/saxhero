import type { SongSource } from "../core/notation";

/**
 * Blues original de douze mesures écrit pour le jeu, en ré écrit (fa réel). Le thème pose trois notes, attend, et répond
 * plus bas avec la tierce mineure ; le solo reste entre ré et ré.
 */
export const minuitbleu: SongSource = {
  id: "minuitbleu",
  title: "Minuit bleu",
  credit: "Composition originale, 2026",
  level: "Facile",
  mood: "Blues de club",
  preview: { from: 5, to: 16 },
  reed: "2",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.6666666666666666,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    A4:4 r:8 F#4:8 A4:4 B4:4 | A4:8 F4:8 D4:4 r:2 | A4:4 r:8 F#4:8 A4:4 B4:4 | C5:4 A4:8 F#4:8 D4:2 |
    r:4 B4:4 D5:4 B4:4 | A4:8 F4:8 D4:4 r:2 | A4:4 r:8 F#4:8 A4:4 B4:4 | C5:4 B4:8 A4:8 F#4:2 |
    G4:4 r:8 B4:8 D5:4 B4:4 | C#5:4 B4:8 G4:8 E4:2 | D4:4 F#4:4 A4:4 F4:8 D4:8~ | D4:2 r:2 |
    r:4 D5:4 A4:4 F#4:4 | A4:2 r:8 A4:8 C5:8 A4:8 | F#4:4 A4:8 B4:8 D5:4 B4:4 | C5:2. r:4 |
    B4:8 D5:8 B4:8 G4:8 F4:4 G4:4 | B4:4 G4:8 F4:8 D4:2 | r:8 A4:8 F#4:8 A4:8 D5:4 B4:4 | A4:2 F#4:2 |
    G4:8 A4:8 B4:4 D5:4 B4:4 | C#5:4 A4:4 G4:8 F4:8 E4:4 | D4:4 F#4:8 A4:8 C5:4 A4:8 F4:8 | D4:2 r:2 |
    A4:4 r:8 F#4:8 A4:4 C5:4 | D5:1`,
  chords: `F7 | Bb7 | Gm7 | C7 |
    F7 | Bb7 | F7 | F7 |
    Bb7 | Bb7 | F7 | D7 |
    Gm7 | C7 | F7 D7 | Gm7 C7 |
    F7 | Bb7 | F7 | F7 |
    Bb7 | Bb7 | F7 | D7 |
    Gm7 | C7 | F7 D7 | Gm7 C7 |
    F7 C7 | F6`,
  arrangement: `light | light | light | light+ |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    break | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:2 r:8 [Ab3 D4]:4. | r:1 | r:2 [A3 Eb4]:2 |
    [Ab3 D4]:1 | r:2 r:8 [Ab3 D4]:4. | r:1 | [C4 F#4]:1 |
    [Bb3 F4]:1 | [Bb3 E4]:1 | r:1 | r:1 |
    r:1 | [A3 D4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Thème", from: 5, to: 16 },
    { name: "Solo", from: 17, to: 28 },
    { name: "Fin", from: 29, to: 30 },
  ],
};
