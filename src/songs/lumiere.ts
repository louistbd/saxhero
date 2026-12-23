import type { SongSource } from "../core/notation";

/**
 * Soul lente originale, en sol écrit (si♭ réel). Quatre notes seulement : sol la si do. Un petit tour
 * « si do si » qui retombe, répété ; le refrain part du do et descend.
 */
export const lumiere: SongSource = {
  id: "lumiere",
  title: "Lumière basse",
  credit: "Composition originale, 2026",
  level: "Facile",
  mood: "Soul lente et feutrée",
  preview: { from: 11, to: 14 },
  reed: "2",
  bpm: 82,
  beats: 4,
  beatUnit: 4,
  swing: 0.56,
  fifths: 1,
  style: "soul",
  melody: `r:1 | r:1 |
    r:4 B4:4 C5:4 B4:4 | G4:2. r:4 | r:4 A4:4 B4:4 A4:4 | A4:2. r:4 |
    r:4 B4:4 C5:4 B4:4 | A4:2. r:4 | r:4 G4:4 A4:4 B4:4 | G4:2. r:4 |
    C5:4. B4:8 A4:2 | A4:2. r:4 | B4:4. A4:8 G4:2 | G4:2. r:4 |
    C5:4. B4:8 C5:2 | A4:2 B4:2 | G4:4 A4:4 B4:4 A4:4 | G4:2. r:4 |
    r:4 B4:4 C5:4 B4:4 | G4:2. r:4 | r:4 A4:4 B4:4 A4:4 | A4:2. r:4 |
    r:4 B4:4 C5:4 B4:4 | A4:2. r:4 | r:4 G4:4 A4:4 B4:4 | G4:2. r:4 |
    C5:4. B4:8 A4:2 | G4:1`,
  chords: `Ebmaj7 | F7 |
    Ebmaj7 | Gm7 | Cm7 | F7 | Ebmaj7 | Dm7 | Cm7 F7 | Bbmaj7 |
    Cm7 | F7 | Bbmaj7 | Gm7 | Cm7 | F7 | Ebmaj7 F7 | Bbmaj7 |
    Ebmaj7 | Gm7 | Cm7 | F7 | Ebmaj7 | Dm7 | Cm7 F7 | Bbmaj7 |
    Cm7 F7 | Bbmaj7`,
  arrangement: `light | light+ |
    light | light | light | light | groove | groove | groove | groove+ |
    groove | groove | groove | groove | shout | shout | shout | light+ |
    shout | shout | shout | shout | shout | shout | shout | groove+ |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 10 },
    { name: "Refrain", from: 11, to: 18 },
    { name: "Retour du thème", from: 19, to: 26 },
    { name: "Fin", from: 27, to: 28 },
  ],
};
