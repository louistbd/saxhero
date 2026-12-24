import type { SongSource } from "../core/notation";

/**
 * « When You're Smiling » (Larry Shay, Mark Fisher et Joe Goodwin, 1928), en do écrit (mi♭ réel), en swing : le refrain,
 * puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const smiling: SongSource = {
  id: "smiling",
  title: "When You're Smiling",
  credit: "Larry Shay, Mark Fisher et Joe Goodwin, 1928",
  level: "Facile",
  mood: "Swing tout sourire",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:2 E4:4 G4:4 | C5:4. C5:8~ C5:2~ |
    C5:2 E4:4 G4:4 | B4:4. B4:8~ B4:2~ | B4:2. G4:4 | A4:2 A4:2 |
    A4:2 G4:4. F4:8~ | F4:1~ | F4:4 r:4 F4:4 A4:4 | D5:4. D5:8~ D5:2~ |
    D5:2 F4:4 A4:4 | C5:4. C5:8~ C5:2~ | C5:2. A4:4 | B4:2 B4:2 |
    B4:2 A4:4. G4:8~ | G4:1 | r:4 F#4:4 G4:4 A4:4 | Bb4:2 Bb4:2~ |
    Bb4:2 D5:2 | D5:4 C5:4 B4:4 C5:4~ | C5:4 G#4:4 A4:4 B4:4 | C5:2 C5:2~ |
    C5:2 E5:2 | E5:4 D5:4 C#5:4 D5:4~ | D5:4 r:4 E4:4 G4:4 | C5:4. C5:8~ C5:2~ |
    C5:4 C5:4 B4:4 C5:4 | E5:4. E5:8~ E5:2~ | E5:2 A4:2 | F5:2 F5:2 |
    E5:2 E5:4. C5:8~ | C5:1~ | C5:2 E4:4 G4:4 | C5:4. C5:8~ C5:2~ |
    C5:4 C5:4 B4:4 C5:4 | E5:4. E5:8~ E5:2~ | E5:2 A4:2 | F5:2 F5:2 |
    E5:2 E5:4. C5:8~ | C5:1~ | C5:1`,
  chords: `Eb Cm7 | Fm7 Bb7 | Fm7 Bb7 | Eb |
    Eb | Ebmaj7 | Ebmaj7 | C7 |
    C7 | Fm | Fm | Fm |
    Fm | Fm7 | Fm7 | Bb7 |
    Bbaug | Eb | Eb | Bbm7 |
    Eb9 | Ab | Ab | Cm7 |
    F9 | Fm7 | Bb7 | Eb |
    Eb | C7 | C7 | Fm7 |
    Bb13 | Eb Edim7 | Fm7 Bb7 | Eb |
    Eb | C7 | C7 | Fm7 |
    Bb13 | Eb Edim7 | Fm7 Bb7`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove+ | shout |
    shout | shout | shout | shout |
    shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 35 },
    { name: "Dernière phrase", from: 36, to: 43 },
  ],
};
