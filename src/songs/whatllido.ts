import type { SongSource } from "../core/notation";

/**
 * « What'll I Do » (Irving Berlin, 1924), en do écrit (mi♭ réel), en valse : le refrain, puis sa seconde moitié.
 * Contrôle : docs/sources.md.
 */
export const whatllido: SongSource = {
  id: "whatllido",
  title: "What'll I Do",
  credit: "Irving Berlin, 1924",
  level: "Facile",
  mood: "Valse esseulée",
  preview: { from: 5, to: 20 },
  reed: "2",
  bpm: 108,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:2. | r:2. | r:2. | r:2 C4:8t D4:8t E4:8t |
    G4:2~ G4:8 C4:8 | Ab4:2~ Ab4:8 C4:8 | G4:2~ G4:8 A4:8 | F4:2~ F4:8 G4:8 |
    E4:2~ E4:8 F4:8 | D4:2 C4:8t D4:8t E4:8t | C4:2.~ | C4:4 r:4 C4:8t D4:8t E4:8t |
    G4:2~ G4:8 C4:8 | Ab4:2~ Ab4:8 C4:8 | G4:2~ G4:8 A4:8 | F4:2~ F4:8 G4:8 |
    E4:2~ E4:8 F4:8 | D4:2 C4:8t D4:8t E4:8t | C4:2.~ | C4:4 r:4 F4:8t G4:8t A4:8t |
    C5:2~ C5:8 A4:8 | D5:2~ D5:8 A4:8 | C5:2~ C5:8 A4:8 | D5:2~ D5:8 C5:8 |
    G4:2~ G4:8 E4:8 | A4:2~ A4:8 E4:8 | D4:2.~ | D4:2 C4:8t D4:8t E4:8t |
    G4:2~ G4:8 C4:8 | Ab4:2~ Ab4:8 C4:8 | G4:2~ G4:8 A4:8 | F4:2~ F4:8 G4:8 |
    E4:2~ E4:8 F4:8 | D4:2 D4:8t E4:8t D4:8t | C4:2.~ | C4:2. |
    C5:2~ C5:8 A4:8 | D5:2~ D5:8 A4:8 | C5:2~ C5:8 A4:8 | D5:2~ D5:8 C5:8 |
    G4:2~ G4:8 E4:8 | A4:2~ A4:8 E4:8 | D4:2.~ | D4:2 C4:8t D4:8t E4:8t |
    G4:2~ G4:8 C4:8 | Ab4:2~ Ab4:8 C4:8 | G4:2~ G4:8 A4:8 | F4:2~ F4:8 G4:8 |
    E4:2~ E4:8 F4:8 | D4:2 D4:8t E4:8t D4:8t | C4:2.~ | C4:2.`,
  chords: `Eb | Cm7 | Fm7 | Bb7 |
    Eb | Abm6 | Eb/G Eb7 | Fm7b5 |
    Eb/Bb | Bb7 | Eb | Bb7 |
    Eb | Abm6 | Eb/G Eb7 | Fm7b5 |
    Eb/Bb | Bb7 | Eb | Eb |
    Ab | Fm | Ab | Abm6 |
    Eb/G | C7 | F7 | Bb7 |
    Eb | Abm6 | Eb/G Eb7 | Fm7b5 |
    Eb/Bb | Bb7 | Eb | Eb6 |
    Ab | Fm | Ab | Abm6 |
    Eb/G | C7 | F7 | Bb7 |
    Eb | Abm6 | Eb/G Eb7 | Fm7b5 |
    Eb/Bb | Bb7 | Eb | Eb6`,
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
