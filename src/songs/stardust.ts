import type { SongSource } from "../core/notation";

/**
 * « Star Dust » (Hoagy Carmichael, 1927), en do écrit (mi♭ réel) : le refrain entier, sans le couplet du début. Contrôle : docs/sources.md.
 */
export const stardust: SongSource = {
  id: "stardust",
  title: "Star Dust",
  credit: "Hoagy Carmichael, 1927",
  level: "Moyen",
  mood: "Ballade sous les étoiles",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 86,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:2 r:8 B4:8 C5:8 C#5:8 | D5:4 C5:4 A4:4 F4:4 | D4:4 F4:4 A4:4 E5:4 |
    E5:1 | D5:8 C5:8 G#4:8 F4:8 D4:4. D5:8 | C5:4 G4:4 C5:2 | B4:8 E5:8 B4:8 G4:8 E4:2 |
    r:8 A4:8 C5:8 A4:8 F4:8 G4:8 E4:8 F4:8 | D4:2~ D4:8 E4:4 D4:8 | G4:4 G4:4 G4:2 | r:8 D4:4 E4:8 G4:8 D4:8 D#4:8 G4:8 |
    E4:2 A4:2~ | A4:2. E5:4 | E5:8 D5:8 C5:8 A4:8 E4:4 F#4:4 | B4:8 D4:8 C#4:8 C4:8~ C4:8 A4:4 D4:8 |
    G4:4 G4:4 A4:8 D5:8 D4:8 A4:8 | G4:2. C5:4 | D5:4 C5:4 A4:4 F4:4 | D4:4 F4:4 A4:4 E5:4 |
    E5:1 | D5:8 C5:8 G#4:8 F4:8 D4:4. D5:8 | C5:4 G4:4 C5:2 | B4:8 E5:8 B4:8 G4:8 E4:2 |
    r:8 A4:8 C5:8 A4:8 F4:8 G4:8 E4:8 F4:8 | D4:2~ D4:8 E4:4 D4:8 | G4:4 F#4:4 F4:2~ | F4:2. C4:8 D4:8 |
    E4:4 G4:4 C5:4 E5:4 | B4:2. C5:4 | D5:8 C5:8 A4:8 F4:8 A4:2~ | A4:8 G4:8 A4:8 F4:8 G4:8 E4:8 F4:8 D4:8 |
    C4:1 | C4:1`,
  chords: `Ebmaj7 Cm7 | Fm7 Bb7 | Abmaj7 | Abmaj7 |
    Abm7 | Abm7 Db7 | Ebmaj7 | Gm7 C7 |
    Fm7 C7 | Fm7 | Bb7 | Fm7 Bb7 |
    Ebmaj7 F#dim7 | Gm7 Cm7 | F9 | Cm7 F7 |
    Bb7 Fm7 | Bb7 Eb7 | Abmaj7 | Abmaj7 |
    Abm7 | Abm7 Db7 | Ebmaj7 | Gm7 C7 |
    Fm7 C7 | Fm7 | Abm7 | Db13 |
    Ebmaj7 Cm7 | Gm7 C7 | Fm7 | Bb7 |
    Eb Abm6 | Eb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
  ],
};
