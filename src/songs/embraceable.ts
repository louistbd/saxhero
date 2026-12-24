import type { SongSource } from "../core/notation";

/**
 * « Embraceable You » (George Gershwin, 1930), en sol écrit (si♭ réel) : le refrain entier, puis ses quatre dernières mesures. Contrôle : docs/sources.md.
 */
export const embraceable: SongSource = {
  id: "embraceable",
  title: "Embraceable You",
  credit: "George Gershwin, 1930",
  level: "Facile",
  mood: "Ballade tendre",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 98,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | r:4 E4:4 F#4:4 G4:4 | r:4 E4:4 F#4:4 G4:4 |
    A4:8 r:4 D4:8 D4:4 D4:4~ | D4:1 | r:4 A4:4 B4:4 C5:4 | r:4 A4:4 B4:4 C5:4 |
    D5:8 r:4 G4:8 G4:4 G4:4~ | G4:1 | B4:4 G4:4 A4:4 G4:4 | B4:4 G4:4 A4:4 G4:4 |
    B4:8 r:4 F#4:8 F#4:4 F#4:4~ | F#4:1 | A4:4 F#4:4 G4:4 F#4:4 | G4:4 A4:4 B4:4 C#5:4 |
    D5:8 r:4 D4:8 D4:4 D4:4~ | D4:1 | r:4 E4:4 F#4:4 G4:4 | r:4 E4:4 F#4:4 G4:4 |
    A4:8 r:4 D4:8 D4:4 D4:4~ | D4:1 | r:4 A4:4 B4:4 C5:4 | r:4 A4:4 B4:4 C5:4 |
    D5:8 r:4 G4:8 G4:4 G4:4~ | G4:1 | r:4 D5:4 C5:4 B4:4 | C5:4 B4:4 A4:4 B4:4 |
    r:4 G4:8 G4:8 G4:8 G4:8 G4:8 G4:8 | G4:8 G4:8 B4:2. | r:4 B4:4 C5:4 D5:4 | Eb5:8 r:4 G4:8 F#4:2 |
    G4:1 | G4:2. r:4 | r:4 B4:4 C5:4 D5:4 | Eb5:8 r:4 G4:8 F#4:2 |
    G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb | Edim7 |
    F7 Eb | Fdim7 F7 | Cm | Ab7 F7 |
    Bb F7 | Bb | Gm Gm7 | Gm6 A7 |
    Dm Dbaug | Dm7 G7 | F F#dim7 | C7 |
    F7 | Bb F7 | Bb | Edim7 |
    F7 Eb | Fdim7 F7 | C | G7 F7 |
    Bb7 F7 | Edim7 Bb7 | Eb | Cm/A F7 |
    Gm F#aug | Bb Gm6 | Bb | Ebm/C F7 |
    Bb F#7 | F7 | Bb | Ebm/C F7 |
    Bb Ebm6 | Bb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première moitié", from: 3, to: 18 },
    { name: "Seconde moitié", from: 19, to: 34 },
    { name: "Fin", from: 35, to: 38 },
  ],
};
