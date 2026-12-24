import type { SongSource } from "../core/notation";

/**
 * « You're Driving Me Crazy » (Walter Donaldson, 1930), en fa écrit (la♭ réel), en hard bop : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const drivingcrazy: SongSource = {
  id: "drivingcrazy",
  title: "You're Driving Me Crazy",
  credit: "Walter Donaldson, 1930",
  level: "Moyen",
  mood: "Swing à la folie",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C5:1~ | C5:4 D5:4 D5:8 C5:8 D5:4 |
    D5:2 C5:2~ | C5:2 Bb4:8 A4:8 G4:8 D4:8~ | D4:1~ | D4:2 Bb4:8 A4:8 G4:8 D4:8~ |
    D4:1~ | D4:4 A4:4 Bb4:4 B4:4 | C5:1~ | C5:4 D5:4 D5:8 C5:8 D5:4 |
    D5:2 C5:2~ | C5:2 Bb4:8 A4:8 G4:8 D4:8~ | D4:1 | E4:1 |
    F4:1~ | F4:2. E5:4 | E5:2. E4:8 F4:8 | F#4:8 F#4:4 G4:8 G#4:8 G#4:4 G4:8 |
    F#4:8 F#4:4 G4:8 G#4:8 G4:8 G#4:8 F#4:8~ | F#4:2. E5:4 | E5:2. E4:8 F4:8 | F#4:8 F#4:4 G4:8 G#4:8 G#4:4 E4:8 |
    A4:8 A4:4 G#4:8 A4:8 G4:8 A4:8 C5:8~ | C5:2 C5:2 | C5:1~ | C5:4 D5:4 D5:8 C5:8 D5:4 |
    D5:2 C5:2~ | C5:2 Bb4:8 A4:8 G4:8 D4:8~ | D4:1 | E4:1 |
    F4:1 | r:2 C5:2 | C5:1~ | C5:4 D5:4 D5:8 C5:8 D5:4 |
    D5:2 C5:2~ | C5:2 Bb4:8 A4:8 G4:8 D4:8~ | D4:1 | E4:1 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 | Cm7 F7 |
    Bbm7 Eb7 | Eb7 | Bbm7 | Eb7 |
    Abmaj7 | Bbm7 Bdim7 | Abmaj7 | Cm7 F7 |
    Bbm7 Eb7 | Eb7 | Bbm7 | Eb7 |
    Abmaj7 | Dm7 G7 | C Cm/Eb | Dm7 G7 |
    Cmaj7 | Dm7 G7 | Cmaj7 Cm/Eb | Dm7 G7 |
    C7 F7 | Eb7 Ebaug | Abmaj7 | Cm7 F7 |
    Bbm7 Eb7 | Eb7 | Bbm7 | Eb7 |
    Ab Bdim7 | Eb7 Ebaug | Abmaj7 | Cm7 F7 |
    Bbm7 Eb7 | Eb7 | Bbm7 | Eb7 |
    Abmaj7 E7 | Ab`,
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
