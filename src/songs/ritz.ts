import type { SongSource } from "../core/notation";

/**
 * « Puttin' On the Ritz » (Irving Berlin, 1929), en mi mineur écrit (sol mineur réel) : le refrain et ses accents décalés,
 * un solo écrit pour le jeu, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const ritz: SongSource = {
  id: "ritz",
  title: "Puttin' On the Ritz",
  credit: "Irving Berlin, 1929",
  level: "Difficile",
  mood: "Swing en habit",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:4 G4:4 B4:4 B3:8 E4:8~ | E4:8 G4:8 B4:4 B3:4 E4:4 |
    G4:4 B4:4 B3:8 E4:4 G4:8 | B4:4 B3:4 D#4:4 F#4:4 | A4:1~ | A4:2 B4:8 A4:8 G4:8 F#4:8 |
    E4:1 | r:2 r:2 | E4:4 G4:4 B4:4 B3:8 E4:8~ | E4:8 G4:8 B4:4 B3:4 E4:4 |
    G4:4 B4:4 B3:8 E4:4 G4:8 | B4:4 B3:4 D#4:4 F#4:4 | A4:1~ | A4:2 B4:8 A4:8 G4:8 F#4:8 |
    E4:1 | r:2 r:2 | A4:4 B4:4 C5:4 D5:4 | E5:4 D5:4 C5:4 B4:4 |
    A4:4 r:8 A4:8~ A4:2 | r:2 r:2 | G4:4 A4:4 B4:4 C5:4 | D5:4 C5:4 B4:4 A4:4 |
    G4:4 r:8 G4:8~ G4:2 | G4:8 G4:4 G4:8~ G4:8 F#4:4. | E4:4 G4:4 B4:4 B3:8 E4:8~ | E4:8 G4:8 B4:4 B3:4 E4:4 |
    G4:4 B4:4 B3:8 E4:4 G4:8 | B4:4 B3:4 D#4:4 F#4:4 | A4:1~ | A4:2 B4:8 A4:8 G4:8 F#4:8 |
    E4:1~ | E4:2 r:2 | r:8 E4:8 G4:8 B4:8 E5:4 D5:4 | B4:8 A4:8 G4:8 E4:8 F#4:4 G4:4 |
    r:4 B4:8 G4:8 E4:8 G4:8 B4:8 E5:8 | D#5:4 B4:8 A4:8 F#4:4 D#4:4 | r:8 F#4:8 A4:8 C5:8 B4:4 A4:4 | F#4:8 A4:8 D#5:8 C5:8 B4:2 |
    E5:4 D5:8 B4:8 G4:4 E4:4 | G4:8 Bb4:8 C5:8 E5:8 D#5:4 B4:4 | E5:4 r:8 B4:8 G4:8 B4:8 E5:4 | D5:8 C#5:8 B4:8 G4:8 E4:2 |
    r:8 E4:8 F#4:8 G4:8 B4:4 D5:4 | C5:8 B4:8 A4:8 F#4:8 D#4:8 F#4:8 A4:8 C5:8 | B4:4 D#5:8 F#5:8 E5:8 D#5:8 B4:4 | A4:4 F#4:8 A4:8 C5:4 B4:4 |
    G4:8 B4:8 E5:8 B4:8 G4:4 E4:4 | C5:4 Bb4:4 A4:4 F#4:4 | E4:4 G4:4 B4:4 B3:8 E4:8~ | E4:8 G4:8 B4:4 B3:4 E4:4 |
    G4:4 B4:4 B3:8 E4:4 G4:8 | B4:4 B3:4 D#4:4 F#4:4 | A4:1~ | A4:2 B4:8 A4:8 G4:8 F#4:8 |
    E4:1~ | E4:1`,
  chords: `Gm | D7 | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm Gm/F | Eb9 D7 | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm Gm/F | Eb G7/D | Cm | Cm G9 |
    Cm6 | F F7 | Bb6 Gm7 | Cm7 F7 |
    Bb6 | Eb9 | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm | Eb7 D9 | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm Gm/F | Eb9 D7 | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm Gm/F | Eb G7/D | Gm | Gm |
    Gm | Gm D7 | D7 | D7 |
    Gm Cm6 | Gm6`,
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
