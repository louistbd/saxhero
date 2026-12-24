import type { SongSource } from "../core/notation";

/**
 * « Time on My Hands » (Vincent Youmans, 1930), en fa écrit (la♭ réel), en bossa : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const timeonmyhands: SongSource = {
  id: "timeonmyhands",
  title: "Time on My Hands",
  credit: "Vincent Youmans, 1930",
  level: "Facile",
  mood: "Bossa sans montre",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:4t F4:4t D4:4t E4:2~ | E4:2. r:4 |
    E4:4t F4:4t D4:4t E4:2~ | E4:2. r:4 | D4:4t E4:4t C4:4t D4:2~ | D4:2 F4:2 |
    A4:1~ | A4:2. r:4 | E4:4t F4:4t D4:4t E4:2~ | E4:2. r:4 |
    E4:4t F4:4t D4:4t E4:2~ | E4:2. r:4 | D4:4t E4:4t C4:4t D4:2~ | D4:2 F4:2 |
    A4:1~ | A4:2. r:4 | Bb4:4t C5:4t A4:4t Bb4:2~ | Bb4:2 C5:2 |
    C#5:4 E5:4 D5:4 C5:4~ | C5:2 A4:2 | G4:4t A4:4t F4:4t G4:2~ | G4:2 E4:2 |
    D4:1~ | D4:4 C5:4 G#4:4 A4:4 | E4:4t F4:4t D4:4t E4:2~ | E4:2 F4:2 |
    Bb4:4t C5:4t A4:4t Bb4:2~ | Bb4:2 C5:2 | C#5:4t E5:4t D5:4t A4:2 | A4:2 A4:2 |
    F4:1~ | F4:2. r:4 | E4:4t F4:4t D4:4t E4:2~ | E4:2 F4:2 |
    Bb4:4t C5:4t A4:4t Bb4:2~ | Bb4:2 C5:2 | C#5:4t E5:4t D5:4t A4:2 | A4:2 A4:2 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Abmaj7 | Abmaj7 |
    G7 | G7 | Bbm7 | Bbm7 Dbm6 |
    Bbm7 | Eb7 | Ab Abmaj7 | Abmaj7 |
    G7 | G7 | Bbm7 | Bbm7 Db7 |
    C7 | Caug C7 | Faug | Faug F7 |
    Bb9 Bbm7 | Bbm7 Eb9 | Ab Fm7 | Bb7 |
    Bbm7 | Eb9 Eb7 | Ab Abmaj7 | Abmaj7 Ab |
    Faug | Faug F7 | Bb9 | Bbm7 Eb7 |
    Ab Db9 | Abmaj7 | Ab Abmaj7 | Abmaj7 Ab |
    Faug | Faug F7 | Bb9 | Bbm7 Eb7 |
    Ab Db9 | Abmaj7`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
