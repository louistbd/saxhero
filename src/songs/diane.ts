import type { SongSource } from "../core/notation";

/**
 * « Diane » (Erno Rapee et Lew Pollack, 1927), en fa écrit (la♭ réel), en valse : le refrain, puis sa seconde moitié.
 * Contrôle : docs/sources.md.
 */
export const diane: SongSource = {
  id: "diane",
  title: "Diane",
  credit: "Erno Rapee et Lew Pollack, 1927",
  level: "Facile",
  mood: "Valse sentimentale",
  preview: { from: 5, to: 20 },
  reed: "2",
  bpm: 132,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:2. | r:2. | r:2. | r:4 C4:4 D4:4 |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | D5:2.~ | D5:4 F5:4. D5:8 |
    A4:2.~ | A4:4 C5:4. E4:8 | D4:2.~ | D4:4 C4:4 D4:4 |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | F5:2.~ | F5:4 E5:4. D5:8 |
    E5:2.~ | E5:4 B4:4 C#5:4 | A4:2. | C5:4 C4:4 D4:4 |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | D5:2.~ | D5:4 F5:4. D5:8 |
    A4:2.~ | A4:4 C5:4. E4:8 | D4:2.~ | D4:4 C4:4 D4:4 |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | F5:2.~ | F5:4 A5:4. B4:8 |
    D5:2.~ | D5:4 D5:4. C5:8 | F5:2.~ | F5:2. |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | D5:2.~ | D5:4 F5:4. D5:8 |
    A4:2.~ | A4:4 C5:4. E4:8 | D4:2.~ | D4:4 C4:4 D4:4 |
    E4:4 F4:4 F#4:4 | G4:4 D5:4. C5:8 | F5:2.~ | F5:4 A5:4. B4:8 |
    D5:2.~ | D5:4 D5:4. C5:8 | F5:2.~ | F5:2.`,
  chords: `Ab | Fm7 | Bbm7 | Eb7 |
    Eb7 | Eb7 | Ab | Ab Fm |
    Bbm | Eb7 | Ab | Ab |
    Eb7 | Eb7 | Fm | Fm |
    C | C G | C | Eb7 |
    Eb7 | Eb7 | Ab | Ab Fm |
    Bbm | Eb7 | Ab | Ab |
    Eb7 | Eb7 | Fm | Bb7 |
    Ab | Ab Eb7 | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab Fm |
    Bbm | Eb7 | Ab | Ab |
    Eb7 | Eb7 | Fm | Bb7 |
    Ab | Ab Eb7 | Ab | Ab`,
  arrangement: `light | light | light | light+ |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 3 },
    { name: "Refrain", from: 4, to: 20 },
    { name: "Suite du refrain", from: 21, to: 36 },
    { name: "Dernière phrase", from: 37, to: 52 },
  ],
};
