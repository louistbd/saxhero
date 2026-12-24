import type { SongSource } from "../core/notation";

/**
 * Thème du cygne (Tchaïkovski, 1877), en la mineur écrit (do mineur réel), sur une soul lente. Le thème, la montée
 * par paliers, puis le thème avec tout l'orchestre. Les deux dernières mesures sont écrites pour le jeu.
 */
export const lac: SongSource = {
  id: "lac",
  title: "Le Lac des cygnes",
  credit: "Piotr Ilitch Tchaïkovski, 1877",
  level: "Moyen",
  mood: "soul lente, au clair de lune",
  preview: { from: 11, to: 18 },
  reed: "2½",
  bpm: 80,
  beats: 4,
  beatUnit: 4,
  swing: 0.58,
  fifths: 0,
  style: "soul",
  melody: `r:1 | r:1 | E5:2 A4:8 B4:8 C5:8 D5:8 | E5:4. C5:8 E5:4. C5:8 |
    E5:4. A4:8 C5:8 A4:8 F4:8 C5:8 | A4:2 r:8 D5:8 C5:8 B4:8 | E5:2 A4:8 B4:8 C5:8 D5:8 | E5:4. C5:8 E5:4. C5:8 |
    E5:4. A4:8 C5:8 A4:8 F4:8 C5:8 | A4:2. r:4 | A4:4 B4:4 C5:4 D5:4 | E5:8 F5:8 G5:4. F5:8 E5:4 |
    F5:8 G5:8 A5:4. G5:8 F5:4 | G5:8 A5:8 B5:4. A5:8 G#5:4 | A4:4 B4:4 C5:4 D5:4 | E5:8 F5:8 G5:4. F5:8 E5:4 |
    F5:8 G5:8 A5:4. G5:8 F5:4 | G5:8 A5:8 B5:4. A5:8 G#5:4 | E5:2 A4:8 B4:8 C5:8 D5:8 | E5:4. C5:8 E5:4. C5:8 |
    E5:4. A4:8 C5:8 A4:8 F4:8 C5:8 | A4:2 r:8 D5:8 C5:8 B4:8 | E5:2 A4:8 B4:8 C5:8 D5:8 | E5:4. C5:8 E5:4. C5:8 |
    E5:4. A4:8 C5:8 A4:8 F4:8 C5:8 | A4:2. r:4 | E5:2 C5:2 | A4:1`,
  chords: `Cm7 | Fm7 G7 | Cm7 | Abmaj7 |
    Cm7 Abmaj7 | Fm7 G7 | Cm7 | Abmaj7 |
    Cm7 Abmaj7 | Cm7 | Fm7 | Ebmaj7 |
    Abmaj7 | Gm7 G7 | Fm7 | Ebmaj7 |
    Abmaj7 | Gm7 G7 | Cm7 | Abmaj7 |
    Cm7 Abmaj7 | Fm7 G7 | Cm7 | Abmaj7 |
    Cm7 Abmaj7 | Cm7 | Fm7 G7 | Cm7`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème du cygne", from: 3, to: 10 },
    { name: "Montée", from: 11, to: 18 },
    { name: "Retour du thème", from: 19, to: 26 },
    { name: "Fin", from: 27, to: 28 },
  ],
};
