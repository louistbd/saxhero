import type { SongSource } from "../core/notation";

/**
 * « Fine and Dandy » (Kay Swift, 1930), en fa écrit (la♭ réel), en hard bop : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const fineanddandy: SongSource = {
  id: "fineanddandy",
  title: "Fine and Dandy",
  credit: "Kay Swift, 1930",
  level: "Facile",
  mood: "Hard bop pimpant",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E4:2 D4:4 F4:4~ | F4:1 |
    F4:2 D4:4 A4:4~ | A4:4 A4:2. | E4:2 D4:4 F4:4~ | F4:4 F4:2 D4:4 |
    A4:2 F4:4 C5:4~ | C5:1 | C5:2 B4:4 D5:4~ | D5:4 C5:4 A4:4 F4:4 |
    D4:2 D4:4 D4:4~ | D4:2 r:2 | Bb4:2 A4:4 C5:4~ | C5:4 Bb4:4 G4:4 Eb4:4 |
    C4:2 C4:4 C4:4~ | C4:2 r:2 | E4:2 D4:4 F4:4~ | F4:1 |
    F4:2 D4:4 A4:4~ | A4:4 A4:2. | E4:2 D4:4 F4:4~ | F4:4 F4:2 D4:4 |
    A4:2 F4:4 C5:4~ | C5:1 | C5:2 G4:4 D5:4~ | D5:4 D5:2 A4:4 |
    C5:2 G4:4 Bb4:4~ | Bb4:4 Bb4:2 F4:4 | A4:4 F4:4 A4:4 F4:4 | A4:4 A4:2. |
    F4:2 r:2 | r:1 | C5:2 G4:4 D5:4~ | D5:4 D5:2 A4:4 |
    C5:2 G4:4 Bb4:4~ | Bb4:4 Bb4:2 F4:4 | A4:4 F4:4 A4:4 F4:4 | A4:4 A4:2. |
    F4:1~ | F4:2 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Bdim7 |
    Bbm7 Eb7 | Eb7 | Ab | Bdim7 |
    Bbm7 Eb7 | Eb7 | Ab7 | Ab7 |
    Db7 | Db7 | F#7 | F#7 |
    B7 | Eb7 | Ab | Bdim7 |
    Bbm7 Eb7 | Eb7 | Ab | Bdim7 |
    Bbm7 Eb7 | Eb7 | Ebm7 Ab7 | Ab7 |
    Db Dbm | Dbm | Ab Fm | Bb7 Eb7 |
    Ab F# | B Eb7 | Ebm7 Ab7 | Ab7 |
    Db Dbm | Dbm | Ab Fm | Bb7 Eb7 |
    Ab Db7 | Ab`,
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
