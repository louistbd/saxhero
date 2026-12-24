import type { SongSource } from "../core/notation";

/**
 * « The Sheik of Araby » (Ted Snyder, 1921), en sol écrit (si♭ réel), à la manouche : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const sheik: SongSource = {
  id: "sheik",
  title: "The Sheik of Araby",
  credit: "Ted Snyder, 1921",
  level: "Facile",
  mood: "Manouche des sables",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:2. D4:8 D#4:8 | E4:2. D4:4 | E4:2. D4:4 |
    E4:1~ | E4:2. D4:4 | E4:2. D4:4 | A4:2. B4:4 |
    G4:1~ | G4:2. F#4:4 | A4:2. E4:4 | G4:2. E4:4 |
    E4:1~ | E4:2. E4:4 | G4:2. E4:4 | F#4:2. D4:4 |
    E4:1~ | E4:2. D4:4 | E4:2. D4:4 | E4:2. D4:4 |
    E4:1~ | E4:2. D4:4 | E4:2. D4:4 | A4:2. A#4:4 |
    B4:1~ | B4:2. B4:4 | C5:2. B4:4 | C5:2. B4:4 |
    B4:1~ | B4:2. F#4:4 | E4:2. F#4:4 | D4:2. A4:4 |
    G4:1~ | G4:2. r:4 | C5:2. B4:4 | C5:2. B4:4 |
    B4:1~ | B4:2. F#4:4 | E4:2. F#4:4 | D4:2. A4:4 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Bdim7 |
    Cm7 | F9 | F9 | F9 |
    Bb | Bb | Bb6/D | Dbdim7 |
    Cm7 | F9 | Cm7 | F7 Faug |
    Bb6 | Cm7 F7 | Bb | Bdim7 |
    Cm7 | F9 | Cm7 | F7 Eb7 |
    D7 | D7 | G7 | G7 |
    C7 | C7 | Cm7 | F7 |
    Bb | Bb | G7 | G7 |
    C7 | C7 | Cm7 | F7 |
    Bb | Bb`,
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
