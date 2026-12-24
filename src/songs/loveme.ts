import type { SongSource } from "../core/notation";

/**
 * « Love Me or Leave Me » (Walter Donaldson, 1928), en mi mineur écrit (sol mineur réel) : le refrain, un solo écrit pour
 * le jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const loveme: SongSource = {
  id: "loveme",
  title: "Love Me or Leave Me",
  credit: "Walter Donaldson, 1928",
  level: "Difficile",
  mood: "Swing en mineur",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4. |
    B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 B4:8 | D5:8 D5:4 D5:8 D4:8 D4:4 D4:8 | E4:8 E4:4 E4:8 A4:8 G4:8 A4:8 G4:8~ |
    G4:1~ | G4:4 r:4 r:4 A4:4 | B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 D#4:8 |
    B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 B4:8 | D5:8 D5:4 D5:8 D4:8 D4:4 D4:8 | E4:8 E4:4 E4:8 A4:8 G4:8 A4:8 G4:8~ |
    G4:1~ | G4:2 r:2 | B4:4 D5:8 B4:8~ B4:8 D5:8 B4:4 | G#4:4 E4:8 F#4:8~ F#4:8 G#4:8 E4:4 |
    C5:2 B4:2 | C5:1 | A4:4 C5:8 A4:8~ A4:8 C5:8 A4:4 | F#4:4 A4:8 E4:8~ E4:8 F#4:8 D4:4 |
    D5:2 C#5:2 | C5:1 | B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 D#4:8 |
    B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 B4:8 | D5:8 D5:4 D5:8 D4:8 D4:4 D4:8 | E4:8 E4:4 E4:8 A4:8 G4:8 A4:8 G4:8~ |
    G4:1~ | G4:4 r:4 r:2 | E4:4 G4:8 B4:8 D5:4 B4:4 | C#5:8 A4:8 F#4:8 A4:8 B4:4 D#5:4 |
    E5:4 D5:8 B4:8 G4:4 E4:4 | r:8 F#4:8 A4:8 C#5:8 B4:8 A4:8 F#4:8 D#4:8 | r:8 G4:8 B4:8 D5:8 E5:4 D5:4 | C5:8 A4:8 E4:8 G4:8 F#4:8 A4:8 C5:8 D5:8 |
    B4:4 D5:8 B4:8 G4:2 | r:4 A4:8 C5:8 B4:8 A4:8 F#4:8 D#4:8 | E4:8 F#4:8 G4:8 B4:8 E5:4 D5:4 | C#5:4 E5:8 C#5:8 B4:4 F#4:4 |
    G4:8 B4:8 E5:8 B4:8 D5:4 B4:4 | A4:8 F#4:8 C#5:8 A4:8 D#5:4 B4:4 | D5:4 B4:8 G4:8 E4:4 G4:4 | A4:8 C5:8 E5:8 G5:8 F#5:8 D5:8 C5:8 A4:8 |
    B4:8 G4:8 D4:8 G4:8 E4:8 G4:8 C5:8 E5:8 | D5:2 r:2 | B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 D#4:8 |
    B4:8 B4:4 B4:8 B3:8 B3:4 B3:8 | C#4:8 C#4:4 C#4:8 D#4:8 D#4:4 B4:8 | D5:8 D5:4 D5:8 D4:8 D4:4 D4:8 | E4:8 E4:4 E4:8 A4:8 G4:8 A4:8 G4:8~ |
    G4:1~ | G4:1`,
  chords: `Gm7 | Am7b5 D7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | Cm7 F7 |
    Bbmaj7 | Am7b5 D7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | Cm7 F7 |
    Bbmaj7 Eb7 | Bbmaj7 | Dm7 | G7 |
    Cm7 G7 | Cm7 | F7 | F7 |
    Dm7 Dbdim7 | Cm7 F7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | C7 F7 |
    Bb Eb7 | Am7b5 D7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | Cm7 F7 |
    Bbmaj7 | Am7b5 D7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | Cm7 F7 |
    Bbmaj7 Eb7 | Bbmaj7 | Gm7 | Am7 D7 |
    Gm7 | Am7 D7 | Bbmaj7 Gm7 | C7 F7 |
    Bb Ebm6 | Bb6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
