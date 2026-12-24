import type { SongSource } from "../core/notation";

/**
 * « Darktown Strutters' Ball » (Shelton Brooks, 1917), en do écrit (mi♭ réel), en hard bop : le refrain, joué deux fois.
 * Contrôle : docs/sources.md.
 */
export const darktown: SongSource = {
  id: "darktown",
  title: "Darktown Strutters' Ball",
  credit: "Shelton Brooks, 1917",
  level: "Moyen",
  mood: "Hard bop de bal",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. E4:8 D4:8 | C4:4 E4:4 G4:8 G4:8 A4:8 G4:8 | C5:4 A4:4 G4:8 E4:4 E4:8 |
    D4:8 D4:8 F#4:8 A4:8~ A4:8 G#4:8 A4:8 B4:8 | C5:8 B4:4 A4:8~ A4:4 r:4 | r:4 G4:4 A4:4 B4:4 | C5:8 B4:4 A4:8~ A4:8 G4:8 A4:8 B4:8 |
    C5:4 A4:4 C5:4 A4:4 | C5:4 B4:4 A4:8 G4:4 E4:8 | C4:4 E4:4 G4:4 A4:4 | C5:4 A4:4 G4:8 E4:4 E4:8 |
    D4:4 F#4:4 A4:4 B4:8 B4:8 | C5:8 B4:4 A4:8~ A4:4 C5:8 C#5:8 | D5:4 C5:4 D5:8 C5:4 B4:8~ | B4:2 r:4 A4:8 B4:8 |
    C5:4 B4:8 C5:8~ C5:8 G#4:8 B4:4 | A4:2 r:4 G4:4 | A4:4 B4:8 C5:8~ C5:8 E5:4 C5:8 | D5:4 B4:4 A4:8 G4:4 C5:8~ |
    C5:1~ | C5:4 r:2 E4:8 D4:8 | C4:4 E4:4 G4:8 G4:8 A4:8 G4:8 | C5:4 A4:4 G4:8 E4:4 E4:8 |
    D4:8 D4:8 F#4:8 A4:8~ A4:8 G#4:8 A4:8 B4:8 | C5:8 B4:4 A4:8~ A4:4 r:4 | r:4 G4:4 A4:4 B4:4 | C5:8 B4:4 A4:8~ A4:8 G4:8 A4:8 B4:8 |
    C5:4 A4:4 C5:4 A4:4 | C5:4 B4:4 A4:8 G4:4 E4:8 | C4:4 E4:4 G4:4 A4:4 | C5:4 A4:4 G4:8 E4:4 E4:8 |
    D4:4 F#4:4 A4:4 B4:8 B4:8 | C5:8 B4:4 A4:8~ A4:4 C5:8 C#5:8 | D5:4 C5:4 D5:8 C5:4 B4:8~ | B4:2 r:4 A4:8 B4:8 |
    C5:4 B4:8 C5:8~ C5:8 G#4:8 B4:4 | A4:2 r:4 G4:4 | A4:4 B4:8 C5:8~ C5:8 E5:4 C5:8 | D5:4 B4:4 A4:8 G4:4 C5:8~ |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb C7 |
    F7 | F7 | Bb7 | Bb7 |
    Eb Gm | Fm7 Bb7 | Eb | Eb C7 |
    F7 | F7 | Ab | D7 |
    Eb G7 | C7 | F7 | Bb7 |
    Eb | Eb | Eb | Eb C7 |
    F7 | F7 | Bb7 | Bb7 |
    Eb Gm | Fm7 Bb7 | Eb | Eb C7 |
    F7 | F7 | Ab | D7 |
    Eb G7 | C7 | F7 | Bb7 |
    Eb | Eb`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 22 },
    { name: "Second refrain", from: 23, to: 42 },
  ],
};
