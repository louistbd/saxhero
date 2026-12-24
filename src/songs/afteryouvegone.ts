import type { SongSource } from "../core/notation";

/**
 * « After You've Gone » (Turner Layton, 1918), en do écrit (mi♭ réel) : le refrain, un solo écrit pour le jeu, puis la
 * seconde moitié du refrain. Contrôle : docs/sources.md.
 */
export const afteryouvegone: SongSource = {
  id: "afteryouvegone",
  title: "After You've Gone",
  credit: "Turner Layton, 1918",
  level: "Difficile",
  mood: "Swing des adieux",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | A4:8 C5:8 D5:8 E5:8~ E5:2 | r:8 D5:8 E5:8 D5:8 E5:8 D5:4. |
    E4:8 G4:8 A4:8 B4:8~ B4:2 | r:8 A4:8 B4:8 A4:8 B4:8 A4:4. | A4:8 E5:4 E5:8~ E5:2 | A4:8 D5:4 D5:8~ D5:2 |
    r:8 G4:8 A4:8 G4:8 B4:8 G4:8 A4:8 G4:8 | C5:8 E4:4 G4:8~ G4:2 | A4:8 C5:8 D5:8 E5:8~ E5:2 | r:8 D5:8 E5:8 D5:8 E5:8 D5:4. |
    E4:8 G4:8 A4:8 B4:8~ B4:2 | r:8 A4:8 B4:8 A4:8 B4:8 A4:4. | F5:2 E5:2 | D5:8 G#4:8 A4:8 E5:8~ E5:4 D5:4 |
    r:8 D#5:8 E5:8 C5:8 D5:8 C#5:8 D5:8 B4:8 | C5:8 D#4:8 E4:8 B4:8~ B4:4 A4:4 | G4:8 A4:8 C5:8 E5:8~ E5:2 | r:8 F4:8 G4:8 B4:8 D5:4 E5:4 |
    E5:8 C5:8~ C5:2.~ | C5:4 r:4 r:2 | r:8 F4:8 A4:8 C5:8 E5:4 C5:4 | D5:8 Bb4:8 G#4:8 F4:8 D4:4 F4:4 |
    E4:4 G4:8 B4:8 D5:4 B4:4 | C#5:8 A4:8 G4:8 E4:8 C#5:2 | r:8 D4:8 F#4:8 A4:8 C5:4 E5:4 | D5:8 B4:8 G4:8 F4:8 A4:4 B4:4 |
    C5:4 G4:8 E4:8 A4:4 G4:4 | r:8 Bb4:8 D5:8 F5:8 E5:4 C5:4 | A4:8 C5:8 E5:8 C5:8 A4:4 F4:4 | G#4:8 Bb4:8 D5:8 F5:8 D5:4 Bb4:4 |
    B4:4 G4:8 B4:8 E5:4 D5:4 | C#5:8 E5:8 C#5:8 A4:8 G4:2 | A4:8 C5:8 D5:8 E5:8~ E5:2 | r:8 D5:8 E5:8 D5:8 E5:8 D5:4. |
    E4:8 G4:8 A4:8 B4:8~ B4:2 | r:8 A4:8 B4:8 A4:8 B4:8 A4:4. | F5:2 E5:2 | D5:8 G#4:8 A4:8 E5:8~ E5:4 D5:4 |
    r:8 D#5:8 E5:8 C5:8 D5:8 C#5:8 D5:8 B4:8 | C5:8 D#4:8 E4:8 B4:8~ B4:4 A4:4 | G4:8 A4:8 C5:8 E5:8~ E5:2 | r:8 F4:8 G4:8 B4:8 D5:4 E5:4 |
    C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Abmaj7 | Db9 |
    Gm7 | C7 | F9 | Bb9 |
    Eb6 | Bbm7 Eb7 | Abmaj7 | Db9 |
    Gm7 | C7 | Fm C7 | Fm7 Db9 |
    Eb G7 | Cm D7 | Gm7 Cm7 | Fm7 Bb7 |
    Eb | Bbm7 Eb7 | Abmaj7 | Db9 |
    Gm7 | C7 | F9 | Bb9 |
    Eb6 | Bbm7 Eb7 | Abmaj7 | Db9 |
    Gm7 | C7 | Abmaj7 | Db9 |
    Gm7 | C7 | Fm C7 | Fm7 Db9 |
    Eb G7 | Cm D7 | Gm7 Cm7 | Fm7 Bb7 |
    Eb Abm6 | Eb6`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 22 },
    { name: "Solo", from: 23, to: 34 },
    { name: "Dernier refrain", from: 35, to: 46 },
  ],
};
