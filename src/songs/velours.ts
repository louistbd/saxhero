import type { SongSource } from "../core/notation";

/**
 * Blues original de 12 mesures écrit pour le jeu, en sol écrit (si♭ réel). Le thème reste dans le médium ;
 * la variation passe l'octave. Le si♭ frotte contre le si bécarre : c'est lui qui fait le blues.
 */
export const velours: SongSource = {
  id: "velours",
  title: "Le Blues du velours bleu",
  credit: "Composition originale, 2026",
  level: "Difficile",
  mood: "Blues de fin de soirée",
  preview: { from: 5, to: 12 },
  reed: "2½",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 2 / 3,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 B4:4 D5:8~ | D5:4 E5:8 D5:8 r:8 Bb4:8 G4:4 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 B4:4 D5:8~ | D5:4 F5:8 D5:8 r:8 B4:8 G4:4 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 C5:4 D5:8~ | D5:4 E5:8 C#5:8 r:8 Bb4:8 G4:4 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 B4:4 D5:8~ | D5:4 B4:8 G#4:8~ G#4:2 |
    r:8 A4:8 C5:8 E5:8 G5:4 E5:4 | F#5:8 D5:8 C5:8 A4:8 Bb4:8 A4:8 F#4:4 |
    G4:4 r:8 B4:8 D5:8 E5:8 D5:4 | C5:8 B4:8 A4:4 r:2 |
    r:8 D5:8 G5:8 A5:8 Bb5:8 B5:4 G5:8~ | G5:4 E5:8 G5:8 r:8 D5:8 Bb4:4 |
    D5:8t E5:8t D5:8t B4:8 G4:8 Bb4:8 B4:4 D5:8~ | D5:4 F5:8 G5:8~ G5:2 |
    r:8 G5:8 Bb5:8 G5:8 E5:8 G5:4 r:8 | C#5:4 E5:8 G5:8 r:8 Bb5:8 G5:4 |
    D5:4 B4:8 D5:8 r:8 Bb4:8 B4:8 G4:8 | r:8 G#4:8 B4:8 D5:8 E5:2 |
    C5:8t D5:8t C5:8t A4:8 C5:8 E5:4 G5:4 | F#5:8 A5:8 G5:8 F#5:8 D5:4 C5:4 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 B4:4 D5:8~ | D5:4 E5:8 D5:8 Bb4:8 G4:8 r:4 |
    r:8 D4:8 G4:8 A4:8 Bb4:8 B4:4 G5:8~ | G5:2. r:4`,
  chords: `Bb7 Eb7 | Bb7 | Cm7 F7 | Bb7 |
    Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Edim7 | Bb7 | G7 | Cm7 | F7 | Bb7 G7 | Cm7 F7 |
    Bb7 | Eb7 | Bb7 | Bb7 | Eb7 | Edim7 | Bb7 | G7 | Cm7 | F7 | Bb7 | Eb7 Edim7 | Bb7 | Bb6`,
  arrangement: `light | light | light+ | break |
    groove | groove | groove | groove+ | groove | groove | groove | groove | groove | groove | groove | groove+ |
    shout | shout | shout | shout+ | shout | shout | shout | shout+ | groove | groove | groove | groove+ |
    break | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 |
    [D4 Ab4]:4 r:8 [D4 Ab4]:8 r:2 | [Db4 G4]:4 r:8 [Db4 G4]:8 r:2 |
    [D4 Ab4]:4 r:8 [D4 Ab4]:8 r:2 | r:2 r:8 [D4 Ab4]:4 [D4 Ab4]:8 |
    [Db4 G4]:4 r:8 [Db4 G4]:8 r:2 | [Db4 G4]:4 r:8 [Db4 G4]:8 r:2 |
    [D4 Ab4]:4 r:8 [D4 Ab4]:8 r:2 | [B3 F4]:2. r:4 |
    [Bb3 Eb4]:1 | [A3 Eb4]:1 | [D4 Ab4]:4 r:4 r:2 | [Db4 G4]:4 r:8 [Db4 G4]:8 r:2 |
    r:1 | [D4 G4]:2. r:4`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Thème", from: 5, to: 16 },
    { name: "Variation", from: 17, to: 28 },
    { name: "Fin", from: 29, to: 30 },
  ],
};
