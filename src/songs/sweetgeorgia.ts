import type { SongSource } from "../core/notation";

/**
 * « Sweet Georgia Brown » (Ben Bernie, Maceo Pinkard, 1925), en sol écrit (si♭ réel) : le refrain, un solo écrit pour le jeu,
 * puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const sweetgeorgia: SongSource = {
  id: "sweetgeorgia",
  title: "Sweet Georgia Brown",
  credit: "Ben Bernie, Maceo Pinkard et Kenneth Casey, 1925",
  level: "Difficile",
  mood: "Swing qui sautille",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 158,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | E4:4 F#4:4 G#4:4 E4:4 | B4:4 G#4:4 C#5:4 B4:4 |
    E5:2 B4:8 G#4:4 E4:8~ | E4:1 | E4:4 F#4:4 G4:4 E4:4 | B4:4 G4:4 C#5:4 B4:4 |
    E5:2 C#5:8 B4:4 A4:8~ | A4:1 | D4:4 E4:4 F#4:4 D4:4 | A4:4 F#4:4 B4:4 A4:4 |
    D5:2 A4:8 F#4:4 D4:8~ | D4:4 D4:8 E4:8~ E4:8 D4:8 E4:4 | B4:1~ | B4:4 D4:8 E4:8~ E4:8 D4:8 E4:4 |
    B4:2~ B4:8 B4:4. | A4:4. B4:8~ B4:2 | E4:4 F#4:4 G#4:4 E4:4 | B4:4 G#4:4 C#5:4 B4:4 |
    E5:2 B4:8 G#4:4 E4:8~ | E4:1 | E4:4 F#4:4 G4:4 E4:4 | B4:4 G4:4 C#5:4 B4:4 |
    E5:2 C#5:8 B4:4 A4:8~ | A4:2 B4:2 | B4:4. B4:8~ B4:2 | A4:8 F#4:4 B4:8~ B4:2 |
    B4:4. B4:8~ B4:2 | A4:8 F#4:4 B4:8~ B4:2 | D4:8 E4:4 G4:8~ G4:8 B4:4 D5:8~ | D5:8 B4:8 D#5:8 E5:8~ E5:4 B4:4 |
    A4:2 D5:8 B4:4 G4:8~ | G4:4 r:4 r:2 | r:8 E4:8 G#4:8 B4:8 D5:4 B4:4 | C#5:8 B4:8 G#4:8 E4:8 F#4:4 G#4:4 |
    r:8 B4:8 D5:8 E5:8 F#5:4 E5:4 | D5:4 B4:8 G#4:8 E4:2 | r:8 E4:8 G4:8 A4:8 C#5:4 A4:4 | B4:8 A4:8 G4:8 E4:8 C#4:2 |
    r:8 C#5:8 E5:8 G5:8 F#5:4 E5:4 | C#5:4 A4:8 G4:8 E4:2 | r:8 D4:8 F#4:8 A4:8 C5:4 A4:4 | B4:8 A4:8 F#4:8 D4:8 E4:4 F#4:4 |
    r:8 F#4:8 A4:8 C5:8 E5:4 D5:4 | C5:8 A4:8 F#4:8 A4:8 D4:2 | r:4 B4:4 D5:8 B4:8 G4:4 | A4:4 C5:8 A4:8 F#4:4 D4:4 |
    G4:4 B4:4 D5:4 E5:4 | A4:4 C#5:4 D#5:4 B4:4 | B4:4. B4:8~ B4:2 | A4:8 F#4:4 B4:8~ B4:2 |
    B4:4. B4:8~ B4:2 | A4:8 F#4:4 B4:8~ B4:2 | D4:8 E4:4 G4:8~ G4:8 B4:4 D5:8~ | D5:8 B4:8 D#5:8 E5:8~ E5:4 B4:4 |
    A4:2 D5:8 B4:4 G4:8~ | G4:1`,
  chords: `G7 | G7 | G7 | G7 |
    G7 | G7 | C7 | C7 |
    C7 | C7 | F7 | F7 |
    F7 | F7 | Bbmaj7 | Faug |
    Bbmaj7 | Am7 D7 | G7 | G7 |
    G7 | G7 | C7 | C7 |
    C7 | D7 | Gm7 | D7 |
    Gm7 | D7 | Bbmaj7 A7 | Ab7 G7 |
    C7 F7 | Bb F7 | G7 | G7 |
    G7 | G7 | C7 | C7 |
    C7 | C7 | F7 | F7 |
    F7 | F7 | Bbmaj7 | Faug |
    Bbmaj7 | Am7 D7 | Gm7 | D7 |
    Gm7 | D7 | Bbmaj7 A7 | Ab7 G7 |
    C7 F7 | Bb6`,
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
    shout | shout | shout | shout |
    shout+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
