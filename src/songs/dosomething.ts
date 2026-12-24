import type { SongSource } from "../core/notation";

/**
 * « You Do Something to Me » (Cole Porter, 1929), en fa écrit (la♭ réel), à la manouche : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const dosomething: SongSource = {
  id: "dosomething",
  title: "You Do Something to Me",
  credit: "Cole Porter, 1929",
  level: "Facile",
  mood: "Manouche envoûté",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 150,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | F4:1 | E4:1 |
    F4:4 G4:2 E4:4 | D4:1 | D4:4 E4:2 C4:4 | D4:4 F4:4 A4:4 C5:4 |
    C5:1 | E4:1 | Bb4:1 | A4:1 |
    Bb4:4 D5:2 Bb4:4 | A4:1 | G4:4 A4:2 D4:4 | G4:4 A4:4 B4:4 E5:4 |
    D5:1 | C5:2. r:4 | C5:1 | F5:1 |
    E5:2 Bb4:4 C5:4 | D5:1 | C#5:4. G#4:8~ G#4:4 A#4:4 | C5:4. G4:8~ G4:4 A4:4 |
    Bb4:4. F4:8~ F4:4 G4:4 | A4:2. G4:4 | F4:1 | E4:1 |
    F4:4 G4:2 E4:4 | D4:2. D5:4 | C#5:4 D5:2 A4:4 | G4:2 A4:2 |
    F4:1~ | F4:2. r:4 | F4:1 | E4:1 |
    F4:4 G4:2 E4:4 | D4:2. D5:4 | C#5:4 D5:2 A4:4 | G4:2 A4:2 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab6 | G7 |
    Ab6 Abdim7 | Ab6 | Ab6 Abmaj7 | Ab6 Adim7 |
    Bbm7 | Eb7 | Bbm | Adim7 |
    Bbm Dbm6 | F7 | Bb7 Fm7 | Bb7 |
    Bbm7 | Eb7 | Cm7 Ab | Bdim7 |
    Eb7 | F7 | E | Eb Ebdim7 |
    Db Dbm6 | Cm Eb7 | Ab6 | G7 |
    Ab6 Cm7 | F7 | Bb7 | Bbm7 Eb7 |
    Ab F#7 | Ab | Ab6 | G7 |
    Ab6 Cm7 | F7 | Bb7 | Bbm7 Eb7 |
    Ab F#7 | Ab`,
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
