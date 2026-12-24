import type { SongSource } from "../core/notation";

/**
 * Bossa nova originale écrite pour le jeu, en mi mineur écrit (sol mineur réel) : un thème qui tombe entre les temps,
 * puis un solo qui monte jusqu'au la.
 */
export const sable: SongSource = {
  id: "sable",
  title: "Sable tiède",
  credit: "Composition originale, 2026",
  level: "Moyen",
  mood: "Bossa nova",
  preview: { from: 5, to: 12 },
  reed: "2½",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    B4:4. G4:8~ G4:4 F#4:4 | G4:4. E5:8~ E5:2 | r:8 C5:4 D5:8 C5:4 A4:4 | B4:2~ B4:8 A4:8 F#4:4 |
    G4:4. B4:8~ B4:4 E5:4 | D5:4. B4:8~ B4:2 | r:8 A4:4 B4:8 C5:4 E5:4 | D#5:2. r:4 |
    E5:4. C5:8~ C5:4 B4:4 | A4:4. F#4:8~ F#4:2 | r:8 D5:4 B4:8 A4:4 G4:4 | B4:2~ B4:8 G4:8 E4:4 |
    A4:4. C5:8~ C5:4 B4:4 | A4:4 F#4:8 D#4:8~ D#4:2 | E4:4. G4:8~ G4:4 B4:4 | E5:2. r:4 |
    r:8 E5:8 D5:8 B4:8 G4:4 B4:4 | C5:4. E5:8~ E5:8 G5:8 E5:4 | D5:8 C5:8 A4:8 C5:8 E5:4 A4:4 | D#5:4 F#5:8 D#5:8 B4:2 |
    r:8 G4:8 B4:8 D5:8 G5:4 F#5:4 | E5:8 G5:8 E5:8 C5:8 B4:2 | A4:8 C5:8 E5:8 C5:8 F#5:4 E5:4 | D#5:4. C5:8 B4:2 |
    C5:8 E5:8 G5:4 E5:4 C5:4 | D5:8 F#5:8 A5:4 F#5:4 D5:4 | B4:4. D5:8~ D5:8 F#5:8 G5:4 | E5:4 B4:4 G4:2 |
    r:8 C5:8 A4:8 C5:8 E5:4 F#5:4 | D#5:8 B4:8 A4:8 F#4:8 D#4:4 F#4:4 | G4:4. B4:8~ B4:8 D5:8 B4:4 | E4:2 r:2 |
    E5:4. C5:8~ C5:4 B4:4 | A4:4. F#4:8~ F#4:2 | r:8 D5:4 B4:8 A4:4 G4:4 | B4:2~ B4:8 G4:8 E4:4 |
    A4:4. C5:8~ C5:4 B4:4 | A4:4 F#4:8 D#4:8~ D#4:2 | E4:4. G4:8~ G4:4 B4:4 | E5:1`,
  chords: `Gm7 | Ebmaj7 | Am7b5 | D7 |
    Gm7 | Ebmaj7 | Cm7 | D7 |
    Gm7 | Ebmaj7 | Am7b5 | D7 |
    Cm7 | F7 | Bbmaj7 | Ebmaj7 |
    Am7b5 | D7 | Gm7 | Gm7 |
    Gm7 | Ebmaj7 | Cm7 | D7 |
    Gm7 | Ebmaj7 | Am7b5 | D7 |
    Cm7 | F7 | Bbmaj7 | Ebmaj7 |
    Am7b5 | D7 | Gm7 | Gm7 |
    Cm7 | F7 | Bbmaj7 | Ebmaj7 |
    Am7b5 | D7 | Gm7 | Gm6`,
  arrangement: `light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | groove | groove | groove |
    groove | groove | groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Thème", from: 5, to: 20 },
    { name: "Solo", from: 21, to: 36 },
    { name: "Retour", from: 37, to: 44 },
  ],
};
