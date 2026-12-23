import type { SongSource } from "../core/notation";

/** Ébauche : un couplet, à recouper sur une partition publiée puis à arranger. */
export const saints: SongSource = {
  id: "saints",
  title: "When the Saints Go Marching In",
  credit: "Traditionnel",
  level: "Facile",
  reed: "2",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 2 / 3,
  fifths: -1,
  style: "nouvelle-orleans",
  melody: `r:4 F4:4 A4:4 Bb4:4 | C5:1 | r:4 F4:4 A4:4 Bb4:4 | C5:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 A4:2 | G4:1 |
    r:4 A4:4 A4:4 G4:4 | F4:2. F4:4 | A4:2 C5:4 C5:4 | C5:4 Bb4:2.~ |
    Bb4:4 r:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 G4:2 | F4:1`,
  chords: "Ab | Ab | Ab | Ab | Ab | Ab | Ab | Eb7 | Eb7 | Ab | Ab7 | Db | Db | Ab | Eb7 | Ab",
  sections: [{ name: "Couplet", from: 1, to: 16 }],
};
