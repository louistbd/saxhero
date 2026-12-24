import type { SongSource } from "../core/notation";

/**
 * « I've Found a New Baby » (Jack Palmer et Spencer Williams, 1926), en ré mineur écrit (fa mineur réel), façon
 * Nouvelle-Orléans : le refrain, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const newbaby: SongSource = {
  id: "newbaby",
  title: "I've Found a New Baby",
  credit: "Jack Palmer et Spencer Williams, 1926",
  level: "Moyen",
  mood: "Dixieland en mineur",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:4 G#4:8 A4:4 G#4:8 A4:4 | F4:4. D4:8~ D4:2 | r:4 G#4:8 A4:4 G#4:8 A4:4 |
    F4:1 | r:4 C#5:8 D5:4 C#5:8 D5:4 | A4:4 A4:4 A4:2 | r:4 A4:8 C5:4 A4:8 G4:4 |
    F4:1 | r:4 G#4:8 A4:4 G#4:8 A4:4 | F4:4. D4:8~ D4:2 | r:4 G#4:8 A4:4 G#4:8 A4:4 |
    F4:1 | r:4 C#5:8 D5:4 C#5:8 D5:4 | A4:4 A4:4 A4:2 | r:4 A4:8 C5:4 A4:8 G4:4 |
    F4:1 | r:1 | r:4 C#5:8 C5:8 C#5:4 B4:8 C#5:8 | B4:4 A4:8 B4:8 A4:4 A4:8 G4:8 |
    F4:8 G4:4 A4:8~ A4:2 | r:1 | r:4 B4:8 Bb4:8 B4:4 A4:8 B4:8 | A4:4 G4:8 A4:8 G4:4 G4:8 F4:8 |
    E4:8 F4:4 G4:8~ G4:2 | r:4 G#4:8 A4:4 G#4:8 A4:4 | F4:4. D4:8~ D4:2 | r:4 G#4:8 A4:4 G#4:8 A4:4 |
    F4:1 | r:4 C#5:8 D5:4 C#5:8 D5:4 | A4:4 A4:4 A4:2 | r:4 A4:8 C5:4 A4:8 G4:4 |
    F4:1 | r:4 G#4:8 A4:4 G#4:8 A4:4 | F4:4. D4:8~ D4:2 | r:4 G#4:8 A4:4 G#4:8 A4:4 |
    F4:1 | r:4 C#5:8 D5:4 C#5:8 D5:4 | A4:4 A4:4 A4:2 | r:4 A4:8 C5:4 A4:8 G4:4 |
    F4:1~ | F4:1`,
  chords: `Fm | Bbm7 C7 | Fm | C7 |
    Fm | F7 | Bb7 | Eb7 |
    Ab | C7 | Fm | C7 |
    Fm | F7 | Bb7 | Eb7 |
    Ab | Ab | C7 | C7 |
    Fm | Fm | Bb7 | Bb7 |
    Eb7 | C7 | Fm | C7 |
    Fm | F7 | Bb7 | Eb7 |
    Ab | C7 | Fm | C7 |
    Fm | F7 | Bb7 | Eb7 |
    Ab | C7`,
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
