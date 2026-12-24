import type { SongSource } from "../core/notation";

/**
 * « Bill » (Jerome Kern, 1927), en do écrit (mi♭ réel), en ballade : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const bill: SongSource = {
  id: "bill",
  title: "Bill",
  credit: "Jerome Kern, 1927",
  level: "Moyen",
  mood: "Ballade pour quelqu'un d'ordinaire",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:4 G4:8 G4:8 | E5:4 G4:4 A4:4 E5:4 | D5:8 E5:8 D5:8 E5:8 D5:4 G4:4 |
    C5:8 D5:8 C5:8 D5:8 C5:8 B4:8 A4:8 B4:8 | G4:8 A4:8 G4:2 A4:4 | F4:8 E4:8 D4:2 B4:4 | G4:8 F4:8 E4:2 G4:4 |
    C5:8 D5:8 E5:4 E5:8 D5:4 C5:8 | B4:8 C5:8 D5:4 C5:8 B4:8 A4:8 G4:8 | E5:4 G4:4 A4:4 E5:4 | D5:8 E5:8 D5:8 E5:8 D5:4 G4:4 |
    C5:2 E4:2 | A4:2. A4:4 | C5:4 D4:4~ D4:8 F4:8 A4:8 C5:8 | E5:8 G4:8 A4:4~ A4:8 G4:8 A4:8 C5:8 |
    D5:2 E5:2 | C5:2. G4:4 | E5:4 G4:4 A4:4 E5:4 | D5:8 E5:8 D5:8 E5:8 D5:4 G4:4 |
    C5:8 D5:8 C5:8 D5:8 C5:8 B4:8 A4:8 B4:8 | G4:8 A4:8 G4:2 A4:4 | F4:8 E4:8 D4:2 B4:4 | G4:8 F4:8 E4:2 G4:4 |
    C5:8 D5:8 E5:4 E5:8 D5:4 C5:8 | B4:8 C5:8 D5:4 C5:8 B4:8 A4:8 G4:8 | E5:4 G4:4 A4:4 E5:4 | D5:8 E5:8 D5:8 E5:8 D5:4 G4:4 |
    C5:2 E4:2 | A4:2. A4:4 | C5:4 D4:4~ D4:8 F4:8 A4:8 C5:8 | E5:8 G4:8 A4:4~ A4:8 G4:8 A4:8 C5:8 |
    D5:2 E5:2 | C5:2. G4:4 | E5:4 G4:4 A4:4 E5:4 | D5:8 E5:8 D5:8 E5:8 D5:4 G4:4 |
    C5:2 E4:2 | A4:2. A4:4 | C5:4 D4:4~ D4:8 F4:8 A4:8 C5:8 | E5:8 G4:8 A4:4~ A4:8 G4:8 A4:8 C5:8 |
    D5:2 E5:2 | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Cm7 | Fm7 Bb7 |
    Eb Cm7 | Fm7 Bb7 | Fm7 Bb7 | Eb |
    Cm7 F7 | Bb7 | Eb Cm7 | Fm7 Bb7 |
    Eb7 | Ab | Fm7 | Eb Cm7 |
    Fm7 Bb7 | Eb | Eb Cm7 | Fm7 Bb7 |
    Eb Cm7 | Fm7 Bb7 | Fm7 Bb7 | Eb |
    Cm7 F7 | Bb7 | Eb Cm7 | Fm7 Bb7 |
    Eb7 | Ab | F7 | Eb Cm7 |
    Fm7 Bb7 | Eb | Eb Cm7 | Fm7 Bb7 |
    Eb7 | Ab | F7 | Eb Cm7 |
    Fm7 Bb7 | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
