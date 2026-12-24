import type { SongSource } from "../core/notation";

/**
 * « Thou Swell » (Richard Rodgers, 1927), en sol écrit (si♭ réel), à la manouche : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const thouswell: SongSource = {
  id: "thouswell",
  title: "Thou Swell",
  credit: "Richard Rodgers, 1927",
  level: "Moyen",
  mood: "Manouche à la cour",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:2. B4:4 | A4:2. B4:4 | A4:8 D4:4.~ D4:4 B4:4 |
    A4:2. B4:4 | D5:2. E5:4 | D5:2. E5:4 | D5:8 G4:4.~ G4:4 E5:4 |
    D5:2. E5:4 | G5:2 E5:8 F#5:4 D5:8~ | D5:4. D#5:8 E5:8 B4:4. | C5:4. C#5:8 D5:8 A4:4. |
    B4:1~ | B4:2 D5:4 G4:4 | A4:8 A4:4 A#4:8 B4:8 B4:4 F#4:8 | G4:8 G4:4 G#4:8 A4:8 A4:4 E4:8 |
    F#4:1~ | F#4:2. B4:4 | A4:2. B4:4 | A4:8 D4:4.~ D4:4 B4:4 |
    A4:2. B4:4 | D5:2. E5:4 | D5:2. E5:4 | D5:8 G4:4.~ G4:4 E5:4 |
    D5:2. E5:4 | G5:2 E5:8 F#5:4 D5:8~ | D5:4. D#5:8 E5:8 B4:4. | C5:4. C#5:8 D5:8 A4:4. |
    B4:1 | E5:2. B4:4 | A4:2. B4:4 | A4:8 D4:4.~ D4:4 B4:4 |
    G4:1~ | G4:2. r:4 | D5:4. D#5:8 E5:8 B4:4. | C5:4. C#5:8 D5:8 A4:4. |
    B4:1 | E5:2. B4:4 | A4:2. B4:4 | A4:8 D4:4.~ D4:4 B4:4 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Cm7 | F7 |
    Cm7 | F7 | Bbmaj7 | Eb13 |
    Bbmaj7 | Em7b5 | Dm7 G7 | Cm7 F7 |
    Bbmaj7 | Bb6 | Am7 D7 | Am7 C7 |
    F7 | Dm7 G7 | Cm7 | F7 |
    Cm7 | F7 | Bbmaj7 | Eb13 |
    Bbmaj7 | Em7b5 | Dm7 G7 | Cm7 F7 |
    Dm7b5 | G7 | Cm7 | F7 |
    Bb6 | Bb6 | Dm7 G7 | Cm7 F7 |
    Dm7b5 | G7 | Cm7 | F7 |
    Bb6 | Bb6`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
