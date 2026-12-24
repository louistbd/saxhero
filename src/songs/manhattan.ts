import type { SongSource } from "../core/notation";

/**
 * « Manhattan » (Richard Rodgers, 1925), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const manhattan: SongSource = {
  id: "manhattan",
  title: "Manhattan",
  credit: "Richard Rodgers, 1925",
  level: "Facile",
  mood: "Swing en balade",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 126,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 C5:8 B4:8 C5:8 E5:4 D5:4 | r:8 D4:8 C#4:8 D4:8 A4:4 E4:4 |
    G4:4 G4:4 G4:2~ | G4:4 F4:4 D4:4 F4:4 | C5:4 C5:4 C5:2~ | C5:2 E5:2 |
    C5:1~ | C5:1 | r:8 C5:8 B4:8 C5:8 E5:4 D5:4 | r:8 D4:8 C#4:8 D4:8 A4:4 E4:4 |
    G4:4 G4:4 G4:2~ | G4:4 F4:4 E4:4 F4:4 | E4:4 D4:4 F5:2~ | F5:4 B4:4 G4:4 F4:4 |
    F4:4 E4:4 C5:2 | E4:4 D4:4 Bb4:2 | r:8 C5:8 B4:8 C5:8 E5:4 D5:4 | r:8 D4:8 C#4:8 D4:8 A4:4 E4:4 |
    G4:4 G4:4 G4:2~ | G4:4 F4:4 D4:4 F4:4 | C5:4 C5:4 C5:2~ | C5:2 E5:2 |
    C5:1~ | C5:4 A4:4 G#4:4 A4:4 | Bb4:4 A4:8 Bb4:8 A4:4 G4:4 | Bb4:2. G4:4 |
    A4:4 G4:8 A4:8 G4:4 F4:4 | D5:1 | r:8 C5:8 B4:8 C5:8 E5:4 D5:4 | r:8 D4:8 C#4:8 D4:8 A4:4 A4:4 |
    F4:1~ | F4:2. r:4 | Bb4:4 A4:8 Bb4:8 A4:4 G4:4 | Bb4:2. G4:4 |
    A4:4 G4:8 A4:8 G4:4 F4:4 | D5:1 | r:8 C5:8 B4:8 C5:8 E5:4 D5:4 | r:8 D4:8 C#4:8 D4:8 A4:4 A4:4 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Abmaj7 Db6 | Cm7 Bdim7 | Eb7/Bb Adim7 | Eb7/Bb Ebaug |
    Ab F7 | Bbm7 Eb7 | Ab Bdim7 | Bbm7 Eb7 |
    Abmaj7 | Fm7 | Bb7 | Bb7 |
    Bbm7 Eb7 | Eb7 | Ab F7 | Bbm7 Eb7 |
    Ab Db6 | Cm7 Bdim7 | Eb7/Bb Adim7 | Eb7/Bb Eb7/Db |
    Cm7b5 | F7 | Bbm7 | F#9 |
    Ab Fm7 | Bb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab Db6 | Ab | Bbm7 | F#9 |
    Ab Fm7 | Bb7 | Ab Bdim7 | Bbm7 Eb7 |
    Ab Db6 | Ab`,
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
