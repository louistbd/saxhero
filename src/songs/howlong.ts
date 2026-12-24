import type { SongSource } from "../core/notation";

/**
 * « How Long Has This Been Going On? » (George Gershwin, 1927), en sol écrit (si♭ réel), en ballade : le refrain entier.
 * Contrôle : docs/sources.md.
 */
export const howlong: SongSource = {
  id: "howlong",
  title: "How Long Has This Been Going On?",
  credit: "George Gershwin, 1927",
  level: "Facile",
  mood: "Ballade tardive",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 88,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | D5:8 E5:4 E5:8~ E5:2 | E5:8 D5:4 D5:8~ D5:2 |
    D5:4 E5:4 E5:4 D5:4 | A4:8 G4:4 G4:8~ G4:2 | G4:8 A4:4 A4:8~ A4:4 G4:4 | E4:8 D4:4 D4:8~ D4:4. D4:8 |
    E4:8 G4:8 A4:8 G4:8 Bb4:8 B4:4 D5:8~ | D5:1 | D5:8 E5:4 E5:8~ E5:2 | E5:8 D5:4 D5:8~ D5:2 |
    D5:4 E5:4 E5:4 D5:4 | A4:8 G4:4 G4:8~ G4:2 | G4:8 A4:4 A4:8~ A4:4 G4:4 | E4:8 D4:4 D4:8~ D4:4. D4:8 |
    E4:8 G4:8 A4:8 G4:8 Bb4:8 A4:4 G4:8~ | G4:1 | B4:2 A4:8 C5:4 A4:8 | B4:4 G4:8 A4:8~ A4:2 |
    B4:4 B4:4 A4:8 C5:4 A4:8 | B4:2. r:4 | D5:2 C#5:8 E5:4 C#5:8 | D5:4 B4:8 C#5:8~ C#5:2 |
    D5:4 D5:4 C#5:8 E5:4 C#5:8 | D5:2. r:4 | D5:8 E5:4 E5:8~ E5:2 | E5:8 D5:4 D5:8~ D5:2 |
    D5:4 E5:4 E5:4 D5:4 | A4:8 G4:4 G4:8~ G4:2 | G4:8 A4:4 A4:8~ A4:4 G4:4 | E4:8 D4:4 D4:8~ D4:4. D4:8 |
    E4:8 G4:8 A4:8 G4:8 Bb4:8 A4:8~ A4:8 G4:8~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Cm7 | Bdim7 |
    Bb7 | Ebmaj7 Ab7 | Bb/D Dbdim7 | Cm7 Bdim7 |
    Cm7 F#9 | Dm7 G7 | Cm7 | Bdim7 |
    Bb7 | Ebmaj7 Ab7 | Bb/D Dbdim7 | Cm7 Bdim7 |
    Cm7 F#9 | Bbmaj7 Bbaug | Ebmaj7 Ab7 | Ebmaj7 Ab7 |
    Ebmaj7 Ab7 | Ebmaj7 A7 | Dm7 A7 | Dm7 A7 |
    Dm7 A7 | Dm7 Db13 | Cm7 | Bdim7 |
    Bb7 | Ebmaj7 Ab7 | Bb/D Dbdim7 | Cm7 Bdim7 |
    Cm7 F9 | Bb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
  ],
};
