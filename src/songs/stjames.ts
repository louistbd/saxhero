import type { SongSource } from "../core/notation";

/**
 * « St. James Infirmary » (Traditionnel, déposé en 1929), en ré mineur écrit (fa mineur réel), en swing : deux couplets,
 * un solo écrit pour le jeu, puis le dernier couplet. Contrôle : docs/sources.md.
 */
export const stjames: SongSource = {
  id: "stjames",
  title: "St. James Infirmary",
  credit: "Traditionnel, déposé en 1929",
  level: "Moyen",
  mood: "Blues de minuit",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 D4:4 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:4~ D4:4 D4:8 F4:8 |
    A4:4. A4:8 D5:4. C5:8 | A4:4~ A4:4 r:4 D4:8 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:4~ D4:4 r:8 D4:8 |
    F4:4. F4:8 A4:4. F4:8 | D4:2 r:4 D4:8 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:2 D4:8 F4:8 |
    A4:4. A4:8 D5:4. C5:8 | A4:2 r:4 D4:8 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:2 r:8 D4:8 |
    F4:4~ F4:8 F4:8 A4:4~ A4:8 F4:8 | D4:4~ D4:4 r:2 | D5:4 F5:8 D5:8 C#5:8 A4:4. | D5:8 C5:8 A4:4 G4:8 E4:4. |
    F4:4 A4:8 D5:8 G4:8 Bb4:8 D5:4 | C#5:4. A4:8 E4:4 r:4 | F5:4 E5:8 D5:8 C#5:8 A4:4. | A4:8 C5:8 D5:4 B4:8 G4:4. |
    Bb4:8 D5:8 F5:4 E5:8 C#5:8 A4:4 | D5:2 r:8 D4:4 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:2 D4:8 F4:8 |
    A4:4. A4:8 D5:4. C5:8 | A4:2 r:4 D4:8 F4:8 | A4:4 A4:8 A4:8 G4:2 | A4:8 F4:8 D4:2 r:8 D4:8 |
    F4:4~ F4:8 F4:8 A4:4~ A4:8 F4:8 | D4:4~ D4:4 r:2`,
  chords: `Fm | Bbm7 C7 | Fm C7/G | Fm/Ab C7/G |
    Fm Gm7b5 | C7 C7/E | Fm C7/E | Fm/Eb Bb/D |
    Db7 C7 | Fm C7 | Fm C7/G | Fm/Ab C7/G |
    Fm Gm7b5 | C7 C7/E | Fm C7/E | Fm/Eb Bb/D |
    Db7 C7 | Fm | Fm C7/G | Fm/Ab C7/G |
    Fm Gm7b5 | C7 C7/E | Fm C7/E | Fm/Eb Bb/D |
    Db7 C7 | Fm C7 | Fm C7/G | Fm/Ab C7/G |
    Fm Gm7b5 | C7 C7/E | Fm C7/E | Fm/Eb Bb/D |
    Db7 C7 | Fm`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Deux couplets", from: 2, to: 18 },
    { name: "Solo", from: 19, to: 26 },
    { name: "Dernier couplet", from: 27, to: 34 },
  ],
};
