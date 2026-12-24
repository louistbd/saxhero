import type { SongSource } from "../core/notation";

/**
 * « Trois portes » : thème original qui passe par trois tonalités à une tierce majeure l'une de l'autre (si♭, fa♯ et ré
 * réels) : le thème, un solo écrit, le thème.
 */
export const troisportes: SongSource = {
  id: "troisportes",
  title: "Trois portes",
  credit: "Composition originale",
  level: "Difficile",
  mood: "Jazz qui voyage",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | D5:2 B4:4 A4:4 | G4:4. A4:8 B4:2 |
    C5:4 Ab4:4 F4:4 D4:4 | G4:2. r:4 | Bb4:2 G4:4 F4:4 | E4:4. F#4:8 G#4:4 A#4:4 |
    D#5:2. C#5:4 | C5:4 A4:4 F#4:2 | D5:2 E5:4 D5:4 | B4:4. A4:8 G4:2 |
    Ab4:4 C5:4 Eb5:4 D5:4 | Bb4:2. r:4 | G4:2 Bb4:4 C5:4 | C#5:4. B4:8 A#4:4 G#4:4 |
    F#4:2. D#4:4 | E4:4 F#4:4 A4:2 | r:8 D4:8 G4:8 A4:8 B4:8 D5:8 F#5:4 | E5:8 D5:8 B4:8 A4:8 G4:4 B4:4 |
    Ab4:8 C5:8 Eb5:8 F5:8 D5:8 Bb4:8 Ab4:4 | G4:8 Bb4:8 D5:8 F5:8 Eb5:4 Bb4:4 | C5:8 Bb4:8 G4:8 F4:8 Eb4:2 | E4:8 G#4:8 B4:8 C#5:8 A#4:8 F#4:8 E4:4 |
    D#4:8 F#4:8 A#4:8 C#5:8 B4:4 F#4:4 | A4:8 C5:8 E5:8 C5:8 D5:8 C5:8 A4:8 F#4:8 | B4:4 D5:8 B4:8 G4:4 D5:4 | G5:4 F#5:8 D5:8 B4:2 |
    C5:8 Ab4:8 F4:8 Ab4:8 D5:8 F5:8 D5:8 Bb4:8 | Eb5:4 D5:8 Bb4:8 G4:4 Bb4:4 | r:8 G4:8 Bb4:8 C5:8 D5:4 Bb4:4 | B4:8 G#4:8 E4:8 G#4:8 A#4:8 C#5:8 E5:8 C#5:8 |
    D#5:4 B4:8 F#4:8 D#4:4 F#4:4 | E4:8 A4:8 C5:8 E5:8 D5:4 F#4:4 | D5:2 B4:4 A4:4 | G4:4. A4:8 B4:2 |
    C5:4 Ab4:4 F4:4 D4:4 | G4:2. r:4 | Bb4:2 G4:4 F4:4 | E4:4. F#4:8 G#4:4 A#4:4 |
    D#5:2. C#5:4 | C5:4 A4:4 F#4:2 | D5:2 E5:4 D5:4 | B4:4. A4:8 G4:2 |
    Ab4:4 C5:4 Eb5:4 D5:4 | Bb4:2. r:4 | G4:2 Bb4:4 C5:4 | C#5:4. B4:8 A#4:4 G#4:4 |
    F#4:2. D#4:4 | E4:4 F#4:4 A4:2 | G4:2 D5:4 r:4`,
  chords: `Bbmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Abm7 Db7 | F#maj7 | F#maj7 | Em7 A7 |
    Dmaj7 | Cm7 F7 | Bbmaj7`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Solo", from: 19, to: 34 },
    { name: "Dernier thème", from: 35, to: 51 },
  ],
};
