import type { SongSource } from "../core/notation";

/**
 * « S'posin' » (Paul Denniker, 1929), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const sposin: SongSource = {
  id: "sposin",
  title: "S'posin'",
  credit: "Paul Denniker, 1929",
  level: "Facile",
  mood: "Swing taquin",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | C4:4 D4:4 F4:4 G4:4 | A4:4 A4:4 C5:4 C5:4 |
    G4:1~ | G4:2. r:4 | C4:4 D4:4 F4:4 G4:4 | A4:4 A4:4 D5:4 D5:4 |
    G4:1~ | G4:1 | C4:4 D4:4 F4:4 G4:4 | A4:4 A4:4 C5:4 C5:4 |
    D5:2 A4:2~ | A4:4 D4:4 F4:4 A4:4 | D5:2 A4:2~ | A4:2 A4:4 D5:4 |
    A4:2 G4:2~ | G4:1 | C4:4 D4:4 F4:4 G4:4 | A4:4 A4:4 C5:4 C5:4 |
    G4:1~ | G4:2. r:4 | C4:4 D4:4 F4:4 G4:4 | A4:4 A4:4 D5:4 D5:4 |
    G4:1~ | G4:2. G4:4 | F4:4 F4:4 C5:4 C5:4 | B4:4 B4:4 Bb4:4 Bb4:4 |
    A4:4 A4:4 E5:4 E5:4 | F5:4 D5:2. | C4:4 D4:4 F4:4 G4:4 | A4:4 Bb4:4 G4:4 A4:4 |
    F4:1~ | F4:2. r:4 | F4:4 F4:4 C5:4 C5:4 | B4:4 B4:4 Bb4:4 Bb4:4 |
    A4:4 A4:4 E5:4 E5:4 | F5:4 D5:2. | C4:4 D4:4 F4:4 G4:4 | A4:4 Bb4:4 G4:4 A4:4 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Ab6 | Abmaj7 Ab6 |
    Bbm7 | Eb9 | Ab Ab6 | Abmaj7 Fm7 |
    Bbm7 Eb9 | Bbm7 Eb7 | Ab | Ab Cm |
    Fm Fm7 | Fm7 Fm6 | Bb9 | Bb9 |
    Bbm7 Eb7 | Bbm7 Eb7 | Ab Ab6 | Abmaj7 Ab6 |
    Bbm7 | Eb9 | Ab Ab6 | Abmaj7 Fm7 |
    Bbm7 Eb9 | C7 | Fm Ab7 | Abdim7 Dbm6/Ab |
    Ab C7/G | Fm7 Bb7 | Ab/Eb Fm | Bbm7 Eb7 |
    Ab Db7 | Ab | Fm Ab7 | Abdim7 Dbm6/Ab |
    Ab C7/G | Fm7 Bb7 | Ab/Eb Fm | Bbm7 Eb7 |
    Ab Db7 | Ab`,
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
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
