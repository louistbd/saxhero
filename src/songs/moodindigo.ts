import type { SongSource } from "../core/notation";

/**
 * « Mood Indigo » (Duke Ellington et Barney Bigard, 1931), en do écrit (mi♭ réel), en ballade : ses deux thèmes à
 * la suite. Contrôle : docs/sources.md.
 */
export const moodindigo: SongSource = {
  id: "moodindigo",
  title: "Mood Indigo",
  credit: "Duke Ellington et Barney Bigard, 1931",
  level: "Moyen",
  mood: "Bleu nuit, tout doux",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 92,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E5:2 D#5:8 E5:4 E5:8~ | E5:1 | G5:2 D#5:2 | E5:1 | E5:2 D#5:8 E5:4 E5:8~ | E5:1 |
    D#5:8 D#5:4 C#5:8~ C#5:4 C5:4 | B4:2 A4:8 A#4:8 B4:4 | r:4 C5:4 C5:4 B4:4 | r:4 G5:4~ G5:8 A5:8 G5:4 |
    F5:2 F5:4 F5:4 | D5:2. D#5:4 | E5:2 D#5:8 E5:4 E5:8~ | E5:1 | G5:2 D#5:2 | E5:1 | r:4 G4:8 G#4:8 A4:4. G4:8 |
    F#4:8 E5:8 Eb5:8 D5:8~ D5:2 | E5:8 D5:8 C5:8 A4:8 B4:4 D5:4 | G4:1 | r:4 G4:8 G#4:8 A4:4. G4:8 |
    F#4:8 E5:8 Eb5:8 D5:8~ D5:2 | E5:8 D#5:8 E5:8 D#5:8 E5:8 D#5:4. | D5:1 | r:8 C5:8 D5:8 G4:8 C5:8 D5:4 G4:8 |
    C5:8 D5:8 G4:8 C5:8~ C5:2 | r:8 C5:8 D5:8 C5:8 Eb5:4. C5:8 | Eb5:8 C5:8 D5:8 C5:8~ C5:8 Ab4:4 G4:8 |
    r:4 G4:8 G#4:8 A4:4. G4:8 | F#4:8 E5:8 Eb5:8 D5:8~ D5:2 | E5:8 D5:8 C5:8 A4:8 B4:4 D5:4 | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Ebmaj7 | F7 |
    Fm7 Bbaug | Ebmaj7 | Ebmaj7 | F7 |
    B7 B7 F#m7 B7 | Bb7 | Ebmaj7 | Bbm7 Eb7 |
    Abmaj7 | Db7 | Ebmaj7 | F7 |
    Fm7 Bbaug | Ebmaj7 Ebmaj7 Fm7 Bb7 | Ebmaj7 | F7 |
    Fm7 Bb7 | Ebmaj7 Ebmaj7 Fm7 Bb7 | Ebmaj7 | F7 |
    B7 | Bb7 | Bbm7 | Eb7 |
    Ab7 | B7 Bb7 | Ebmaj7 | F7 |
    Fm7 Bb7 | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première partie", from: 3, to: 18 },
    { name: "Deuxième partie", from: 19, to: 34 },
  ],
};
