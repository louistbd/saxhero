import type { SongSource } from "../core/notation";

/**
 * « Swing Low, Sweet Chariot », chant traditionnel, en sol écrit (si♭ réel), en ballade lente. Les doubles croches des
 * partitions sont devenues des croches égales, plus faciles. Contrôle : docs/sources.md.
 */
export const chariot: SongSource = {
  id: "chariot",
  title: "Swing Low, Sweet Chariot",
  credit: "Negro spiritual, imprimé en 1872",
  level: "Facile",
  mood: "Ballade aux balais",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 76,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | B4:4 G4:2 B4:4 | G4:4. G4:8 E4:8 D4:4. |
    G4:8 G4:8 G4:8 G4:8 B4:8 D5:8 D5:4 | D5:1 | E5:8 D5:8 B4:2 D5:4 | G4:4. G4:8 E4:8 D4:4. |
    G4:8 G4:8 G4:8 G4:8 B4:8 B4:8 A4:4 | G4:2. B4:4 | D5:8 G4:4 E4:8 G4:4 G4:8 G4:8 | G4:8 G4:8 G4:4 E4:8 D4:4. |
    G4:8 G4:8 G4:8 G4:8 B4:8 D5:8 D5:4 | D5:2. D5:4 | E5:8 D5:8 B4:4 B4:4 G4:4 | G4:8 G4:8 G4:8 G4:8 E4:4 D4:4 |
    G4:8 G4:8 G4:8 G4:8 B4:8 B4:8 A4:4 | G4:1 | B4:4 G4:4. A4:8 B4:4 | G4:4. G4:8 E4:8 D4:4. |
    G4:8 G4:8 G4:8 G4:8 B4:8 D5:8 D5:4 | D5:4 E5:8 D5:8 B4:4 D5:4 | E5:8 D5:8 B4:2 D5:4 | G4:4. G4:8 E4:8 D4:4. |
    G4:8 G4:8 G4:8 G4:8 B4:8 B4:8 A4:4 | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Ebmaj7 Bb |
    Gm7 C7 | Cm7 F7 | Bb Gm7 | Ebmaj7 Bb |
    Cm7 F7 | Bb | Bb | Ebmaj7 Bb |
    Gm7 C7 | Cm7 F7 | Bb Gm7 | Ebmaj7 Bb |
    Cm7 F7 | Bb F7 | Bb | Ebmaj7 Bb |
    Gm7 C7 | Cm7 F7 | Bb Gm7 | Ebmaj7 Bb |
    Cm7 F7 | Bb6`,
  arrangement: `light | light | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 10 },
    { name: "Couplet", from: 11, to: 18 },
    { name: "Dernier refrain", from: 19, to: 26 },
  ],
};
