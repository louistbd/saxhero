import type { SongSource } from "../core/notation";

/**
 * « Minnie the Moocher » (Cab Calloway, Irving Mills et Clarence Gaskill, 1931), en mi mineur écrit (sol mineur
 * réel), en swing : l'histoire et ses appels, deux fois. Contrôle : docs/sources.md.
 */
export const minnie: SongSource = {
  id: "minnie",
  title: "Minnie the Moocher",
  credit: "Cab Calloway, Irving Mills et Clarence Gaskill, 1931",
  level: "Moyen",
  mood: "Appel et réponse au Cotton Club",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. B4:4 | E4:4 G4:4 B4:8 B4:4 B4:8 | E5:8 E5:4 C5:8 B4:8 G4:4. | B4:8 B4:4 C5:8 B4:4 A4:4 |
    G4:4 C5:4 B4:8 F#4:4. | E4:8 E4:4 G4:8 B4:8 B4:4. | E5:8 C5:4 B4:8~ B4:4. B4:8 |
    E5:8 E5:8 C5:8 C5:8 B4:4 A4:4 | G4:8 E4:8 F#4:8 E4:8~ E4:8 E5:4 B4:8 | E5:8 B4:4 E5:8~ E5:2~ |
    E5:2~ E5:8 B4:4 G4:8 | B4:8 G4:4 B4:8~ B4:2~ | B4:2~ B4:8 E5:4 B4:8 | E5:8 B4:4 E5:8~ E5:2~ |
    E5:2~ E5:8 G4:4 E4:8 | G4:8 E4:8 F#4:8 E4:8~ E4:2~ | E4:2. B4:4 | E4:4 G4:4 B4:8 B4:4 B4:8 |
    E5:8 E5:4 C5:8 B4:8 G4:4. | B4:8 B4:4 C5:8 B4:4 A4:4 | G4:4 C5:4 B4:8 F#4:4. | E4:8 E4:4 G4:8 B4:8 B4:4. |
    E5:8 C5:4 B4:8~ B4:4. B4:8 | E5:8 E5:8 C5:8 C5:8 B4:4 A4:4 | G4:8 E4:8 F#4:8 E4:8~ E4:8 E5:4 B4:8 |
    E5:8 B4:4 E5:8~ E5:2~ | E5:2~ E5:8 B4:4 G4:8 | B4:8 G4:4 B4:8~ B4:2~ | B4:2~ B4:8 E5:4 B4:8 |
    E5:8 B4:4 E5:8~ E5:2~ | E5:2~ E5:8 G4:4 E4:8 | G4:8 E4:8 F#4:8 E4:8~ E4:2~ | E4:2. G4:4 | E4:4 C5:4 B4:4 B4:4 |
    E5:1`,
  chords: `Gm Eb7 | D7 | Gm | Cm Gm |
    D7 | Gm D7 | Gm | Cm Gm |
    Gm/Bb Cm6/A D7 D7 | Gm D7 Gm Gm | Gm | Gm |
    Gm | Gm | Gm | Gm |
    Gm D7 Gm Gm | Gm Cm6/A Gm D7 | Gm | Cm Gm |
    D7 | Gm D7 | Gm | Cm Gm |
    Gm/Bb Cm6/A D7 D7 | Gm D7 Gm Gm | Gm | Gm |
    Gm | Gm | Gm | Gm |
    D7 Gm | Gm Gm Gm D7 | Gm Cm6/A D7 D7 | Gm`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | stop | groove |
    stop | groove | stop | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | stop | groove |
    stop | groove | stop | groove |
    groove | groove | light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Histoire", from: 2, to: 10 },
    { name: "Appels et réponses", from: 11, to: 18 },
    { name: "Encore l'histoire", from: 19, to: 26 },
    { name: "Derniers appels", from: 27, to: 36 },
  ],
};
