import type { SongSource } from "../core/notation";

/**
 * « Alexander's Ragtime Band » (Irving Berlin, 1911), en fa écrit (la♭ réel), façon Nouvelle-Orléans : le refrain, puis
 * sa dernière phrase. Contrôle : docs/sources.md.
 */
export const alexander: SongSource = {
  id: "alexander",
  title: "Alexander's Ragtime Band",
  credit: "Irving Berlin, 1911",
  level: "Difficile",
  mood: "Ragtime de fanfare",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 G#4:8 A4:8 G#4:8 | A4:2 G#4:4 A4:8 G#4:8 | A4:2. A4:8 G#4:8 |
    A4:4 G4:4 E4:4 C4:4 | F4:2 C#5:4 D5:8 C#5:8 | D5:2 C#5:4 D5:8 C#5:8 | D5:2. D5:8 C#5:8 |
    D5:4 Bb4:4 F4:4 Bb4:4 | D5:2. A4:8 Bb4:8 | C5:8 C5:8 D5:8 A4:8 C5:4 D5:8 A4:8 | C5:8 C5:8 D5:8 A4:8 C5:4 r:4 |
    F4:4 A4:8 C4:8 F4:4 A4:8 C4:8 | F4:8 F4:8 A4:8 C4:8 F4:4 r:4 | G4:4 G4:2 A4:4 | B4:4 G4:4 A4:4 B4:4 |
    C5:1 | Bb4:8 A4:8 G4:4 r:8 G#4:8 A4:8 G#4:8 | A4:2 G#4:4 A4:8 G#4:8 | A4:2. A4:8 G#4:8 |
    A4:4 G4:4 E4:4 C4:4 | F4:2 C#5:4 D5:8 C#5:8 | D5:2 C#5:4 D5:8 C#5:8 | D5:2. D5:8 C#5:8 |
    D5:4 Bb4:4 F4:4 Bb4:4 | D5:2 A4:4 Bb4:8 Bb4:8 | C5:4 C5:4 C5:4 A4:4 | G4:4 F4:4 A4:4 G4:4 |
    F4:2 F5:2 | D5:4 F5:4 B4:4 C5:8 B4:8 | C5:2 B4:4 C5:8 B4:8 | C5:2 D5:4 C#5:4 |
    D5:4 C5:4 A4:4 G4:4 | F4:2 r:2 | C5:4 C5:4 C5:4 A4:4 | G4:4 F4:4 A4:4 G4:4 |
    F4:2 F5:2 | D5:4 F5:4 B4:4 C5:8 B4:8 | C5:2 B4:4 C5:8 B4:8 | C5:2 D5:4 C#5:4 |
    D5:4 C5:4 A4:4 G4:4 | F4:4 r:4 F5:4 r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab |
    Eb7 | Ab | Db | Db |
    Db | Db | Ab | Ab |
    Ab | Ab | Eb | Bb7 |
    Eb | Eb7 | Ab | Ab |
    Eb7 | Ab | Db | Db |
    Db | Db | Ab | Ab7 |
    Db | Ab7 | Ab | Ab |
    Eb7 | Ab | Ab | Ab7 |
    Db | Ab7 | Ab | Ab |
    Eb7 | Ab`,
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
