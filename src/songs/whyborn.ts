import type { SongSource } from "../core/notation";

/**
 * « Why Was I Born? » (Jerome Kern, 1929), en fa écrit (la♭ réel), en hard bop : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const whyborn: SongSource = {
  id: "whyborn",
  title: "Why Was I Born?",
  credit: "Jerome Kern, 1929",
  level: "Facile",
  mood: "Hard bop inquiet",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 140,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | r:4 F5:4 F5:4 F5:4 | F5:1~ |
    F5:4 C5:4 C5:4 C5:4 | C5:4 D5:2.~ | D5:4 A4:4 A4:4 A4:4 | A4:1~ |
    A4:4 G4:4 G4:4 G4:4 | G4:4 A4:2. | C4:8 D4:8 F4:4 A4:4 C5:4 | D5:4 F5:4 C5:4 D5:4 |
    A4:4 r:4 A4:2~ | A4:4 C5:4 G4:4 A4:4 | F4:4 r:4 F4:2~ | F4:4 G4:4 A4:4 Bb4:4 |
    C5:1~ | C5:2. r:4 | r:4 F5:4 F5:4 F5:4 | F5:1~ |
    F5:4 C5:4 C5:4 C5:4 | C5:4 D5:2.~ | D5:4 A4:4 A4:4 A4:4 | A4:1~ |
    A4:4 G4:4 G4:4 G4:4 | G4:4 A4:2. | C4:8 D4:8 F4:4 A4:4 C5:4 | D5:4 F5:2 D5:4 |
    A5:1~ | A5:1~ | A5:4 F5:4 F5:4 F5:4 | F5:4 F4:2 G4:4 |
    F4:1~ | F4:2~ F4:4 r:4 | C4:8 D4:8 F4:4 A4:4 C5:4 | D5:4 F5:2 D5:4 |
    A5:1~ | A5:1~ | A5:4 F5:4 F5:4 F5:4 | F5:4 F4:2 G4:4 |
    F4:1~ | F4:2~ F4:4 r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Amaj7 | Bdim7 |
    Bbm7 | Eb7 | Abmaj7 | Ebm7 Ab7 |
    Dbmaj7 | F#7 | Abmaj7 | Fm7 |
    Bbm7 | Eb7 | Ebm7 Ab7 | Dbmaj7 F#7 |
    Cm7 F7 | Bbm7 Eb7 | Abmaj7 | Bdim7 |
    Bbm7 | Eb7 | Abmaj7 | Ebm7 Ab7 |
    Dbmaj7 | F#7 | Abmaj7 | Fm7 |
    Bb7 | F#7 | Abmaj7 Bdim7 | Bbm7 Eb7 |
    Abmaj7 | Abmaj7 | Abmaj7 | Fm7 |
    Bb7 | F#7 | Abmaj7 Bdim7 | Bbm7 Eb7 |
    Abmaj7 | Abmaj7`,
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
