import type { SongSource } from "../core/notation";

/**
 * Funk doux original, en ré dorien écrit (fa réel). Un appel, un silence, une réponse. La main droite
 * ajoute fa, mi et ré graves ; jamais d'octave. Les cuivres répondent dans les silences au second tour.
 */
export const trottoir: SongSource = {
  id: "trottoir",
  title: "Trottoir mouillé",
  credit: "Composition originale, 2026",
  level: "Facile",
  mood: "Funk doux, en marchant",
  preview: { from: 11, to: 14 },
  reed: "2",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 0,
  style: "funk",
  melody: `r:1 | r:1 |
    A4:4. G4:8 r:8 C5:8 A4:4 | G4:4 F4:8 D4:8 r:2 | A4:4. G4:8 r:8 C5:8 A4:4 | G4:2 r:2 |
    F4:4. E4:8 r:8 A4:8 G4:4 | F4:4 E4:8 D4:8 r:2 | F4:4 G4:4 A4:4 G4:4 | D4:2. r:4 |
    C5:2 A4:4 G4:4 | A4:2. r:4 | C5:2 A4:4 G4:4 | E4:2. r:4 |
    F4:2 G4:4 A4:4 | G4:2 E4:2 | F4:4 E4:4 D4:4 E4:4 | D4:2. r:4 |
    A4:4. G4:8 r:8 C5:8 A4:4 | G4:4 F4:8 D4:8 r:2 | A4:4. G4:8 r:8 C5:8 A4:4 | G4:2 r:2 |
    F4:4. E4:8 r:8 A4:8 G4:4 | F4:4 E4:8 D4:8 r:2 | F4:4 G4:4 A4:4 G4:4 | D4:2. r:4 |
    C5:2 A4:4 G4:4 | A4:2. r:4 | C5:2 A4:4 G4:4 | E4:2. r:4 |
    F4:2 G4:4 A4:4 | G4:2 E4:2 | F4:4 E4:4 D4:4 E4:4 | D4:2. r:4 |
    A4:4. G4:8 r:8 C5:8 A4:4 | D4:1`,
  chords: `Fm7 | Bb7 |
    Fm7 | Bb7 | Fm7 | Bb7 | Dbmaj7 | Eb | Dbmaj7 Eb | Fm7 |
    Dbmaj7 | Fm7 | Abmaj7 | Eb | Dbmaj7 | Eb | Bbm7 Eb | Fm7 |
    Fm7 | Bb7 | Fm7 | Bb7 | Dbmaj7 | Eb | Dbmaj7 Eb | Fm7 |
    Dbmaj7 | Fm7 | Abmaj7 | Eb | Dbmaj7 | Eb | Bbm7 Eb | Fm7 |
    Fm7 | Fm7`,
  arrangement: `light | light+ |
    light | light | light | light | groove | groove | groove | groove+ |
    groove | groove | groove | groove | groove | groove | groove | groove+ |
    groove | groove | groove | groove | groove | groove | groove | break |
    shout | shout | shout | shout | shout | shout | shout | shout+ |
    groove | end`,
  horns: `r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 |
    r:1 | r:2 r:8 [D4 Ab4]:8 r:8 [D4 Ab4]:8 | r:1 | r:2 r:8 [D4 Ab4]:8 [F4 Bb4]:4 |
    r:1 | r:2 r:8 [G3 Eb4]:8 r:8 [G3 Eb4]:8 | r:1 | r:1 |
    [F3 C4]:1 | [Ab3 Eb4]:2. r:4 | [G3 C4]:1 | [G3 Bb3]:2. r:4 |
    [F3 C4]:1 | [G3 Bb3]:1 | [F3 Db4]:2 [G3 Bb3]:2 | [Ab3 Eb4]:2. r:4 |
    r:1 | [Ab3 Eb4]:2 r:2`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 10 },
    { name: "Refrain", from: 11, to: 18 },
    { name: "Retour du thème", from: 19, to: 26 },
    { name: "Grand refrain", from: 27, to: 34 },
    { name: "Fin", from: 35, to: 36 },
  ],
};
