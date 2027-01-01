import type { SongSource } from "../core/notation";

/**
 * « (Up a) Lazy River » (Hoagy Carmichael et Sidney Arodin, 1931), en do écrit (mi♭ réel), en swing tranquille :
 * le refrain deux fois, avec sa fin. Les croches pointées sont jouées en croches balancées. Contrôle :
 * docs/sources.md.
 */
export const lazyriver: SongSource = {
  id: "lazyriver",
  title: "Lazy River",
  credit: "Hoagy Carmichael et Sidney Arodin, 1931",
  level: "Difficile",
  mood: "Au fil de l'eau, sans se presser",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:8 C#5:8 E5:8 Bb5:8 A5:8 G5:8 G#4:8 A4:8 | G5:4 Gb5:4 F5:4. E5:8 |
    F#4:8 A4:8 C5:8 E5:8 D5:8 C5:8 F4:8 F#4:8 | B4:4 Bb4:4 A4:2 | B4:8 A5:8 G5:8 F#5:8 F5:4 G#4:8 A4:8 |
    E5:4 Eb5:4 D5:2 | D#5:8 E5:8 G4:8 F#4:8 F4:8 D5:8 A4:8 B4:8 | C5:4 E4:8 G4:8~ G4:2 |
    A4:8 C#5:8 E5:8 Bb5:8 A5:8 G5:8 G#4:8 A4:8 | G5:4 Gb5:4 F5:4. E5:8 |
    F#4:8 A4:8 C5:8 E5:8 D5:8 C5:8 F4:8 F#4:8 | B4:4 Bb4:4 A4:2 | A5:8 G5:8 F5:8 E5:8 Eb5:2 |
    C6:8 B5:8 A5:8 Ab5:8 G5:2 | A5:8 C6:8 A5:8 E5:8 G5:8 E5:4 G4:8 | C5:8 C5:8 B4:8 C5:8 C#5:2 |
    A4:8 C#5:8 E5:8 Bb5:8 A5:8 G5:8 G#4:8 A4:8 | G5:4 Gb5:4 F5:4. E5:8 |
    F#4:8 A4:8 C5:8 E5:8 D5:8 C5:8 F4:8 F#4:8 | B4:4 Bb4:4 A4:2 | B4:8 A5:8 G5:8 F#5:8 F5:4 G#4:8 A4:8 |
    E5:4 Eb5:4 D5:2 | D#5:8 E5:8 G4:8 F#4:8 F4:8 D5:8 A4:8 B4:8 | C5:4 E4:8 G4:8~ G4:2 |
    A4:8 C#5:8 E5:8 Bb5:8 A5:8 G5:8 G#4:8 A4:8 | G5:4 Gb5:4 F5:4. E5:8 |
    F#4:8 A4:8 C5:8 E5:8 D5:8 C5:8 F4:8 F#4:8 | B4:4 Bb4:4 A4:2 | A5:8 G5:8 F5:8 E5:8 Eb5:2 |
    C6:8 B5:8 A5:8 Ab5:8 G5:2 | A5:8 C6:8 A5:8 E5:8 G5:8 E5:4 G4:8 | C5:8 C5:8 B4:8 C5:8 C#5:2 |
    A5:8 C6:8 A5:8 E5:8 G5:8 E5:4 G4:8 | C5:1`,
  chords: `Eb C7 | F7 Bb7 | C7 | Gm7b5 Caug |
    F7 | Cm7 F7 | Bb7 | Fm7 Bb7 |
    Ebmaj7 Ebmaj7 Fm7 Bb7 | Ebmaj7 | C7 | Gm7b5 Caug |
    F7 | Cm7 F7 | Abmaj7 Adim7 | Ebmaj7 C7 |
    F9 Bb7 | Ebmaj7 C7 | C7 | Gm7b5 Caug |
    F7 | Cm7 F7 | Bb7 | Fm7 Bb7 |
    Ebmaj7 Ebmaj7 Fm7 Bb7 | Ebmaj7 | C7 | Gm7b5 Caug |
    F7 | Cm7 F7 | Abmaj7 Adim7 | Ebmaj7 C7 |
    F9 Bb7 | Ebmaj7 C7 | F9 Bb7 | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Encore le refrain", from: 19, to: 36 },
  ],
};
