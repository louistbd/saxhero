import type { SongSource } from "../core/notation";

/**
 * « Ja-Da » (Bob Carleton, 1918), en fa écrit (la♭ réel), en soul : le refrain, joué deux fois. Contrôle :
 * docs/sources.md.
 */
export const jada: SongSource = {
  id: "jada",
  title: "Ja-Da",
  credit: "Bob Carleton, 1918",
  level: "Facile",
  mood: "Soul de trois syllabes",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 C5:4 A4:4 | F4:2. r:4 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 A4:4 Ab4:4 | G4:2. r:4 | C5:8 C5:8 C5:8 C5:8 B4:8 B4:8 B4:8 B4:8 | Bb4:8 A4:8 Bb4:8 G4:8~ G4:4 r:4 |
    C5:4 C5:4 B4:8 B4:8 B4:8 B4:8 | Bb4:8 A4:8 Bb4:8 G4:8~ G4:8 F4:8 G4:4 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 C5:4 A4:4 | F4:2. r:4 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 C5:4 A4:4 | F4:2. r:4 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 A4:4 Ab4:4 | G4:2. r:4 | C5:8 C5:8 C5:8 C5:8 B4:8 B4:8 B4:8 B4:8 | Bb4:8 A4:8 Bb4:8 G4:8~ G4:4 r:4 |
    C5:4 C5:4 B4:8 B4:8 B4:8 B4:8 | Bb4:8 A4:8 Bb4:8 G4:8~ G4:8 F4:8 G4:4 | A4:8 C5:4.~ C5:4 r:4 | D5:8 A4:4.~ A4:4 r:4 |
    A4:8 G4:8 A4:8 G4:8 C5:4 A4:4 | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Ab7 | F7 |
    Bb9 Eb7 | Ab Eb7 | Ab Ab7 | F7 |
    Bb9 Bb7 | Eb7 | Ab Abdim7 | Eb7 |
    Ab Abdim7 | Eb7 | Ab Ab7 | F7 |
    Bb9 Eb7 | Ab Eb7 | Ab Ab7 | F7 |
    Bb9 Eb7 | Ab Eb7 | Ab Ab7 | F7 |
    Bb9 Bb7 | Eb7 | Ab Abdim7 | Eb7 |
    Ab Abdim7 | Eb7 | Ab Ab7 | F7 |
    Bb9 Eb7 | Ab`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 18 },
    { name: "Second refrain", from: 19, to: 34 },
  ],
};
