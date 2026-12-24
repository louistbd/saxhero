import type { SongSource } from "../core/notation";

/**
 * Spiritual traditionnel, en fa écrit (la♭ réel) : cinq notes seulement, fa sol la si♭ do, sans octave.
 * Le premier couplet donne la mélodie simple, le second la varie un peu. Contrôle : docs/sources.md.
 */
export const saints: SongSource = {
  id: "saints",
  title: "When the Saints Go Marching In",
  credit: "Traditionnel",
  level: "Facile",
  mood: "Fanfare de La Nouvelle-Orléans",
  preview: { from: 5, to: 12 },
  reed: "2",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 2 / 3,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:1 | r:4 F4:4 A4:4 Bb4:4 | C5:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 A4:2 | G4:1 |
    r:4 A4:4 A4:4 G4:4 | F4:2. F4:4 | A4:2 C5:4 C5:4 | C5:4 Bb4:2.~ |
    Bb4:4 r:4 A4:4 Bb4:4 | C5:2 A4:2 | F4:2 G4:2 | F4:1 |
    r:4 F4:4 A4:4 Bb4:4 | C5:1 | r:4 F4:8 G4:8 A4:4 Bb4:4 | C5:1 |
    F4:4 F4:4 A4:4 Bb4:4 | C5:4 C5:4 A4:2 | F4:4 G4:4 A4:2 | G4:1 |
    r:4 A4:4 A4:4 G4:4 | F4:2. F4:4 | A4:2 C5:4 C5:4 | C5:4 Bb4:2.~ |
    Bb4:4 r:4 A4:4 Bb4:4 | C5:4 Bb4:4 A4:2 | F4:2 G4:2 | F4:1`,
  chords: `Ab | Ab | Bb7 Eb7 | Ab Eb7 |
    Ab | Ab | Ab | Ab | Ab | Ab | Ab | Eb7 | Eb7 | Ab | Ab7 | Db | Db | Ab | Ab Eb7 | Ab |
    Ab | Ab | Ab | Ab | Ab | Ab | Ab | Eb7 | Eb7 | Ab | Ab7 | Db | Db | Ab/Eb F7 | Bb7 Eb7 | Ab`,
  arrangement: `drums | drums+ | shout | break |
    light | light | light | light+ | groove | groove | groove | groove+ |
    groove | groove | groove | groove | groove | groove | groove | groove+ |
    shout | shout | shout | shout | shout | shout | shout | shout+ |
    break | shout | shout | shout | shout | shout | shout+ | end`,
  horns: `r:1 | r:1 | Bb3:4 D4:8 F4:8 Ab4:4 G4:4 | Ab4:4 r:4 r:2 |
    r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 |
    r:1 | r:4 C4:8 Eb4:8 Ab4:4 F4:4 | C4:2 r:2 | r:4 Eb4:8 F4:8 Ab4:4 C4:4 |
    Ab3:2. r:4 | C4:2 Eb4:2 | Eb4:1 | r:4 Db4:8 C4:8 Bb3:4 G3:4 |
    r:1 | C4:2 Bb3:4 Ab3:4 | Gb3:2. r:4 | F3:4 r:4 Ab3:8 Bb3:8 Db4:4 |
    F4:2 r:2 | Eb4:2 A3:2 | D4:2 Db4:2 | C4:4 r:2 C4:4`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Premier couplet", from: 5, to: 20 },
    { name: "Second couplet", from: 21, to: 36 },
  ],
};
