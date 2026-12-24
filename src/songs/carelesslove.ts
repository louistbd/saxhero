import type { SongSource } from "../core/notation";

/**
 * « Careless Love » (Air traditionnel américain, imprimé en 1911), en fa écrit (la♭ réel), en soul : l'air, joué deux
 * fois. Contrôle : docs/sources.md.
 */
export const carelesslove: SongSource = {
  id: "carelesslove",
  title: "Careless Love",
  credit: "Air traditionnel américain, imprimé en 1911",
  level: "Facile",
  mood: "Soul au bord de l'eau",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 92,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: -1,
  style: "soul",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:2. F4:4 | E4:4 C4:4 E4:4 G4:4 |
    F4:1 | r:4 C5:4 B4:4 Bb4:4 | A4:2. Bb4:4 | C5:4 C5:4 D5:4 C5:4 |
    G4:1 | r:4 E4:4 F4:4 G4:4 | A4:2. Bb4:4 | C5:2 C#5:2 |
    D5:2 Bb4:2 | F4:2. G4:4 | A4:2. F4:4 | E4:4 C4:4 E4:4 G4:4 |
    F4:1 | r:4 D5:4 C5:4 Bb4:4 | A4:2. F4:4 | E4:4 C4:8 C4:8 E4:4 G4:4 |
    F4:1 | r:4 C4:4 F4:4 G4:4 | A4:2. Bb4:4 | C5:4 C5:4 D5:4 C5:4 |
    G4:1 | r:4 C4:4 F4:4 G4:4 | A4:2. Bb4:4 | C5:2 C#5:2 |
    D5:2 Bb4:2 | F4:2. G4:4 | A4:2. F4:4 | E4:4 C4:4 E4:4 G4:4 |
    F4:2 E5:2 | F5:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Eb7 |
    Ab | Ab | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    Db | Db | Ab | Eb7 |
    Ab | Ab Eb7 | Ab | Eb7 |
    Ab | Ab Eb7 | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    Db | Db | Ab | Eb7 |
    Ab | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
  ],
};
