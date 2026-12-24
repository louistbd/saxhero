import type { SongSource } from "../core/notation";

/**
 * « Greensleeves », air anglais traditionnel, en mi mineur écrit (sol mineur réel), en valse jazz : l'air entier, un solo
 * écrit pour le jeu, puis la seconde partie de l'air. Contrôle : docs/sources.md.
 */
export const greensleeves: SongSource = {
  id: "greensleeves",
  title: "Greensleeves",
  credit: "Air anglais traditionnel",
  level: "Facile",
  mood: "Valse jazz ancienne",
  preview: { from: 5, to: 20 },
  reed: "2",
  bpm: 150,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:2. | r:2. | r:2. | r:2 E4:4 |
    G4:2 A4:4 | B4:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:2 E4:4 | E4:4. D#4:8 E4:4 | F#4:2 D#4:4 | B3:2 E4:4 |
    G4:2 A4:4 | B4:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:4 F#4:4 E4:4 | D#4:4. C#4:8 D#4:4 | E4:2 E4:4 | E4:2 r:4 |
    D5:2. | D5:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:2 E4:4 | E4:4. D#4:8 E4:4 | F#4:2 D#4:4 | B3:2 r:4 |
    D5:2. | D5:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:4 F#4:4 E4:4 | D#4:4. C#4:8 D#4:4 | E4:2. | E4:2. |
    E5:2 D5:4 | B4:2 G4:4 | F#4:4 A4:4 D5:4 | A4:2. |
    G4:4 B4:4 E5:4 | C#5:2 A#4:4 | B4:4 D#5:4 F#5:4 | D#5:2. |
    E5:2 D5:4 | B4:4 G4:4 B4:4 | A4:4 F#4:4 A4:4 | D5:2. |
    B4:4 G4:4 E4:4 | F#4:2 D#4:4 | E4:2. | r:2. |
    D5:2. | D5:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:2 E4:4 | E4:4. D#4:8 E4:4 | F#4:2 D#4:4 | B3:2 r:4 |
    D5:2. | D5:4. C5:8 B4:4 | A4:2 F#4:4 | D4:4. E4:8 F#4:4 |
    G4:4 F#4:4 E4:4 | D#4:4. C#4:8 D#4:4 | E4:2.~ | E4:2.`,
  chords: `Gm | Gm | D7 | D7 |
    Gm | Gm | F | F F#dim7 |
    Gm | A7 | D7 | D7 |
    Gm | Gm | F | F F#dim7 |
    Gm | D7 | Gm | Gm |
    Bb | Bb | F | F F#dim7 |
    Gm | A7 | D7 | D7 |
    Bb | Bb | F | F F#dim7 |
    Gm | D7 | Gm | Gm |
    Gm | Gm | F | F F#dim7 |
    Gm | A7 | D7 | D7 |
    Gm | Gm | F | F F#dim7 |
    Gm | D7 | Gm | Gm |
    Bb | Bb | F | F F#dim7 |
    Gm | A7 | D7 | D7 |
    Bb | Bb | F | F F#dim7 |
    Gm | D7 | Gm | Gm`,
  arrangement: `light | light | light | light+ |
    light | light | light | light |
    light | light | light | light |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | groove | groove | groove |
    groove | groove+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 3 },
    { name: "Première partie", from: 4, to: 20 },
    { name: "Seconde partie", from: 21, to: 36 },
    { name: "Solo", from: 37, to: 52 },
    { name: "Dernière reprise", from: 53, to: 68 },
  ],
};
