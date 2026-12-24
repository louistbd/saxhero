import type { SongSource } from "../core/notation";

/**
 * « Ain't Misbehavin' » (Thomas « Fats » Waller, Harry Brooks, 1929), en do écrit (mi♭ réel) : le refrain, puis ses
 * dernières mesures. Contrôle : docs/sources.md.
 */
export const misbehavin: SongSource = {
  id: "misbehavin",
  title: "Ain't Misbehavin'",
  credit: "Fats Waller et Harry Brooks, 1929",
  level: "Moyen",
  mood: "Swing nonchalant",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:2 |
    r:8 G4:8 A4:8 G4:8 C5:8 C5:4 B4:8 | D5:8 C5:8 A4:8 E4:8~ E4:8 Eb4:4 D4:8 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:8 A4:4 G4:8 |
    E4:1~ | E4:1 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:2 |
    r:8 G4:8 A4:8 G4:8 C5:8 C5:4 B4:8 | D5:8 C5:8 A4:8 E4:8~ E4:8 Eb4:8 D4:4 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:8 A4:4 G4:8 |
    C4:1~ | C4:2. r:4 | r:4 C5:8 A4:8 C5:8 A4:4. | r:4 C5:8 A4:8 C5:8 A4:4. |
    r:4 C5:8 A4:8 C5:8 A4:4. | r:4 C#5:8 A4:8 C#5:8 A4:4. | r:4 D5:4 D5:4 D5:4 | D5:4 C5:4 B4:4 A4:4 |
    G4:2 A4:2 | E4:2 D4:2 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:2 |
    r:8 G4:8 A4:8 G4:8 C5:8 C5:4 B4:8 | D5:8 C5:8 A4:8 E4:8~ E4:8 Eb4:8 D4:4 | r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:8 A4:4 G4:8 |
    C5:1~ | C5:2. r:4 | r:8 G4:8 A4:8 G4:8 C5:8 C5:4 B4:8 | D5:8 C5:8 A4:8 E4:8~ E4:8 Eb4:8 D4:4 |
    r:8 C4:8 D4:8 C4:8 G4:8 G4:4. | r:8 D4:8 E4:8 D4:8 A4:8 A4:4 G4:8 | C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb Edim7 | Fm7 F#dim7 |
    Eb/G Gaug | Ab6 Db9 | Eb/G C7 | Fm7 Bb9 |
    G7 C7 | F7 Bb7 | Eb Edim7 | Fm7 F#dim7 |
    Eb/G Gaug | Ab6 Db9 | Eb/G C7 | Fm7 Bb9 |
    Eb Ab | Eb G7 | Cm | Ab7/C |
    F7/C | C7 | F6 | Cm7 F9 |
    G7 C7 | F7 Bb7 | Eb Edim7 | Fm7 F#dim7 |
    Eb/G Gaug | Ab6 Db9 | Eb/G C7 | Fm7 Bb9 |
    Eb Ab6 | Eb Bb7 | Eb/G Gaug | Ab6 Db9 |
    Eb/G C7 | Fm7 Bb9 | Eb Ab9 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove+ | groove | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Dernier thème", from: 27, to: 34 },
    { name: "Fin", from: 35, to: 40 },
  ],
};
