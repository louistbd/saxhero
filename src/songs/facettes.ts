import type { SongSource } from "../core/notation";

/**
 * Disco-house originale, en mi mineur écrit (sol mineur réel), sur une boucle de quatre accords. Le couplet
 * reste dans le grave ; le refrain tient de longues notes à l'octave et finit ouvert, pour donner envie de repartir.
 */
export const facettes: SongSource = {
  id: "facettes",
  title: "Boule à facettes",
  credit: "Composition originale, 2026",
  level: "Moyen",
  mood: "disco élégante, tard le soir",
  preview: { from: 13, to: 20 },
  reed: "2½",
  bpm: 118,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "house",
  melody: `r:1 | r:1 | r:1 | r:1 |
    r:4 B4:8 A4:8 G4:4 B4:4 | A4:2 r:2 | r:4 G4:8 A4:8 B4:4 D5:4 | A4:2. r:4 |
    r:4 B4:8 A4:8 G4:4 E4:4 | F#4:2 r:2 | E4:4 G4:4 B4:4 D5:4 | D5:2. r:4 |
    E5:2. D5:8 E5:8 | A5:2. r:4 | G5:4. F#5:8 E5:2 | D5:2. r:4 |
    E5:2. D5:8 E5:8 | A5:2 B5:2 | B5:4. A5:8 G5:4 E5:4 | F#5:2. r:4 |
    r:4 B4:8 A4:8 G4:4 B4:4 | A4:2 r:2 | r:4 G4:8 A4:8 B4:4 D5:4 | A4:2. r:4 |
    r:4 B4:8 A4:8 G4:4 E4:4 | F#4:2 r:2 | E4:4 G4:4 B4:4 D5:4 | D5:2. r:4 |
    B4:1 | A4:1 | B4:2 D5:2 | F#5:2. r:4 |
    E5:2. D5:8 E5:8 | A5:2. r:4 | G5:4. F#5:8 E5:2 | D5:2. r:4 |
    E5:2. D5:8 E5:8 | A5:2 B5:2 | B5:4. A5:8 G5:4 E5:4 | F#5:2. r:4 |
    E5:2. D5:8 E5:8 | A5:2. r:4 | G5:4. F#5:8 E5:2 | E5:1`,
  chords: `Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Dm7 | Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Dm7 | Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Dm7 | Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Dm7 | Ebmaj7 | F | Gm7 | Dm7 |
    Ebmaj7 | F | Gm7 | Gm7`,
  arrangement: `drums | drums | light | light+ |
    light | light | light | light | groove | groove | groove | groove+ |
    shout | shout | shout | shout | shout | shout | shout | shout+ |
    groove | groove | groove | groove | groove | groove | groove | groove+ |
    light | light | light | break+ |
    shout | shout | shout | shout | shout | shout | shout | shout+ |
    shout | shout | shout | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Couplet", from: 5, to: 12 },
    { name: "Refrain", from: 13, to: 20 },
    { name: "Second couplet", from: 21, to: 28 },
    { name: "Pause", from: 29, to: 32 },
    { name: "Grand refrain", from: 33, to: 44 },
  ],
};
