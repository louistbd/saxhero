import type { SongSource } from "../core/notation";

/**
 * « I'll See You in My Dreams » (Isham Jones, 1924), en fa écrit (la♭ réel), à la manouche : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const seeyoudreams: SongSource = {
  id: "seeyoudreams",
  title: "I'll See You in My Dreams",
  credit: "Isham Jones, 1924",
  level: "Facile",
  mood: "Manouche au clair de lune",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:2 E4:2 | D4:2 F4:2 | G4:2 A4:2 |
    G4:1~ | G4:1 | A4:2 C5:2 | D5:2 E5:2 |
    D5:1~ | D5:1 | D5:2 D4:2 | E4:2 F#4:2 |
    C5:4 A4:4 C5:4 A4:4~ | A4:1 | A4:2 D4:2 | E4:2 F4:2 |
    A4:4 G4:4 A4:4 G4:4~ | G4:1 | D4:2 F4:2 | G4:2 A4:2 |
    G4:1~ | G4:1 | A4:2 C5:2 | D5:2 E5:2 |
    D5:1~ | D5:1 | Eb5:2 D5:2 | C5:2. D4:4 |
    A4:2 G4:2 | F4:2. E4:4 | D4:2 F4:2 | G4:2 A4:2 |
    F4:1~ | F4:1 | Eb5:2 D5:2 | C5:2. D4:4 |
    A4:2 G4:2 | F4:2. E4:4 | D4:2 F4:2 | G4:2 A4:2 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Db | Db |
    Dbm6 | Dbm6 | Ab | Abdim7 |
    Ab6 | Ab6 | F7 | F7 |
    F7 | F7 | Bb7 | Bb7 |
    Eb7 | Eb7 | Db6 | Db6 |
    Dbm6 | Dbm6 | Ab | Abdim7 |
    Ab6 | Ab6 | F7 | F7 |
    Bbm7 F#7 | Fm | Db6 | Dbm6 Eb13 |
    Ab6 | Ab6 | F7 | F7 |
    Bbm7 F#7 | Fm | Db6 | Dbm6 Eb13 |
    Ab6 | Ab6`,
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
