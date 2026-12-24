import type { SongSource } from "../core/notation";

/**
 * « Three Little Words » (Harry Ruby, 1930), en do écrit (mi♭ réel) : le refrain, un solo écrit pour le jeu, puis la
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const threewords: SongSource = {
  id: "threewords",
  title: "Three Little Words",
  credit: "Harry Ruby, 1930",
  level: "Difficile",
  mood: "Swing sans détour",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | C5:4 G4:4 A4:4 E4:4~ | E4:1~ |
    E4:4 G4:4 A4:4 G4:4 | Bb4:4 Bb4:4~ Bb4:4 A4:4 | G4:4 E4:4 F4:4 D4:4~ | D4:1~ |
    D4:2 G4:2 | A4:2 B4:2 | C5:4 G4:4 A4:4 E4:4~ | E4:1~ |
    E4:4 G4:4 A4:4 G4:4 | Bb4:4 Bb4:4~ Bb4:4 A4:4 | G4:4 E4:4 F4:4 D4:4~ | D4:1~ |
    D4:2 G4:2 | A4:2 B4:2 | C5:4 A4:4 Bb4:4 G4:4~ | G4:4 A4:4 Bb4:4 C5:4 |
    D5:1 | E4:1 | A4:4 E4:4 F4:4 D4:4~ | D4:4 E4:4 F4:4 G4:4 |
    Ab4:2 A4:2 | C5:2 B4:2 | C5:4 G4:4 A4:4 E4:4~ | E4:1~ |
    E4:4 G4:4 A4:4 G4:4 | Bb4:4 Bb4:4~ Bb4:4 A4:4 | G4:4 E4:4 F4:4 D5:4~ | D5:2 E5:2 |
    C5:1~ | C5:4 r:4 r:2 | r:8 C4:8 E4:8 G4:8 B4:4 G4:4 | A4:8 G4:8 E4:8 D4:8 C4:4 E4:4 |
    r:4 G4:8 B4:8 D5:4 C5:4 | Bb4:8 Gb4:8 Eb4:8 Gb4:8 C5:8 Bb4:8 Ab4:8 Gb4:8 | F4:4 A4:8 C5:8 E5:4 C5:4 | B4:8 D5:8 F5:8 D5:8 B4:4 G4:4 |
    A4:8 F4:8 D4:8 F4:8 A4:4 C5:4 | B4:4 D5:4 F5:8 E5:8 D5:8 B4:8 | C5:4 r:8 G4:8 C5:8 E5:8 G5:4 | E5:4 C5:8 A4:8 G4:4 E4:4 |
    G4:8 A4:8 B4:8 D5:8 E5:4 D5:4 | Db5:8 Bb4:8 Gb4:8 Bb4:8 Ab4:8 C5:8 Eb5:4 | D5:4 C5:8 A4:8 F4:4 D4:4 | r:8 G4:8 B4:8 D5:8 F5:4 D5:4 |
    C5:8 A4:8 F4:8 A4:8 D5:4 C5:4 | B4:8 G4:8 A4:8 B4:8 D5:4 B4:4 | C5:4 G4:4 A4:4 E4:4~ | E4:1~ |
    E4:4 G4:4 A4:4 G4:4 | Bb4:4 Bb4:4~ Bb4:4 A4:4 | G4:4 E4:4 F4:4 D5:4~ | D5:2 E5:2 |
    C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Fm7 | Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Fm7 | Bb7 | Bbm7 | Bbm7 |
    Eb7 | Eb7 | Abmaj7 | Abmaj7 |
    Db7 C7 | B7 Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Eb6 | Eb Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Fm7 | Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Fm7 | Bb7 | Ebmaj7 | Ebmaj7 |
    Ebmaj7 | F#m7 B9 | Fm7 | Bb7 |
    Eb Ab7 | Eb6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
