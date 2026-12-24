import type { SongSource } from "../core/notation";

/**
 * Danse hongroise n° 5 (Brahms, 1869), en ré mineur écrit (fa mineur réel), deux fois plus lente que l'original pour
 * rester jouable, sur une électro qui tape. Contrôle : docs/sources.md.
 */
export const hongroise: SongSource = {
  id: "hongroise",
  title: "Danse hongroise n° 5",
  credit: "Johannes Brahms, 1869",
  level: "Difficile",
  mood: "Électro de Budapest",
  preview: { from: 11, to: 18 },
  reed: "3",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "house",
  melody: `r:1 | r:1 | A4:2. D5:4 | F5:2. D5:4 |
    C#5:2. D5:8 E5:8 | D5:1 | Bb4:2. C5:8 D5:8 | A4:1 |
    G4:8 F4:8 E4:8 D4:8 D4:4. A4:8 | D4:2. r:4 | A4:2. D5:8 F5:8 | A5:2. F5:4 |
    E5:2. F5:8 G5:8 | F5:1 | Bb5:8 C6:8 D6:8 Bb5:8 A5:8 Bb5:8 C6:8 A5:8 | G5:8 A5:8 Bb5:8 G5:8 F5:8 G5:8 A5:8 F5:8 |
    G5:8 F5:8 F5:8 E5:8 E5:4. A5:8 | D5:2. r:4 | A5:2 A5:2 | Bb5:2. A5:4 |
    r:4 G5:4 r:4 F#5:8 G5:8 | A5:8 G5:8 F#5:8 A5:8 G5:2 | G5:2 G5:2 | A5:2. G5:4 |
    r:4 F5:4 r:4 F5:4 | G5:8 F5:8 E5:8 G5:8 F5:2 | A4:2. D5:4 | F5:2. D5:4 |
    C#5:2. D5:8 E5:8 | D5:1 | Bb4:2. C5:8 D5:8 | A4:1 |
    G4:8 F4:8 E4:8 D4:8 D4:4. A4:8 | D4:2. r:4 | A4:2. D5:8 F5:8 | A5:2. F5:4 |
    E5:2. F5:8 G5:8 | F5:1 | Bb5:8 C6:8 D6:8 Bb5:8 A5:8 Bb5:8 C6:8 A5:8 | G5:8 A5:8 Bb5:8 G5:8 F5:8 G5:8 A5:8 F5:8 |
    G5:8 F5:8 F5:8 E5:8 E5:4. A5:8 | D5:2. r:4 | r:4 D5:4 r:4 D5:4 | D5:1`,
  chords: `Fm | C7 | Fm | Fm |
    C7 | Fm | Bbm7 | Fm |
    Bbm7 Fm | Fm | Fm | Fm |
    Eb7 | Abmaj7 | Bbm7 | Bbm7 Fm |
    C7 | Fm | F7 | F7 |
    Bbm7 | Bbm7 | Eb7 | Eb7 |
    Abmaj7 | Abmaj7 | Fm | Fm |
    C7 | Fm | Bbm7 | Fm |
    Bbm7 Fm | Fm | Fm | Fm |
    Eb7 | Abmaj7 | Bbm7 | Bbm7 Fm |
    C7 | Fm | Fm C7 | Fm`,
  arrangement: `drums | drums+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Danse", from: 3, to: 10 },
    { name: "Plus haut", from: 11, to: 18 },
    { name: "Partie au galop", from: 19, to: 26 },
    { name: "Retour de la danse", from: 27, to: 34 },
    { name: "Dernier tour", from: 35, to: 42 },
    { name: "Fin", from: 43, to: 44 },
  ],
};
