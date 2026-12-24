import type { SongSource } from "../core/notation";

/**
 * « Fascinating Rhythm » (George Gershwin, 1924), en fa écrit (la♭ réel), en hard bop : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const fascinating: SongSource = {
  id: "fascinating",
  title: "Fascinating Rhythm",
  credit: "George Gershwin, 1924",
  level: "Difficile",
  mood: "Swing à contretemps",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:8 Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 | Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 Bb4:8 |
    A4:8 G4:8 C5:8 C5:8 r:8 G4:8 Bb4:8 A4:8 | G4:4 C4:2. | C5:8 Eb5:8 D5:8 C5:8 F5:8 F5:8 r:8 C5:8 | Eb5:8 D5:8 C5:8 F5:8 F5:8 r:8 C5:8 Eb5:8 |
    D5:8 C5:8 F5:8 F5:8 r:8 C5:8 Eb5:8 D5:8 | C5:4 F4:2. | r:4 F4:4 Bb4:4 C5:4 | D5:4 C5:8 E5:8~ E5:8 C5:8 D5:4 |
    A4:1 | C5:8 A4:8 A4:8 A4:8 C5:8 A4:8 A4:8 A4:8 | r:4 F4:4 A4:4 C5:4 | F5:4 E5:8 G5:8~ G5:8 D5:8 E5:4 |
    C5:1 | r:4 D5:4 Bb4:4 A4:4 | G4:8 Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 | Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 Bb4:8 |
    A4:8 G4:8 C5:8 C5:8 r:8 G4:8 Bb4:8 A4:8 | G4:4 C4:2. | C5:8 Eb5:8 D5:8 C5:8 F5:8 F5:8 r:8 C5:8 | Eb5:8 D5:8 C5:8 F5:8 F5:8 r:8 C5:8 Eb5:8 |
    D5:8 C5:8 F5:8 F5:8 r:8 C5:8 Eb5:8 D5:8 | C5:4 F4:2. | r:4 F4:4 Bb4:4 C5:4 | D5:4 D5:8 E5:8~ E5:8 D5:8 E5:4 |
    r:4 F5:4 G5:8 E5:4. | D5:1 | G4:8 Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 | Bb4:8 A4:8 G4:8 D5:8~ D5:8 F5:8 A4:4 |
    F4:1~ | F4:2. r:4 | r:4 F4:4 Bb4:4 C5:4 | D5:4 D5:8 E5:8~ E5:8 D5:8 E5:4 |
    r:4 F5:4 G5:8 E5:4. | D5:1 | G4:8 Bb4:8 A4:8 G4:8 C5:8 C5:8 r:8 G4:8 | Bb4:8 A4:8 G4:8 D5:8~ D5:8 F5:8 A4:4 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ebm7 Ab7 | Ebm7 Ab7 |
    Ebm7 Ab7 | Ebm7 Db9 | Db Cdim7 | Bbm7 Eb7 |
    Ab | Gm7 C7 | Fm | Fm7 Bb7 |
    Eb7 | Cm7b5 F7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ebm7 Ab7 | Ebm7 Ab7 |
    Ebm7 Ab7 | Ebm7 D9 | Db Cdim7 | Bbm7 C7 |
    Fm7 | Bb9 | Bbm7 Eb7 | Bbm7 Eb13 |
    Ab | Ab | Db Cdim7 | Bbm7 C7 |
    Fm7 | Bb9 | Bbm7 Eb7 | Bbm7 Eb13 |
    Ab | Ab`,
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
