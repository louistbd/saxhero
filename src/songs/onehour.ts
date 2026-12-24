import type { SongSource } from "../core/notation";

/**
 * « If I Could Be with You » (James P. Johnson, 1926), en do écrit (mi♭ réel), en ballade : le couplet, le refrain, puis
 * sa dernière phrase. Contrôle : docs/sources.md.
 */
export const onehour: SongSource = {
  id: "onehour",
  title: "If I Could Be with You",
  credit: "James P. Johnson, 1926",
  level: "Moyen",
  mood: "Ballade d'une heure",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:4 G4:4 G4:4. E4:8 | F4:8 G4:8 F4:8 E4:8 D4:2 |
    E4:4 G4:4 G4:4. E4:8 | F4:8 G4:8 F4:8 E4:8 D4:2 | C4:4 D4:4 E4:4 G4:8 G#4:8 | A4:8 B4:8 A4:8 G4:8 E4:4. Eb4:8 |
    D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 A4:8 D4:8 | G4:2. G4:8 A4:8 | B4:8 A#4:8 B4:8 G4:8 A4:8 D4:4 G4:8~ | G4:2~ G4:8 E4:8 E4:8 Eb4:8 |
    D4:8 E4:8 F#4:8 G4:8 A4:8 B4:8 A4:8 D4:8 | G4:2~ G4:8 B4:8 C5:8 C#5:8 | D5:4. B4:8 C5:4. A4:8 | B4:8 G#4:4 A4:8~ A4:8 G#4:8 A4:8 B4:8 |
    C5:4. A4:8 B4:4. G#4:8 | A4:8 E4:4 F4:8~ F4:4 E4:4 | A4:8 E4:8 D#4:8 E4:8~ E4:2 | G4:8 E4:8 D#4:8 E4:8~ E4:4. D4:8 |
    C4:8 D4:8 E4:8 F4:8 G4:8 A4:8 B4:8 A4:8 | E4:8 Eb4:4 D4:8~ D4:8 B4:8 C5:8 C#5:8 | D5:4. B4:8 C5:4. A4:8 | B4:8 G#4:4 A4:8~ A4:8 G#4:8 A4:8 B4:8 |
    C5:4. A4:8 B4:4. G#4:8 | A4:8 E4:4 F4:8~ F4:4 E4:4 | D4:8 C#4:8 D4:8 B4:8~ B4:4 A4:8 B4:8 | C5:8 D#4:8 E4:8 B4:8 A4:4. G4:8 |
    A4:4. E4:8 G4:4. E4:8 | C4:2 r:2 | D5:4. B4:8 C5:4. A4:8 | B4:8 G#4:4 A4:8~ A4:8 G#4:8 A4:8 B4:8 |
    C5:4. A4:8 B4:4. G#4:8 | A4:8 E4:4 F4:8~ F4:4 E4:4 | D4:8 C#4:8 D4:8 B4:8~ B4:4 A4:8 B4:8 | C5:8 D#4:8 E4:8 B4:8 A4:4. G4:8 |
    A4:4. E4:8 G4:4. E4:8 | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Ebdim7 | Fm7 Bb7 |
    Eb Ebdim7 | Fm7 Bb7 | Eb Bbm | C7 C9 |
    F7 | Bb7 C7 | Bb F7 | Bb7 Edim7 |
    F7 | Bb7 | Bb7 Fm7 | Bb7 Bb9 |
    Eb G7 | C7 C9 | F9 | Bb7 Bb9 |
    Eb C9 | F7 Bb7 | Bb7 Fm7 | Bb7 Bb9 |
    Eb G7 | C7 C9 | Ab D7 | Eb C7 |
    F9 Bb7 | Eb Bb7 | Bb7 Fm7 | Bb7 Bb9 |
    Eb G7 | C7 C9 | Ab D7 | Eb C7 |
    F9 Bb7 | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 30 },
    { name: "Dernière phrase", from: 31, to: 38 },
  ],
};
