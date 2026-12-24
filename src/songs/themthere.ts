import type { SongSource } from "../core/notation";

/**
 * « Them There Eyes » (Maceo Pinkard, Doris Tauber et William Tracey, 1930), en do écrit (mi♭ réel), en swing : le
 * refrain, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const themthere: SongSource = {
  id: "themthere",
  title: "Them There Eyes",
  credit: "Maceo Pinkard, Doris Tauber et William Tracey, 1930",
  level: "Moyen",
  mood: "Swing aux yeux doux",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 |
    A4:2 A4:2 | A4:1 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 |
    A4:2 A4:2 | A4:1 | r:4 A4:4 G4:4 F4:4 | r:4 A4:4 G4:4 F4:4 |
    r:4 A4:4 G4:4 E4:4 | C4:1 | r:4 C5:4 B4:4 A4:4 | r:4 C5:4 B4:4 A4:4 |
    B4:8 C5:8 C#5:8 D5:8 D4:8 D4:4 E4:8 | F4:4 C#4:8 E4:8 D4:4 r:4 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:4 |
    A4:2 A4:2 | A4:1 | r:4 C5:4 C5:4 C5:4 | C5:4 A4:4 G4:4 E4:4 |
    D4:1~ | D4:1 | r:4 C5:4 B4:4 A4:4 | r:4 C5:4 B4:4 A4:4 |
    C5:4 E4:8 D#4:8 E4:8 G4:8 A4:8 G4:8 | B4:4 A4:8 B4:8 A4:8 G4:4. | G4:4. E4:8 D4:8 C4:8 D4:8 E4:8 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:8 r:8 |
    A4:1 | B4:1 | C5:1~ | C5:1 |
    r:4 C5:4 B4:4 A4:4 | r:4 C5:4 B4:4 A4:4 | C5:4 E4:8 D#4:8 E4:8 G4:8 A4:8 G4:8 | B4:4 A4:8 B4:8 A4:8 G4:4. |
    G4:4. E4:8 D4:8 C4:8 D4:8 E4:8 | G4:4 E4:8 D4:8 C4:8 D4:8 E4:8 r:8 | A4:1 | B4:1 |
    C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    Eb Bb | Eb | Eb | Eb |
    F7 | F7 | Bb7 | Bb7 |
    Gm7 | Cm | F7 | F7 |
    Bb7 | Bb7 | Eb | Eb |
    Eb Bb | Eb | Eb7 | Eb7 |
    Ab | G7 | Ab | Ab |
    Eb | Eb Bb7 | Bb7 | Bb7 |
    F7 | Bb7 | Eb | Eb |
    Ab | Ab | Eb | Eb Bb7 |
    Bb7 | Bb7 | F7 | Bb7 |
    Eb | Eb`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 36 },
    { name: "Dernière phrase", from: 37, to: 46 },
  ],
};
