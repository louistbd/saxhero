import type { SongSource } from "../core/notation";

/**
 * « Coquette » (Johnny Green et Carmen Lombardo, 1928), en fa écrit (la♭ réel), à la manouche : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const coquette: SongSource = {
  id: "coquette",
  title: "Coquette",
  credit: "Johnny Green et Carmen Lombardo, 1928",
  level: "Moyen",
  mood: "Manouche coquet",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | F5:4 D5:2. | F5:4t D5:4t F5:4t D5:4 A4:4 |
    C5:4t A4:4t C5:4t A4:2~ | A4:1 | C5:4 A4:2. | C5:4t A4:4t C5:4t A4:4 C4:4 |
    D4:4 A4:2.~ | A4:4 r:4 r:2 | F5:4 D5:2. | F5:4t D5:4t F5:4t D5:4 A4:4 |
    C5:4t A4:4t C5:4t A4:2~ | A4:1 | C5:4 A4:2. | C5:4t A4:4t C5:4t A4:4 C4:4 |
    D4:4 F4:2.~ | F4:1 | F4:4 G4:2. | G4:4t A4:4t C5:4t F5:4 D5:4 |
    C5:4t A4:4t C5:4t A4:4 F4:4 | G4:1 | G4:4 A4:2. | A4:4t B4:4t D5:4t G5:4 E5:4 |
    D5:2 C5:2 | D5:2 C5:2 | F5:4 D5:2. | F5:4t D5:4t F5:4t D5:4 A4:4 |
    C5:4t A4:4t C5:4t A4:2~ | A4:1 | C5:4 A4:2. | C5:4t A4:4t C5:4t A4:4 C4:4 |
    D4:4 F4:2.~ | F4:2. r:4 | F5:4 D5:2. | F5:4t D5:4t F5:4t D5:4 A4:4 |
    C5:4t A4:4t C5:4t A4:2~ | A4:1 | C5:4 A4:2. | C5:4t A4:4t C5:4t A4:4 C4:4 |
    D4:4 F4:2.~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab Adim7 |
    Bbm7 Eb7 | Eb7 | Eb7 | Eb7 Ebaug |
    Ab | Bbm7 Eb7 | Ab | Ab Adim7 |
    Bbm7 Eb7 | Eb7 | Eb7 | Eb7 Ebaug |
    Ab | Ab | Ab7 | Ebm7 Ab7 |
    Db | Db | Bb7 Fm7 | Bb9 Bb7 |
    Bbm7 Eb7 | Ebaug Eb7 | Ab | Ab Adim7 |
    Bbm7 Eb7 | Eb7 | Eb7 | Eb7 Ebaug |
    Ab | Bbm7b5 Ab | Ab | Ab Adim7 |
    Bbm7 Eb7 | Eb7 | Eb7 | Eb7 Ebaug |
    Ab | Bbm7b5 Ab`,
  arrangement: `light | light+ | groove | groove |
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
