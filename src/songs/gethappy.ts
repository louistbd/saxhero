import type { SongSource } from "../core/notation";

/**
 * « Get Happy » (Harold Arlen, 1930), en fa écrit (la♭ réel), en soul : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const gethappy: SongSource = {
  id: "gethappy",
  title: "Get Happy",
  credit: "Harold Arlen, 1930",
  level: "Moyen",
  mood: "Soul des grands jours",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 124,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 C4:8 F4:8 A4:8 |
    C5:8 C5:4 C5:8 Bb4:4 A4:8 F4:8~ | F4:2~ F4:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 F5:4 F5:8~ |
    F5:8 A4:8 Bb4:8 B4:8 C5:4 A4:8 F4:8~ | F4:2~ F4:8 F4:8 Bb4:8 D5:8 | F5:8 F5:4 F5:8 Eb5:4 D5:8 F5:8~ | F5:8 F5:4.~ F5:8 F4:8 Bb4:8 D5:8 |
    F5:8 F5:4 F5:8 Eb5:4 D5:8 Bb4:8~ | Bb4:2~ Bb4:8 F4:8 Bb4:8 D5:8 | F5:8 F5:4 F5:8 Eb5:4 D5:8 F5:8~ | F5:8 F5:4.~ F5:8 Bb5:4 Bb5:8~ |
    Bb5:8 D5:8 Eb5:8 E5:8 F5:4 D5:8 Bb4:8~ | Bb4:2. C5:4 | F5:4. C5:8~ C5:8 C5:4 C5:8 | Eb5:4. Bb4:8~ Bb4:8 Bb4:4 Bb4:8 |
    D5:4. A4:8~ A4:8 A4:4 A4:8 | C5:2. C5:4 | F5:2 C5:2 | Eb5:4. Bb4:8~ Bb4:2 |
    D5:4 D5:4 A4:8 A4:4 C5:8~ | C5:2 C5:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 C4:8 F4:8 A4:8 |
    C5:8 C5:4 C5:8 Bb4:4 A4:8 F4:8~ | F4:2~ F4:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 F5:4 F5:8~ |
    F5:8 A4:8 Bb4:8 B4:8 C5:4 C5:8 F5:8~ | F5:2 r:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 C4:8 F4:8 A4:8 |
    C5:8 C5:4 C5:8 Bb4:4 A4:8 F4:8~ | F4:2~ F4:8 C4:8 F4:8 A4:8 | C5:8 C5:4 C5:8 Bb4:4 A4:8 C5:8~ | C5:8 C5:4.~ C5:8 F5:4 F5:8~ |
    F5:8 A4:8 Bb4:8 B4:8 C5:4 C5:8 F5:8~ | F5:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab6 Eb7 | Ab6 Eb7 |
    Ab6 Eb7 | Db/Eb Ab | Ab6 Eb7 | Ab6 |
    Ab6 Eb7 | Db Ab | Db6 | Ebm7 Ab7 |
    Db6 Bbaug | Ebm7 Ab7 | Db6 | F#6 Gdim7 |
    Db6/Ab Ab7 | Db6 Eb7 | Ebm7 Ab7 | Dbm6 F#7 |
    Cm7 F7 | Bbm7 Eb7 | Ebm7 Ab7 | Dbm6 F#7 |
    Cm7 F7 | F7 | Ab6 Eb7 | Ab6 Eb7 |
    Ab6 Eb7 | Db/Eb Ab | Ab6 Eb7 | Ab6 Abm |
    Ab Eb13 | Ab Eb7 | Ab6 Eb7 | Ab6 Eb7 |
    Ab6 Eb7 | Db/Eb Ab | Ab6 Eb7 | Ab6 Abm |
    Ab Eb13 | Ab`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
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
