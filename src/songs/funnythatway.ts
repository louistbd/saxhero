import type { SongSource } from "../core/notation";

/**
 * « She's Funny That Way » (Neil Moret, 1928), en fa écrit (la♭ réel), en ballade : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const funnythatway: SongSource = {
  id: "funnythatway",
  title: "She's Funny That Way",
  credit: "Neil Moret, 1928",
  level: "Moyen",
  mood: "Ballade attendrie",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. C5:4 | D5:8 E5:8 D5:8 E5:8~ E5:4 E5:4 | D5:8 E5:8 D5:8 E5:8~ E5:2 |
    D5:8 E5:8 D5:8 E5:8~ E5:8 D5:8 E5:4 | C5:8 D5:8 C5:8 D5:8~ D5:2 | G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | G4:8 A4:8 G4:8 A4:8~ A4:2 |
    r:4 F4:4 A4:8 F4:8 A4:4 | C5:2. C5:4 | D5:8 E5:8 D5:8 E5:8~ E5:4 E5:4 | D5:8 E5:8 D5:8 E5:8~ E5:2 |
    D5:8 E5:8 D5:8 E5:8~ E5:8 D5:8 E5:4 | C5:8 D5:8 C5:8 D5:8~ D5:2 | G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | G4:8 A4:8 G4:8 A4:8~ A4:2 |
    r:4 F4:4 A4:8 F4:8 A4:4 | F4:1 | F4:4. G4:8 A4:4. Bb4:8 | C5:4. Db5:8 Eb5:4. E5:8 |
    F5:2 C5:8 Bb4:4. | A4:1 | F4:4. G4:8 A4:4. Bb4:8 | C5:4. D5:8 E5:4. F5:8 |
    G5:2 E5:8 D5:4. | C5:2. C5:4 | D5:8 E5:8 D5:8 E5:8~ E5:4 E5:4 | D5:8 E5:8 D5:8 E5:8~ E5:2 |
    D5:8 E5:8 D5:8 E5:8~ E5:8 D5:8 E5:4 | C5:8 D5:8 C5:8 D5:8~ D5:2 | G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | G4:8 A4:8 G4:8 A4:8~ A4:2 |
    r:4 F4:4 G4:8 F4:8 G4:4 | F4:2 r:4 C5:4 | D5:8 E5:8 D5:8 E5:8~ E5:4 E5:4 | D5:8 E5:8 D5:8 E5:8~ E5:2 |
    D5:8 E5:8 D5:8 E5:8~ E5:8 D5:8 E5:4 | C5:8 D5:8 C5:8 D5:8~ D5:2 | G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | G4:8 A4:8 G4:8 A4:8~ A4:2 |
    r:4 F5:4 G5:8 F5:8 G5:4 | F5:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Eb7 | Ab Eb7 |
    Ab Eb7 | Cm7b5 F7 | Db | Dbm |
    Ab Bb9 | Bbm7 Eb7 | Ab Eb7 | Ab Eb7 |
    Ab Eb7 | Cm7b5 F7 | Db | Dbm |
    Ab Eb7 | Ab | Dbm | Dbm |
    Ab Eb7 | Ab | Dbm | Ab Fm |
    Fm7 Bb7 | Bbm7 Eb7 | Ab Eb7 | Ab Eb7 |
    Ab Eb7 | Cm7b5 F7 | Db | Dbm |
    Ab Eb7 | Ab Eb7 | Ab Eb7 | Ab Eb7 |
    Ab Eb7 | Cm7b5 F7 | Db | Dbm |
    Ab Eb9 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
