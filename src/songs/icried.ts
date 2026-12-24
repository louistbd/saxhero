import type { SongSource } from "../core/notation";

/**
 * « I Cried for You » (Gus Arnheim et Abe Lyman, 1923), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const icried: SongSource = {
  id: "icried",
  title: "I Cried for You",
  credit: "Gus Arnheim et Abe Lyman, 1923",
  level: "Facile",
  mood: "Swing séché de ses larmes",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:2 E5:2~ | E5:2 D5:2 |
    D4:1~ | D4:2 E4:4 F4:4 | C5:2 A4:4 G4:4 | C5:4 A4:2 G4:4 |
    D4:1~ | D4:1 | E4:2 F4:2 | G4:2 A4:4 Bb4:4 |
    C5:1 | E4:1 | C4:2 E4:2 | G4:2 Bb4:2 |
    D5:1 | C5:1 | A4:2 E5:2~ | E5:2 D5:2 |
    D4:1~ | D4:2 E4:4 F4:4 | C5:2 C5:2 | C5:2 Bb4:2 |
    A4:1~ | A4:2 G#4:4 A4:4 | D5:2 D5:2 | D5:2 D5:4 C#5:4 |
    D5:4 C#5:4 D5:4 D5:4 | D5:4 A4:2 G#4:4 | A4:2 A4:2 | A4:2 A4:4 G#4:4 |
    A4:4 G#4:4 A4:4 A4:4~ | A4:4 D4:2. | F4:1~ | F4:2. r:4 |
    D5:4 C#5:4 D5:4 D5:4 | D5:4 A4:2 G#4:4 | A4:2 A4:2 | A4:2 A4:4 G#4:4 |
    A4:4 G#4:4 A4:4 A4:4~ | A4:4 D4:2. | F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 | Cm7 F7 |
    Bb7 | Fm7 Bb7 | Bbm7 Eb7 | Bbm7 Eb9 |
    Ab6 Ebaug | Ab6 | Abmaj7 | Cm7 F7 |
    Bbm7 | Eb7 | Eb7 | Eb7 |
    Bdim7 | Eb7/Bb Eb7 | Abmaj7 | Cm7 F7 |
    Bb7 | Bb7 | Bbm7 | Eb7 Gm7b5 |
    C7 | C7 | F7 | F7 |
    F7 | F7 | Bb9 | Bb9 |
    Bb9 | Eb7 | Ab Db9 | Ab |
    F7 | F7 | Bb9 | Bb9 |
    Bb9 | Eb7 | Ab Db9 | Ab`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 36 },
    { name: "Dernière phrase", from: 37, to: 44 },
  ],
};
