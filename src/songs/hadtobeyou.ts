import type { SongSource } from "../core/notation";

/**
 * « It Had to Be You » (Isham Jones, 1924), en sol écrit (si♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const hadtobeyou: SongSource = {
  id: "hadtobeyou",
  title: "It Had to Be You",
  credit: "Isham Jones, 1924",
  level: "Moyen",
  mood: "Swing évident",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 128,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 D4:4 E4:8 D4:8 E4:8 F#4:8~ | F#4:1~ |
    F#4:4 F#4:4 G4:8 F#4:8 G4:8 G#4:8~ | G#4:1~ | G#4:4 G#4:4 A4:8 G#4:8 A4:8 B4:8~ | B4:4. G4:8 A4:8 G#4:8 A4:8 B4:8~ |
    B4:4. G4:8 A4:8 G#4:8 A4:8 B4:8~ | B4:1~ | B4:4 A4:4 B4:8 A4:8 B4:8 D5:8~ | D5:1~ |
    D5:4 B4:4 A4:8 B4:8 A4:8 G4:8~ | G4:1~ | G4:4 G4:4 G4:8 F#4:8 G4:8 A4:8~ | A4:2 G4:8 F#4:8 G4:8 A4:8~ |
    A4:2 B4:8 E5:8 B4:8 A4:8~ | A4:1~ | A4:4 D4:4 E4:8 D4:8 E4:8 F#4:8~ | F#4:1~ |
    F#4:4 F#4:4 G4:8 F#4:8 G4:8 G#4:8~ | G#4:1~ | G#4:4 G#4:4 A4:8 G#4:8 A4:8 B4:8~ | B4:4. G4:8 A4:8 G#4:8 A4:8 B4:8~ |
    B4:4. G4:8 A4:8 G#4:8 A4:8 B4:8~ | B4:1~ | B4:4 B4:4 B4:8 C5:8 D5:8 E5:8~ | E5:2 E4:8 F#4:8 G4:8 A4:8~ |
    A4:2 A4:8 B4:8 C5:8 D5:8~ | D5:2 A4:8 B4:8 A4:8 G4:8~ | G4:4 F#4:4 E4:8 D4:8 E4:8 F#4:8~ | F#4:2 E4:8 D4:8 E4:8 F#4:8~ |
    F#4:2 B4:8 D5:8 B4:8 G4:8~ | G4:1 | B4:4 B4:4 B4:8 C5:8 D5:8 E5:8~ | E5:2 E4:8 F#4:8 G4:8 A4:8~ |
    A4:2 A4:8 B4:8 C5:8 D5:8~ | D5:2 A4:8 B4:8 A4:8 G4:8~ | G4:4 F#4:4 E4:8 D4:8 E4:8 F#4:8~ | F#4:2 E4:8 D4:8 E4:8 F#4:8~ |
    F#4:2 B4:8 D5:8 B4:8 G4:8~ | G4:1~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | F7 Faug | Bbmaj7 F7 |
    Bbmaj7 Ab9 | G7 Dm | G7 | C9 Gm7 |
    C9 Gm7 | C9 Gm7 | C9 | F7 |
    F7 F#dim7 | Gm7 D7 | Gm7 Db7 | C7 Gm7 |
    C7 | Cm7 | F7 Faug | Bbmaj7 Faug |
    Bbmaj7 Ab9 | G7 Dm | G7 | C9 Gm7 |
    C9 Gm7 | C9 Gm7 | Edim7 | Cm Eb |
    Cdim7 F7 | Bb F#dim7 | Gm Edim7 | F7 Bdim7 |
    F7 Dm | Bb Db7 | Edim7 | Cm Eb |
    Cdim7 F7 | Bb F#dim7 | Gm Edim7 | F7 Bdim7 |
    F7 Dm | Bb Db7 | Bbmaj7`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 43 },
  ],
};
