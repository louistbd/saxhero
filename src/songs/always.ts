import type { SongSource } from "../core/notation";

/**
 * « Always » (Irving Berlin, 1925), en fa écrit (la♭ réel), en valse : le refrain, puis sa seconde moitié. Contrôle :
 * docs/sources.md.
 */
export const always: SongSource = {
  id: "always",
  title: "Always",
  credit: "Irving Berlin, 1925",
  level: "Facile",
  mood: "Valse fidèle",
  preview: { from: 5, to: 20 },
  reed: "2",
  bpm: 138,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:2. | r:2. | r:2. | r:2. |
    C4:4. D4:8 F4:8 G4:8 | A4:2. | C5:4 A4:2~ | A4:2. |
    C4:4. D4:8 E4:8 F4:8 | G4:2. | A4:4 F4:2~ | F4:2. |
    C4:4. D4:8 F4:8 G4:8 | A4:2. | E4:4. F#4:8 A4:8 B4:8 | C#5:2. |
    E4:4. F#4:8 G#4:8 B4:8 | D5:2. | C#5:4 A4:2 | A4:4 G4:2 |
    C4:4. D4:8 F4:8 G4:8 | A4:2. | C5:4 A4:2~ | A4:2. |
    D4:4. E4:8 F#4:8 A4:8 | D5:2. | Eb5:4 D5:2~ | D5:2. |
    Bb4:4. A4:8 G4:8 A4:8 | Bb4:2. | A4:4. G4:8 F4:8 G4:8 | A4:2. |
    G4:4. F4:8 E4:8 F4:8 | G4:2 C4:4 | A4:4 F4:2~ | F4:4 r:4 r:4 |
    C4:4. D4:8 F4:8 G4:8 | A4:2. | C5:4 A4:2~ | A4:2. |
    D4:4. E4:8 F#4:8 A4:8 | D5:2. | Eb5:4 D5:2~ | D5:2. |
    Bb4:4. A4:8 G4:8 A4:8 | Bb4:2. | A4:4. G4:8 F4:8 G4:8 | A4:2. |
    G4:4. F4:8 E4:8 F4:8 | G4:2 C4:4 | A4:4 F4:2~ | F4:2 r:4`,
  chords: `Ab | Fm7 | Bbm7 | Eb7 |
    Ab | Ab | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    Ab | Ab Ab7 | C | C |
    G7 | G7 | C | Eb7 |
    Ab | Ab | Ab7 | Ab7/Gb |
    F7 | F7 | Ebm Bbm | Bbm |
    Bbm | Dbm | Ab | Bb9 |
    Eb7 | Eb7 | Ab | Eb7 |
    Ab | Ab | Ab7 | Ab7/Gb |
    F7 | F7 | Ebm Bbm | Bbm |
    Bbm | Dbm | Ab | Bb9 |
    Eb7 | Eb7 | Ab | Ab`,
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
    { name: "Introduction", from: 1, to: 4 },
    { name: "Refrain", from: 5, to: 20 },
    { name: "Suite du refrain", from: 21, to: 36 },
    { name: "Dernière phrase", from: 37, to: 52 },
  ],
};
