import type { SongSource } from "../core/notation";

/**
 * « St. Louis Blues » (W. C. Handy, 1914), en sol écrit (si♭ réel) : le blues deux fois, la partie en mineur, puis le
 * dernier blues. Contrôle : docs/sources.md.
 */
export const stlouis: SongSource = {
  id: "stlouis",
  title: "St. Louis Blues",
  credit: "W. C. Handy, 1914",
  level: "Moyen",
  mood: "Blues et habanera",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 134,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | B4:8 D5:8 B4:8 G4:8~ G4:2 | r:8 D#4:8 E4:8 G4:8 Bb4:4. A4:8 |
    G4:1~ | G4:2. r:4 | r:8 E4:8 G4:8 A4:8~ A4:2 | r:8 E4:8 G4:8 A4:8 Bb4:4. A4:8 |
    G4:1~ | G4:2 r:2 | F#4:8 A4:8 F#4:8 D4:8~ D4:2 | r:4 Bb4:8 Bb4:8 Bb4:4. A4:8 |
    G4:1~ | G4:2 r:2 | B4:8 D5:8 B4:8 G4:8~ G4:8 G4:4. | r:8 D#4:8 E4:8 G4:8 Bb4:4. A4:8 |
    G4:1~ | G4:4 r:4 r:2 | r:8 E4:8 G4:8 A4:8~ A4:8 A4:4. | r:8 D#4:8 E4:8 G4:8 Bb4:4. A4:8 |
    G4:1~ | G4:2 r:2 | F#4:8 A4:8 F#4:8 D4:8~ D4:2 | r:4 Bb4:8 Bb4:8 Bb4:4. A4:8 |
    G4:1~ | G4:2 r:8 D5:8 D5:8 D5:8 | D5:8 D5:8 D5:2. | r:8 C5:8 C5:8 C#5:8 D5:8 A#4:4. |
    A4:1~ | A4:2~ A4:8 C5:4 C5:8 | C5:8 C5:8~ C5:2. | r:4 C5:8 C#5:8 D5:8 A4:4. |
    G4:1~ | G4:2 r:4 D5:8 D5:8 | D5:8 D5:8~ D5:2. | r:8 C5:8 C5:8 C#5:8 D5:8 A#4:4. |
    A4:1~ | A4:2 r:4 C5:8 C5:8 | C5:8 C5:4 C5:8~ C5:2 | r:4 C5:8 C#5:8 D5:4 A4:4 |
    G4:2 A4:2 | D5:2. A#4:8 B4:8 | G4:4 A#4:8 B4:8 G4:4 A#4:8 B4:8 | G4:4 A#4:8 B4:8 G4:8 A#4:8 B4:8 G4:8~ |
    G4:1~ | G4:2. A#4:8 B4:8 | A4:4 G4:8 E4:8 G4:4 A4:8 Bb4:8 | A4:4 G4:8 E4:8 G4:8 A#4:8 B4:8 G4:8~ |
    G4:1~ | G4:2. A#4:8 B4:8 | D5:4 A#4:8 B4:8 D4:8 A#4:8 B4:8 C4:8~ | C4:8 A#4:8 B4:8 D4:8~ D4:8 A#4:8 B4:8 G4:8~ |
    G4:1~ | G4:1`,
  chords: `Bb Bb7 | F7 | Bb7 | Eb |
    Bb | Bb7 | Eb | Eb |
    Bb | Bb | F7 | Faug |
    Bb | Bb | Bb7 | Eb |
    Bb | Bb7 | Eb | Eb |
    Bb | Bb | F7 | Faug |
    Bb | Bb | Bbm | Ebm |
    F7 | F7 | F7 | F7 |
    Bbm | Bbm | Bbm | Ebm7 |
    F7 | F7 | F7 | F7 |
    Bbm C7/G | F7 | Bb Bb6 | Bb Bb6 |
    Bb Bb6 | Bb Bb6 | Eb | Eb |
    Bb Bb6 | Bb Eb/Bb | Bb/F | F7 |
    Bb | Bb6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    break+ | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Blues", from: 3, to: 14 },
    { name: "Blues encore", from: 15, to: 25 },
    { name: "Partie mineure", from: 26, to: 42 },
    { name: "Dernier blues", from: 43, to: 54 },
  ],
};
