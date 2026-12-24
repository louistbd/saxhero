import type { SongSource } from "../core/notation";

/**
 * « China Boy » (Dick Winfree et Phil Boutelje, 1922), en fa écrit (la♭ réel), à la manouche : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const chinaboy: SongSource = {
  id: "chinaboy",
  title: "China Boy",
  credit: "Dick Winfree et Phil Boutelje, 1922",
  level: "Facile",
  mood: "Manouche au long souffle",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 168,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:2. C5:4 | A4:2. C5:4 |
    A4:1~ | A4:1 | A4:2. C5:4 | A4:2. G#4:4 |
    A4:1~ | A4:1 | F4:2. A4:4 | F4:2. A4:4 |
    F4:1~ | F4:1 | F4:2. G4:4 | F4:2. G4:4 |
    F4:1 | C5:1 | C5:2. Ab4:4 | Bb4:2. Eb4:4 |
    Ab4:1~ | Ab4:1 | C5:2. Ab4:4 | Bb4:2. Eb4:4 |
    Eb5:1 | C5:1 | A4:2. C5:4 | A4:2. C5:4 |
    D5:1 | F5:1 | A4:2. C5:4 | A4:2. C5:4 |
    F5:1~ | F5:2. r:4 | A4:2. C5:4 | A4:2. C5:4 |
    D5:1 | F5:1 | A4:2. C5:4 | A4:2. C5:4 |
    F5:1~ | F5:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Ebaug | Ab Ebaug |
    Ab | Ab | Ab Ebaug | Ab E7 |
    Ab | Fm7 | Bb9 | Bb9 |
    Bb7 | Bb7 | Dbm | Dbm |
    Ab | Eb7 | B | F#7 |
    B | B | B | F#7 |
    B | Eb7 | Ab Ebaug | Ab Ebaug |
    Bb7 | Dbm | Ab | Bb9 Eb7 |
    Ab | Ab | Ab Ebaug | Ab Ebaug |
    Bb7 | Dbm | Ab | Bb9 Eb7 |
    Ab | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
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
