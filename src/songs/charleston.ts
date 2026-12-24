import type { SongSource } from "../core/notation";

/**
 * « Charleston » (James P. Johnson, 1923), en do écrit (mi♭ réel) : le célèbre refrain, le couplet, puis le refrain. Contrôle : docs/sources.md.
 */
export const charleston: SongSource = {
  id: "charleston",
  title: "Charleston",
  credit: "James P. Johnson, 1923",
  level: "Difficile",
  mood: "Danse endiablée",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 158,
  beats: 4,
  beatUnit: 4,
  swing: 0.58,
  fifths: 0,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:4 r:8 G4:8~ G4:2 | G#4:4 r:8 G#4:8~ G#4:2 |
    A4:4 r:8 A4:8~ A4:8 G#4:8 A4:4 | E5:4 r:8 A4:8~ A4:2 | A4:4 r:8 E5:8~ E5:2 | A4:4 r:8 E5:8~ E5:2 |
    A4:4 r:8 C5:8~ C5:2 | B4:8 D5:8 B4:8 A4:8~ A4:8 B4:8 A4:8 G#4:8 | G4:4 r:8 G4:8~ G4:2 | G#4:4 r:8 G#4:8~ G#4:2 |
    A4:4 r:8 A4:8~ A4:8 G#4:8 A4:4 | E5:4 r:8 E5:8~ E5:2 | r:8 B4:8 B4:8 B4:8~ B4:8 A4:8 G4:4 | r:8 A4:8 A4:8 A4:8~ A4:8 G4:8 F#4:4 |
    r:8 B4:8 B4:8 B4:8~ B4:8 A4:8 G#4:4 | r:8 B4:8 B4:8 B4:8~ B4:8 A4:8 G4:4 | G4:4 r:8 G4:8~ G4:2 | G#4:4 r:8 G#4:8~ G#4:2 |
    A4:4 r:8 A4:8~ A4:8 G#4:8 A4:4 | E5:4 r:8 A4:8~ A4:8 r:8 A4:8 A4:8 | A4:4 r:8 E5:8~ E5:8 D#5:8 E5:4 | A4:4 r:8 E5:8~ E5:2 |
    A4:4 r:8 C5:8~ C5:4 C5:4 | B4:8 D5:8 B4:8 A4:8~ A4:4 G4:4 | C5:4 r:8 C5:8~ C5:2 | r:4 D5:4~ D5:8 C5:8 D5:4 |
    C5:4 r:8 C5:8~ C5:2 | r:4 C5:8 D5:4 C5:8 D5:4 | A4:4 r:8 A4:8~ A4:2 | r:8 G4:8 A4:8 B4:8~ B4:8 A4:8 G4:4 |
    C5:1~ | C5:4 r:4 r:2 | A4:8 A4:4 A4:8~ A4:4 E4:4 | C5:8 C5:4 C5:8~ C5:4 A4:8 A4:8 |
    D5:8 E5:8 D5:8 E5:8 C5:8 B4:4 A4:8~ | A4:2. r:4 | A4:8 A4:4 A4:8~ A4:4 E4:4 | C5:8 C5:4 C5:8~ C5:4 A4:4 |
    r:8 B4:8 A4:8 G#4:8 F#4:8 G4:8 A4:8 B4:8~ | B4:2~ B4:8 r:8 F5:8 E5:8 | F5:4 D5:4 D5:8 E5:8 F5:4 | E5:8 C5:4 C5:8~ C5:2 |
    D5:4 D5:4 B4:8 C5:8 D5:4 | C5:8 A4:4 C5:8~ C5:4 B4:8 C5:8 | D5:4 D5:8 B4:8 E5:8 E5:4. | D5:8 D5:4 E5:8~ E5:4 B4:8 C5:8 |
    D5:4 C5:4 B4:4 A4:4 | B4:8 C5:4 D5:8~ D5:4 r:4 | C5:4 r:8 C5:8~ C5:2 | r:4 D5:4~ D5:8 C5:8 D5:4 |
    C5:4 r:8 C5:8~ C5:2 | r:4 C5:8 D5:4 C5:8 D5:4 | A4:4 r:8 A4:8~ A4:2 | r:8 G4:8 A4:8 B4:8~ B4:8 A4:8 G4:4 |
    C5:1~ | C5:4 r:4 C5:4 r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | G7 |
    C7 | C7 | F7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb | G7 |
    C7 | C7 | Gm | D7 |
    Gm7 G7 | Bb7 | Eb | G7 |
    C7 | C7 | F7 | Bb7 |
    Eb F#dim7 | Fm7 Bb7 | Eb6 | Eb7 |
    Ab | B7 | Eb F#dim7 | Fm7 Bb7 |
    Eb Ab7 | Eb | Cm Cm7 | Cm6 |
    Fm G7 | Cm | Cm Cm7 | Cm6 |
    D7 | G Bb7 | Bb7 | Eb |
    G7 | Cm | Bb Bbdim7 | Bb Ebm |
    F7 | Bb7 | Eb6 | Eb7 |
    Ab | B7 | Eb F#dim7 | Fm7 Bb7 |
    Eb Ab7 | Eb`,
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
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Fin du refrain", from: 19, to: 34 },
    { name: "Couplet", from: 35, to: 50 },
    { name: "Final", from: 51, to: 58 },
  ],
};
