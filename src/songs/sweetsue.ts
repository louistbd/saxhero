import type { SongSource } from "../core/notation";

/**
 * « Sweet Sue, Just You » (Victor Young, 1928), en sol écrit (si♭ réel), à la manouche : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const sweetsue: SongSource = {
  id: "sweetsue",
  title: "Sweet Sue, Just You",
  credit: "Victor Young, 1928",
  level: "Facile",
  mood: "Manouche léger",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "manouche",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:2 D4:4 E4:4 | A4:4 A4:4 A4:2~ | A4:2 D4:4 E4:4 |
    A4:4 A4:4 A4:2~ | A4:2 B4:2 | E4:1~ | E4:2 B4:2 |
    E4:1~ | E4:2 D4:4 E4:4 | A4:4 A4:4 A4:2~ | A4:2 D4:4 E4:4 |
    A4:4 A4:4 A4:2~ | A4:2 B4:2 | E4:1~ | E4:2 B4:2 |
    E4:1~ | E4:2 B4:4 C5:4 | D5:4 D5:4 D5:2~ | D5:2 B4:4 C5:4 |
    D5:4 D5:4 D5:2~ | D5:2 D#4:4 E4:4 | C5:4 C5:4 C5:4 C5:4 | C5:4 C5:4 B4:4 A4:4 |
    C5:1~ | C5:2 D4:4 E4:4 | A4:4 A4:4 A4:2~ | A4:2 D4:4 E4:4 |
    A4:4 A4:4 A4:2~ | A4:2 B4:2 | G4:1~ | G4:2 E4:2 |
    G4:1~ | G4:4 r:4 D4:4 E4:4 | A4:4 A4:4 A4:2~ | A4:2 D4:4 E4:4 |
    A4:4 A4:4 A4:2~ | A4:2 B4:2 | G4:1~ | G4:2 E4:2 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Cm7 | F7 |
    Cm7 | F7 | Bb | Bb F7 |
    Bb | Bb | Cm7 | F7 |
    Cm7 | F7 | Bb | Bb F7 |
    Bb | Bb | Bb | Bbmaj7/A |
    Bb7/Ab | G7 | Cm | Cm7 |
    Cm7b5 | F7 | Cm7 | F7 |
    Cm7 | F7 | Bb | Bb Eb9 |
    Bb | Cm7 F7 | Cm7 | F7 |
    Cm7 | F7 | Bb | Bb Eb9 |
    Bb Ebm6 | Bbmaj7`,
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
