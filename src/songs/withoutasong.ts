import type { SongSource } from "../core/notation";

/**
 * « Without a Song » (Vincent Youmans, 1929), en fa écrit (la♭ réel), en bossa : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const withoutasong: SongSource = {
  id: "withoutasong",
  title: "Without a Song",
  credit: "Vincent Youmans, 1929",
  level: "Moyen",
  mood: "Bossa qui chante",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 C5:8 D5:8 E5:8 | E5:2~ E5:8 C5:8 C5:8 A4:8 | A4:8 F4:8 F4:4 r:8 A4:8 A4:8 C5:8 |
    C5:2~ C5:8 A4:8 A4:8 F4:8 | F4:8 D4:8 D4:4 r:8 F4:8 F4:8 A4:8 | A4:2~ A4:8 F4:8 F4:8 D4:8 | D4:8 C4:8 C4:4 r:8 D4:8 D4:8 F4:8 |
    F4:1~ | F4:4 r:4 r:8 C5:8 C5:8 E5:8 | E5:2~ E5:8 C5:8 C5:8 A4:8 | A4:8 F4:8 F4:4 r:8 A4:8 A4:8 C5:8 |
    C5:2~ C5:8 A4:8 A4:8 F4:8 | F4:8 D4:8 D4:4 r:8 F4:8 F4:8 A4:8 | A4:2~ A4:8 F4:8 F4:8 D4:8 | D4:8 C4:8 C4:4 r:8 D4:8 D4:8 F4:8 |
    F4:1~ | F4:8 r:8 F4:4 G4:4 A4:4 | Bb4:4 A4:8 G4:8 A4:4 Bb4:4 | C5:4 Bb4:8 A4:8 Bb4:4 C5:4 |
    D5:4 C5:8 Bb4:8 C5:2~ | C5:2. r:4 | C5:4 B4:8 A4:8 B4:4 C5:4 | D5:4 C5:8 B4:8 C5:4 D5:4 |
    E5:4 F5:8 D5:8 G5:2~ | G5:2 r:8 C5:8 C5:8 E5:8 | E5:2~ E5:8 C5:8 C5:8 A4:8 | A4:8 F4:8 F4:4 r:8 A4:8 A4:8 C5:8 |
    C5:2~ C5:8 A4:8 A4:8 F4:8 | F4:8 D4:8 D4:4 r:8 F4:8 F4:8 A4:8 | A4:2~ A4:8 F4:8 F4:8 D4:8 | D4:8 C4:8 C4:4 r:8 D4:8 D4:8 F4:8 |
    F4:2~ F4:8 A4:8 A4:8 C5:8 | C5:2~ C5:8 A4:8 A4:8 F4:8 | F4:8 D4:8 D4:4~ D4:8 F4:8 F4:8 A4:8 | A4:2~ A4:8 F4:8 A4:8 D5:8 |
    D5:8 C5:8 C5:4~ C5:8 D5:8 D5:8 F5:8 | F5:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 | Db/Ab |
    Abmaj7 | Db6 Db | Ab/Eb | Eb7 |
    Ab | Bbm7 Ebaug | Abmaj7 | Db/Ab |
    Abmaj7 | Db6 Db | Db | Eb7 |
    Ab Ab6 | Ab6 Ab7 | Db | Ab7 |
    Db Ab | Eb7 Bb9 | Cm Cm7/Bb | F7/A Bb9 |
    Eb7 Eb9 | Abmaj7 Ebaug | Abmaj7 | Db/Ab Bbm7 |
    Abmaj7 | Db6 Db | Abmaj7 | Eb7 |
    Ab Abmaj7 | Ab9 Abaug | Db6 Bb9 | Ab/Eb |
    Eb7 Eb9 | Ab6`,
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
