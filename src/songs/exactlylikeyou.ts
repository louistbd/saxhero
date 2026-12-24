import type { SongSource } from "../core/notation";

/**
 * « Exactly Like You » (Jimmy McHugh, 1930), en do écrit (mi♭ réel), en hard bop : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const exactlylikeyou: SongSource = {
  id: "exactlylikeyou",
  title: "Exactly Like You",
  credit: "Jimmy McHugh, 1930",
  level: "Moyen",
  mood: "Hard bop ravi",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E5:4 B4:4 D5:4 A4:4 | C5:4 C5:2. |
    E5:4 B4:4 D5:4 A4:4 | C5:1 | B4:4 F4:4 A4:4 E4:4 | G4:4 G4:2 G4:4 |
    C5:4 C4:4 C4:4 C4:4~ | C4:2 r:2 | E5:4 B4:4 D5:4 A4:4 | C5:4 C5:2. |
    E5:4 B4:4 D5:4 A4:4 | C5:1 | B4:4 F4:4 A4:4 E4:4 | G4:4 G4:2 G4:4 |
    C5:4 C4:4 C4:4 C4:4~ | C4:4 D4:4 E4:4 G4:4 | D5:4 D5:4 D5:2~ | D5:4 C#5:4 E5:8 D5:8 C5:8 B4:8 |
    C5:4 C5:4 C5:2~ | C5:4 A4:4 B4:4 C5:4 | F5:4 F5:4 F5:2~ | F5:4 E5:4 G5:8 F5:8 E5:8 D5:8 |
    E5:4 E5:4 B4:4 B4:4 | D5:4 D5:4 A4:4 G4:4 | E5:4 B4:4 D5:4 A4:4 | C5:4 C5:2. |
    E5:4 B4:4 D5:4 A4:4 | C5:1 | B4:4 F4:4 A4:4 E4:4 | G4:4 G4:2 G4:4 |
    C5:4 C4:4 C4:4 C4:4~ | C4:2. r:4 | E5:4 B4:4 D5:4 A4:4 | C5:4 C5:2. |
    E5:4 B4:4 D5:4 A4:4 | C5:1 | B4:4 F4:4 A4:4 E4:4 | G4:4 G4:2 G4:4 |
    C5:4 C4:4 C4:4 C4:4~ | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    F7 | F7 F7/A | Bb7 Edim7 | Bb7/F Bb7 |
    Eb | Eb Bbaug | Eb | Eb |
    F7 | F7 F7/A | Bb7 Edim7 | Bb7/F Bb7 |
    Eb | Bbm7 Eb7 | Ab6 | Abm6 |
    Eb | Eb Cm | Fm7 | Abm Bb7 |
    Ebmaj7 F#dim7 | Fm7 Bbaug | Eb | Eb |
    F7 | F7 F7/A | Bb7 Edim7 | Bb7/F Bb7 |
    Eb | Eb | Eb | Eb |
    F7 | F7 F7/A | Bb7 Edim7 | Bb7/F Bb7 |
    Eb | Eb`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
