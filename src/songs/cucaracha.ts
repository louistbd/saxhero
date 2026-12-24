import type { SongSource } from "../core/notation";

/**
 * « La Cucaracha », chanson mexicaine traditionnelle, en sol écrit (si♭ réel) : le refrain, un petit solo écrit pour le jeu,
 * le couplet, puis le refrain. Contrôle : docs/sources.md.
 */
export const cucaracha: SongSource = {
  id: "cucaracha",
  title: "La Cucaracha",
  credit: "Chanson mexicaine traditionnelle",
  level: "Facile",
  mood: "Fête mexicaine",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "bossa",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:2 r:8 D4:8 D4:8 D4:8 | G4:4. B4:8~ B4:4 r:4 | r:4 G4:8 G4:8 F#4:8 F#4:8 E4:8 E4:8 |
    D4:2 r:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:4 r:4 | r:4 D5:8 E5:8 D5:8 C5:8 B4:8 A4:8 |
    B4:4. G4:8~ G4:8 D4:8 D4:8 D4:8 | G4:4. B4:8~ B4:8 D4:8 D4:8 D4:8 | G4:4. B4:8~ B4:4 r:4 | r:4 G4:8 G4:8 F#4:8 F#4:8 E4:8 E4:8 |
    D4:2~ D4:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:4 r:4 | r:4 D5:8 E5:8 D5:8 C5:8 B4:8 A4:8 |
    G4:2. r:4 | r:1 | G4:8 B4:8 D5:4 B4:4 G4:4 | A4:8 B4:8 C5:8 D5:8 B4:2 |
    r:4 D5:8 B4:8 G4:4 B4:4 | A4:4 C5:8 A4:8 F#4:4 A4:4 | D5:4 C5:8 A4:8 F#4:2 | r:4 D4:8 F#4:8 A4:4 C5:4 |
    B4:4 D5:8 B4:8 G4:2 | r:1 | D5:4. B4:8~ B4:4 r:4 | r:8 B4:4 D5:8 C5:8 B4:8 A4:8 B4:8 |
    C5:4. A4:8~ A4:4 r:4 | r:4 D4:8 D4:8 F#4:8 F#4:8 A4:8 A4:8 | C5:4. A4:8~ A4:4 r:4 | r:8 D5:4 E5:8 D5:8 C5:8 B4:8 A4:8 |
    B4:4. G4:8~ G4:4 r:4 | r:4 D4:8 D4:8 G4:8 G4:8 B4:8 B4:8 | D5:1~ | D5:8 D5:4 D5:8 D5:8 C5:8 B4:8 D5:8 |
    C5:4. A4:8~ A4:4 r:4 | D4:8 E4:4 F#4:8 A4:4 B4:4 | C5:4 D5:2.~ | D5:8 D5:4 E5:8 D5:8 C5:8 B4:8 A4:8 |
    G4:2 r:8 D4:8 D4:8 D4:8 | G4:4. B4:8~ B4:4 r:4 | r:4 G4:8 G4:8 F#4:8 F#4:8 E4:8 E4:8 | D4:2 r:8 D4:8 D4:8 D4:8 |
    F#4:4. A4:8~ A4:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:4 r:4 | r:4 D5:8 E5:8 D5:8 C5:8 B4:8 A4:8 | B4:4. G4:8~ G4:8 D4:8 D4:8 D4:8 |
    G4:4. B4:8~ B4:8 D4:8 D4:8 D4:8 | G4:4. B4:8~ B4:4 r:4 | r:4 G4:8 G4:8 F#4:8 F#4:8 E4:8 E4:8 | D4:2~ D4:8 D4:8 D4:8 D4:8 |
    F#4:4. A4:8~ A4:8 D4:8 D4:8 D4:8 | F#4:4. A4:8~ A4:4 r:4 | r:4 D5:8 E5:8 D5:8 C5:8 B4:8 A4:8 | G4:2. r:4 |
    G4:4 r:4 r:2`,
  chords: `Bb | F7 | Bb | Bb |
    Bb | F7 | F7 | F7 |
    Bb | Bb | Bb | Bb |
    Bb | F7 | F7 | F7 |
    Bb | F7 | Bb | Bb |
    Bb | F7 | F7 | F7 |
    Bb | F7 | Bb | Bb |
    F7 | F7 | F7 | F7 |
    Bb | Bb | Bb | Bb |
    F7 | F7 | F7 | F7 |
    Bb | Bb | Bb | Bb |
    F7 | F7 | F7 | Bb |
    Bb | Bb | Bb | Bb |
    F7 | F7 | F7 | Bb |
    Bb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove+ | shout | shout | shout |
    shout | shout | shout | shout |
    shout+ | shout | shout | shout |
    shout | shout | shout | shout+ |
    end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Solo", from: 19, to: 26 },
    { name: "Couplet", from: 27, to: 40 },
    { name: "Dernier refrain", from: 41, to: 57 },
  ],
};
