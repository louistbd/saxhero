import type { SongSource } from "../core/notation";

/**
 * « Can't Help Lovin' Dat Man » (Jerome Kern, 1927), en ré écrit (fa réel), en soul : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const lovindatman: SongSource = {
  id: "lovindatman",
  title: "Can't Help Lovin' Dat Man",
  credit: "Jerome Kern, 1927",
  level: "Facile",
  mood: "Soul amoureuse",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 88,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: 2,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:8 A4:8 A4:8 D5:8~ D5:4 D5:4 | D5:8 A4:8 A4:8 A4:8~ A4:2 |
    F#4:8 F#4:8 F#4:8 B4:8~ B4:4 B4:4 | B4:8 E4:8 E4:8 E4:8~ E4:2 | A4:2 D4:2 | Bb3:8 D4:8 D4:8 F4:8~ F4:4 E4:4 |
    D4:1 | r:1 | A4:8 A4:8 A4:8 D5:8~ D5:4 D5:4 | D5:8 A4:8 A4:8 A4:8~ A4:2 |
    F#4:8 F#4:8 F#4:8 B4:8~ B4:4 B4:4 | B4:8 E4:8 E4:8 E4:8~ E4:2 | A4:2 D4:2 | Bb3:8 D4:8 D4:8 F4:8~ F4:4 E4:4 |
    D4:1 | r:1 | E4:4 E4:4 E4:4 E4:8 F4:8~ | F4:1 |
    F#4:4 F#4:4 F#4:4 F#4:8 G#4:8~ | G#4:1 | A4:4 A4:4 A4:4 A4:4 | B4:4 B4:4 B4:4 B4:4 |
    E5:2~ E5:8 D5:8 C#5:8 B4:8 | A4:1 | A4:8 A4:8 A4:8 D5:8~ D5:4 D5:4 | D5:8 A4:8 A4:8 A4:8~ A4:2 |
    F#4:8 F#4:8 F#4:8 B4:8~ B4:4 B4:4 | B4:8 E4:8 E4:8 E4:8~ E4:2 | A4:2 D5:2 | F5:8 D5:8 E5:8 F5:8~ F5:4 E5:4 |
    D5:1~ | D5:2. r:4`,
  chords: `F Dm7 | Gm7 C7 | Fmaj7 Dm7 | Gm7 C7 |
    Fmaj7 F7 | Bb6 Eb9 | Am7 Dm7 | Db7 C7 |
    Fmaj7 Abdim7 | Gm7 Caug | Fmaj7 Dm7 | Gm7 C7 |
    Fmaj7 F7 | Bb6 Eb9 | Am7 Dm7 | Db7 C7 |
    Fmaj7 Gm7 | Cm7 F7 | Bb6 | Bdim7 |
    Fmaj7 | G7 | Am7 Abmaj7 | Gm7 G9 |
    Gm7/C | C7 | Fmaj7 Dm7 | Gm7 C7 |
    Fmaj7 F7 | Bb6 Eb9 | Am7 Dm7 | Db7 C7 |
    Fmaj7 Ab9 | Dbmaj7 F#maj7`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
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
  ],
};
