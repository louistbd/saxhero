import type { SongSource } from "../core/notation";

/**
 * « Sometimes I Feel Like a Motherless Child », chant d'esclaves américains, en la mineur écrit (do mineur réel), en
 * ballade aux balais, avec un court solo écrit pour le jeu. Contrôle : docs/sources.md.
 */
export const motherless: SongSource = {
  id: "motherless",
  title: "Motherless Child",
  credit: "Negro spiritual, XIXe siècle",
  level: "Facile",
  mood: "Blues tout doux",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.64,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | E5:4 E5:2 C5:4 | E5:2. C5:8 D5:8 |
    E5:4 D5:2 C5:4 | A4:1 | E5:4 D5:2 C5:4 | D5:2. C5:8 D5:8 |
    E5:4 D5:2 C5:4 | A4:2. r:4 | E5:4 E5:2 E5:4 | E5:2. C5:8 D5:8 |
    E5:4 D5:2 C5:4 | A4:2. r:4 | C5:1 | A4:4 E4:2 A4:4 |
    A4:1~ | A4:2 r:2 | r:4 A4:4 C5:4 D5:4 | E5:4. D5:8 C5:4 A4:4 |
    D5:4 B4:4 G#4:4 B4:4 | A4:2. r:4 | r:4 F4:4 A4:4 B4:4 | D5:4. C5:8 B4:4 G#4:4 |
    A4:4 B4:4 G#4:4 E4:4 | A4:2. r:4 | E5:4 E5:2 E5:4 | E5:2. C5:8 D5:8 |
    E5:4 D5:2 C5:4 | A4:2. r:4 | C5:1 | A4:4 E4:2 A4:4 |
    A4:1~ | A4:1`,
  chords: `Cm7 | Dm7b5 G7 | Cm7 | Fm7 Cm7 |
    Dm7b5 G7 | Cm7 | Dm7b5 | G7 |
    Dm7b5 G7 | Cm7 | Cm7 | Fm7 Cm7 |
    Dm7b5 G7 | Cm7 | Abmaj7 | Cm7 |
    Cm6 | Dm7b5 G7 | Cm7 | Fm7 Cm7 |
    Dm7b5 G7 | Cm7 | Dm7b5 | G7 |
    Dm7b5 G7 | Cm7 | Cm7 | Fm7 Cm7 |
    Dm7b5 G7 | Cm7 | Abmaj7 | Cm7 |
    Cm6 | Cm6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | light | light |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Solo", from: 19, to: 26 },
    { name: "Dernier refrain", from: 27, to: 34 },
  ],
};
