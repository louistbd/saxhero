import type { SongSource } from "../core/notation";

/**
 * « I'm Confessin' » (Doc Daugherty et Ellis Reynolds, 1930), en sol écrit (si♭ réel), en ballade : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const confessin: SongSource = {
  id: "confessin",
  title: "I'm Confessin'",
  credit: "Doc Daugherty et Ellis Reynolds, 1930",
  level: "Facile",
  mood: "Ballade des aveux",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:4 F#4:2. |
    D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:1 | E4:8 F#4:8 G4:8 B4:8 A4:4 G4:4 | A4:4 A4:4 A4:4t G4:4t F#4:4t |
    G4:1 | E4:8 G4:8 E4:8 G4:8 B4:8 B4:4. | D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:4 F#4:2. |
    D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:1 | E4:8 F#4:8 G4:8 B4:8 A4:4 G4:4 | A4:4 A4:4 A4:4t G4:4t F#4:4t |
    G4:1~ | G4:4 r:4 r:2 | F4:8 G4:8 A4:8 C5:8 B4:4 F4:4 | A4:4 A4:2. |
    G4:8 A4:8 B4:8 C5:8 B4:4 G4:4 | A4:1 | A4:8 B4:8 C#5:8 D5:8 C#5:4 A4:4 | B4:4 B4:2. |
    A4:8 B4:8 C5:8 E5:8 C5:4 B4:4 | A4:1 | D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:4 F#4:2. |
    D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:1 | E4:8 F#4:8 G4:8 B4:8 A4:4 G4:4 | A4:4 A4:4 A4:4t G4:4t F#4:4t |
    G4:1~ | G4:4 r:4 r:2 | D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:4 F#4:2. |
    D4:8 E4:8 F#4:8 G4:8 F#4:4 D4:4 | F#4:1 | E4:8 F#4:8 G4:8 B4:8 A4:4 G4:4 | A4:4 A4:4 A4:4t G4:4t F#4:4t |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bb Faug | Bbmaj7 |
    Bb Faug | Dm7 G9 | C7 | Cm7 F7 |
    Bb Gm7 | Cm7 F7 | Bb Faug | Bbmaj7 |
    Bb Faug | Dm7 G9 | C7 | Cm7 F7 |
    Bb Ebm | Bb | Bb7 | Bb9 |
    Eb Bbaug | Eb6 Db7 | C7 | Gm7 C9 |
    F9 Cm7 | F9 F7 | Bb Faug | Bbmaj7 |
    Bb Faug | Dm7 G9 | C7 | Cm7 F7 |
    Bb Gm7 | Cm7 F7 | Bb Faug | Bbmaj7 |
    Bb Faug | Dm7 G9 | C7 | Cm7 F7 |
    Bb Ebm6 | Bb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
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
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
