import type { SongSource } from "../core/notation";

/**
 * « La Paloma » (Sebastián Iradier, vers 1859), en do écrit (mi♭ réel), en bossa : l'air entier. Contrôle :
 * docs/sources.md.
 */
export const paloma: SongSource = {
  id: "paloma",
  title: "La Paloma",
  credit: "Sebastián Iradier, vers 1859",
  level: "Moyen",
  mood: "Habanera au large",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 126,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 0,
  style: "bossa",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | r:2 r:4 G4:4 | G4:1~ |
    G4:4 E4:8 F4:8 G4:4 A4:4 | B4:8 C5:4 A4:8 B4:4 G4:4 | F4:1~ | F4:2 r:4 G4:4 |
    D5:1~ | D5:4 E5:8 C5:8 D5:4 B4:4 | C5:8 B4:4 A4:8 G4:4 F4:4 | E4:1~ |
    E4:4 r:4 G4:2 | C5:8 C5:4 C5:8 C5:4 B4:4 | D5:8 D5:4 C5:8 B4:4 A4:4 | A4:4 G4:2.~ |
    G4:1 | B4:8 B4:4 B4:8 B4:4 A4:4 | A4:8 G4:4 G4:8 G4:4 A4:4 | G4:8 F4:8 E4:2.~ |
    E4:1 | E4:4 G4:8 G4:8 G4:8 A4:4 F#4:8 | G4:1 | r:4 G4:8 G4:8 G4:8 G4:4 A4:8 |
    B4:2 D5:2~ | D5:4 E5:8 C5:8 D5:8 B4:4 C5:8 | A4:8 B4:4 C5:8 E5:4 D5:4 | D4:8 E4:4 F4:8 A4:4 G4:4 |
    E4:1 | r:4 G4:8 G4:8 G4:8 A4:4 F#4:8 | G4:1 | r:4 G4:8 G4:8 G4:8 G4:4 A4:8 |
    B4:2 D5:2~ | D5:4 F5:8 E5:8 D5:8 E5:4 C5:8 | D5:8 B4:4 C5:8 E5:4 D5:4 | D4:8 E4:4 F4:8 A4:4 G4:4 |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    Eb | Eb | Bb7 | Bb7 |
    Bb7 | Bb7 | Bb7 | Eb |
    Eb | Eb | Eb | Bb7 |
    Bb7 | Bb7 | Bb7 | Eb |
    Eb | Eb | Eb | Eb |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Eb | Eb | Eb |
    Bb7 | Bb7 | Bb7 | Bb7 |
    Eb | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 38 },
  ],
};
