import type { SongSource } from "../core/notation";

/**
 * « Makin' Whoopee » (Walter Donaldson, 1928), en fa écrit (la♭ réel) : le refrain, puis ses dernières mesures. Contrôle : docs/sources.md.
 */
export const whoopee: SongSource = {
  id: "whoopee",
  title: "Makin' Whoopee",
  credit: "Walter Donaldson, 1928",
  level: "Facile",
  mood: "Swing malicieux",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 102,
  beats: 4,
  beatUnit: 4,
  swing: 0.64,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 C4:8 D4:8 C4:8 | A4:2~ A4:8 C4:8 D4:8 C4:8 | Bb4:2~ Bb4:8 C4:8 D4:8 C4:8 |
    C5:2~ C5:8 F4:8 G4:8 F4:8 | C5:2~ C5:8 Bb4:8 C5:8 Bb4:8 | A4:4 A4:4~ A4:8 C4:8 D4:8 C4:8 | Ab4:4 Ab4:4~ Ab4:8 F#4:8 G4:8 G#4:8 |
    A4:4 F4:2.~ | F4:2 r:8 C4:8 D4:8 C4:8 | A4:2~ A4:8 C4:8 D4:8 C4:8 | Bb4:2~ Bb4:8 C4:8 D4:8 C4:8 |
    C5:2~ C5:8 F4:8 G4:8 F4:8 | C5:2~ C5:8 Bb4:8 C5:8 Bb4:8 | A4:4 A4:4~ A4:8 C4:8 D4:8 C4:8 | Ab4:4 Ab4:4~ Ab4:8 F#4:8 G4:8 G#4:8 |
    A4:4 F4:2.~ | F4:2 r:2 | C5:8 Eb5:4 C5:8 Eb5:4 C5:4 | Bb4:4 Bb4:2. |
    Bb4:8 Db5:4 Bb4:8 Db5:4 Bb4:4 | A4:1 | C5:8 Eb5:4 C5:8 Eb5:4 C5:4 | Bb4:4 Bb4:2. |
    Bb4:8 Db5:4 Bb4:8 Db5:4 Bb4:4 | A4:2~ A4:8 C4:8 D4:8 C4:8 | A4:2~ A4:8 C4:8 D4:8 C4:8 | Bb4:2~ Bb4:8 C4:8 D4:8 C4:8 |
    C5:2~ C5:8 F4:8 G4:8 F4:8 | C5:2~ C5:8 Bb4:8 C5:8 Bb4:8 | A4:4 A4:4~ A4:8 C4:8 D4:8 C4:8 | Ab4:4 Ab4:4~ Ab4:8 F#4:8 G4:8 G#4:8 |
    A4:4 F4:2.~ | F4:2 r:8 F#4:8 G4:8 G#4:8 | A4:4 F4:2.~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 Adim7 | Bbm7 Eb7 |
    Ebm7 Ab7 | Dbmaj7 F#7 | Abmaj7 Fm7 | E7 Eb7 |
    Ab6 Fm7 | Bbm7 Eb7 | Abmaj7 Adim7 | Bbm7 Eb7 |
    Ebm7 Ab7 | Dbmaj7 F#7 | Abmaj7 Fm7 | E7 Eb7 |
    Ab6 | Ab6 | Cm7b5 F7 | Bbm7 |
    Dbm7 F#7 | Abmaj7 | Cm7b5 F7 | Bbm |
    Dbm7 F#7 | Cm7 Eb7 | Abmaj7 Adim7 | Bbm7 Eb7 |
    Ebm7 Ab7 | Dbmaj7 F#7 | Abmaj7 Fm7 | E7 Eb7 |
    Ab6 Fm7 | Bbm7 Eb7 | Ab E7 | Ab6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Dernier thème", from: 27, to: 36 },
  ],
};
