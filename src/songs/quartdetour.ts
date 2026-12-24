import type { SongSource } from "../core/notation";

/**
 * « Quart de tour » : blues be-bop original en fa réel (ré écrit), plus simple que « Zigzag » : le thème, deux tours de solo
 * écrits, le thème.
 */
export const quartdetour: SongSource = {
  id: "quartdetour",
  title: "Quart de tour",
  credit: "Composition originale",
  level: "Difficile",
  mood: "Blues be-bop",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 F#4:8 A4:8 C5:4 A4:4 | B4:8 D5:8 r:4 r:8 B4:8 G4:4 |
    A4:4 F4:8 F#4:8 D4:2 | r:4 A4:8 B4:8 C5:4 D5:4 | r:4 B4:8 D5:8 F5:4 D5:4 | E5:8 D5:8 r:4 r:8 D5:8 B4:4 |
    A4:4 F4:8 F#4:8 D4:2 | r:4 D#4:8 F#4:8 A4:4 B4:4 | G4:8 B4:8 D5:4 C#5:8 B4:8 G4:4 | A4:4 C#5:8 E5:8 D5:8 B4:8 G4:4 |
    F#4:8 A4:8 D5:4 C5:4 A4:4 | B4:4 G4:4 A4:2 | F#4:8 A4:8 C5:8 A4:8 D5:4 A4:4 | B4:8 D5:8 F5:8 D5:8 B4:4 G4:4 |
    A4:8 C5:8 E5:8 D5:8 C5:4 A4:4 | F#4:8 G4:8 A4:8 C5:8 D5:4 r:4 | r:8 B4:8 D5:8 F5:8 E5:4 D5:4 | B4:8 D5:8 F5:8 D5:8 B4:4 G#4:4 |
    A4:8 F#4:8 D4:8 F#4:8 A4:4 D5:4 | D#5:8 B4:8 A4:8 F#4:8 D#4:4 F#4:4 | G4:8 B4:8 D5:8 F#5:8 E5:4 D5:4 | C#5:8 E5:8 C#5:8 A4:8 G4:4 E4:4 |
    F#4:8 A4:8 D5:8 A4:8 B4:8 D#5:8 B4:8 A4:8 | G4:4 E4:8 G4:8 A4:2 | D5:4 r:8 A4:8 C5:8 A4:8 F#4:4 | D5:4 r:8 B4:8 D5:8 B4:8 G4:4 |
    F#5:4 E5:8 D5:8 C5:8 A4:8 F#4:4 | r:8 D4:8 F#4:8 A4:8 C5:4 A4:4 | B4:8 C5:8 D5:8 F5:8 G5:4 F5:4 | E5:8 D5:8 B4:8 G#4:8 F4:4 D4:4 |
    r:8 F#4:8 A4:8 C5:8 D5:4 C5:4 | B4:8 A4:8 F#4:8 D#4:8 C5:4 B4:4 | E4:8 G4:8 B4:8 D5:8 F#5:4 E5:4 | r:8 E5:8 C#5:8 A4:8 Bb4:4 G4:4 |
    A4:4 F#4:8 D4:8 D#4:8 F#4:8 A4:8 B4:8 | G4:4 B4:4 A4:4 C#5:4 | r:4 F#4:8 A4:8 C5:4 A4:4 | B4:8 D5:8 r:4 r:8 B4:8 G4:4 |
    A4:4 F4:8 F#4:8 D4:2 | r:4 A4:8 B4:8 C5:4 D5:4 | r:4 B4:8 D5:8 F5:4 D5:4 | E5:8 D5:8 r:4 r:8 D5:8 B4:4 |
    A4:4 F4:8 F#4:8 D4:2 | r:4 D#4:8 F#4:8 A4:4 B4:4 | G4:8 B4:8 D5:4 C#5:8 B4:8 G4:4 | A4:4 C#5:8 E5:8 D5:8 B4:8 G4:4 |
    F#4:8 A4:8 D5:4 C5:4 A4:4 | B4:4 G4:4 A4:2 | D4:2 D5:4 r:4`,
  chords: `F7 | Gm7 C7 | F7 | Bb7 |
    F7 | F7 | Bb7 | Bdim7 |
    F7 | D7 | Gm7 | C7 |
    F7 D7 | Gm7 C7 | F7 | Bb7 |
    F7 | F7 | Bb7 | Bdim7 |
    F7 | D7 | Gm7 | C7 |
    F7 D7 | Gm7 C7 | F7 | Bb7 |
    F7 | F7 | Bb7 | Bdim7 |
    F7 | D7 | Gm7 | C7 |
    F7 D7 | Gm7 C7 | F7 | Bb7 |
    F7 | F7 | Bb7 | Bdim7 |
    F7 | D7 | Gm7 | C7 |
    F7 D7 | Gm7 C7 | F6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 14 },
    { name: "Premier solo", from: 15, to: 26 },
    { name: "Second solo", from: 27, to: 38 },
    { name: "Dernier thème", from: 39, to: 51 },
  ],
};
