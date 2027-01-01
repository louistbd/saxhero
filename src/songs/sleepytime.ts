import type { SongSource } from "../core/notation";

/**
 * « When It's Sleepy Time Down South » (Leon René, Otis René et Clarence Muse, 1931), en fa écrit (la♭ réel), pont
 * en la, en ballade balancée : le refrain entier. Contrôle : docs/sources.md.
 */
export const sleepytime: SongSource = {
  id: "sleepytime",
  title: "When It's Sleepy Time Down South",
  credit: "Leon René, Otis René et Clarence Muse, 1931",
  level: "Moyen",
  mood: "Le soir tombe sur le Sud",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 100,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:4 A4:4 A4:8 G4:8 F4:8 G4:8 | A4:8 A4:4 A4:8~ A4:2 | E4:8 F4:4 A4:8~ A4:8 C5:8 F5:4 |
    G5:8 G5:4 G5:8~ G5:2 | D5:4 D5:4 D5:8 C5:8 A4:8 C5:8 | A4:8 A4:4 A4:8~ A4:4 G4:4 | F4:8 D4:8 F4:2 F4:4 | F4:1 |
    A4:4 A4:4 A4:8 G4:8 F4:8 G4:8 | A4:8 A4:4 A4:8~ A4:2 | E4:8 F4:4 A4:8~ A4:8 C5:8 F5:4 | G5:8 G5:4 G5:8~ G5:2 |
    D5:4 D5:4 D5:8 C5:8 A4:8 C5:8 | A4:8 A4:4 A4:8~ A4:4 G4:4 | F4:8 D4:8 F4:2 F4:4 | F4:2 E4:2 |
    E4:8 F#4:8 A4:8 C#5:8 E5:8 E5:4 C#5:8 | F#5:8 F#5:4 C#5:8 E5:8 E5:4. | E5:8 E5:4 C#5:8 E5:4 C#5:4 | A4:1 |
    E4:8 F#4:8 A4:8 C#5:8 E5:8 E5:4 C#5:8 | F#5:8 F#5:4 C#5:8 E5:8 E5:4. | E5:8 E5:4 C#5:8 E5:4 C#5:4 | A4:2 C5:2 |
    A4:4 A4:4 A4:8 G4:8 F4:8 G4:8 | A4:8 A4:4 A4:8~ A4:2 | E4:8 F4:4 A4:8~ A4:8 C5:8 F5:4 | G5:8 G5:4 G5:8~ G5:2 |
    D5:4 D5:4 D5:8 C5:8 A4:8 C5:8 | A4:8 A4:4 A4:8~ A4:4 G4:8 F#4:8 | F4:8 D4:8 F4:2 F4:4 | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Db | Dbm |
    Ab Ab Ab Fm7 | Bb7 | Eb9 Ebdim7 Eb9 Eb9 | Bbm/Eb Bbm/Eb Cm/Eb C7 |
    Db Db Db Dbm | Ab | Db | Dbm |
    Ab Ab Ab Fm7 | Bb7 | Eb9 Ebdim7 Eb9 Eb9 | Bbm/Eb Bbm/Eb Cm/Eb C7 |
    Db | Ab G7 | C | C6 Gdim7 |
    G7 | C | C | C6 Gdim7 |
    G7 | C Eb7 | Db | Dbm |
    Ab Ab Ab Fm7 | Bb7 | Eb9 Ebdim7 Eb9 Eb9 | Bbm/Eb Bbm/Eb Cm/Eb C7 |
    Db Db Db Dbm | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première phrase", from: 3, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
  ],
};
