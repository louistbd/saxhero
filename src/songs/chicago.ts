import type { SongSource } from "../core/notation";

/**
 * « Chicago » (Fred Fisher, 1922), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const chicago: SongSource = {
  id: "chicago",
  title: "Chicago",
  credit: "Fred Fisher, 1922",
  level: "Difficile",
  mood: "Swing de grande ville",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 146,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. F5:4 | E5:4. D5:8~ D5:4 F5:4 | E5:4. D5:8~ D5:4 A4:4 |
    Bb4:8 A4:8 G4:8 C5:8~ C5:4 r:4 | Bb4:8 A4:8 G4:8 C5:8~ C5:4 Bb4:4 | Bb4:4. G4:8~ G4:4 Bb4:4 | A4:4. G4:8~ G4:4 E4:4 |
    F4:8 E4:8 D4:8 F4:8~ F4:4 r:4 | r:8 A4:4. A4:8 G4:4. | F4:8 G4:8 A4:8 Bb4:8 C5:8 D5:4 C5:8 | E5:4 C5:8 D5:8~ D5:8 C5:8 E5:4 |
    A4:4. G4:8~ G4:4 D5:4 | A4:4. G4:8~ G4:4. A4:8 | Bb4:4 C5:4 A4:8 G4:4. | Bb4:8 C5:4 Bb4:8 A4:4 G4:4 |
    C5:2 r:2 | r:2 r:4 F5:4 | E5:4. D5:8~ D5:4 F5:4 | E5:4. D5:8~ D5:4 A4:4 |
    Bb4:8 A4:8 G4:8 C5:8~ C5:4 r:4 | Bb4:8 A4:8 G4:8 C5:8~ C5:4 Bb4:4 | Bb4:4. G4:8~ G4:4 Bb4:4 | A4:4 A4:4 G4:4 A4:4 |
    F4:1 | F#4:1 | A4:8 G4:4 A4:8 G4:4 A4:8 G4:8~ | G4:8 A4:8 G4:4 G4:4 r:4 |
    D5:8 C5:4 D5:8 C5:4 D5:8 C5:8~ | C5:8 D5:8 C5:4 C5:4 F5:8 F5:8 | E5:4. D5:8~ D5:4. F5:8 | E5:4 E5:4 D5:4 E5:4 |
    F5:1~ | F5:2 r:2 | A4:8 G4:4 A4:8 G4:4 A4:8 G4:8~ | G4:8 A4:8 G4:4 G4:4 r:4 |
    D5:8 C5:4 D5:8 C5:4 D5:8 C5:8~ | C5:8 D5:8 C5:4 C5:4 F5:8 F5:8 | E5:4. D5:8~ D5:4. F5:8 | E5:4 E5:4 D5:4 E5:4 |
    F5:1~ | F5:2 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab Bdim7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Bbm7 | Eb7 |
    Ab | Ab Eb7 | Ab | Ab |
    Bb7 | Bb7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Ab/C Bdim7 | Bbm7 Eb7 | Ab | Ab Bdim7 |
    Bbm7 Eb7 | Bbm7 Eb7 | Gm7b5 | C7 |
    Fm | F7 | Bbm | Dbm |
    Ab | Ab Bdim7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Ab Abdim7 | Bbm7 Eb7 | Bbm | Dbm |
    Ab | Ab Bdim7 | Bbm7 Eb7 | Bbm7 Eb7 |
    Ab Abdim7 | Ab`,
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
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
