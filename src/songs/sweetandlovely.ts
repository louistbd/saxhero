import type { SongSource } from "../core/notation";

/**
 * « Sweet and Lovely » (Gus Arnheim, Harry Tobias et Jules Lemare, 1931), en fa écrit (la♭ réel), en swing doux :
 * le refrain entier. Contrôle : docs/sources.md.
 */
export const sweetandlovely: SongSource = {
  id: "sweetandlovely",
  title: "Sweet and Lovely",
  credit: "Gus Arnheim, Harry Tobias et Jules Lemare, 1931",
  level: "Moyen",
  mood: "Doux et tendre, à pas de loup",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | F5:2. G5:4 | G5:4 C5:2. | F5:8 F5:8 F5:8 F5:8 F5:8 F#5:8 G5:8 C5:8~ | C5:1 | D5:2. F5:4 |
    F5:4 Bb4:2. | E4:8 F4:8 A4:8 C5:8 C#5:8 D5:8 E4:8 F4:8~ | F4:1 | F5:2. G5:4 | G5:4 C5:2. |
    F5:8 F5:8 F5:8 F5:8 F5:8 F#5:8 G5:8 C5:8~ | C5:1 | D5:2. F5:4 | F5:4 Bb4:2. |
    E4:8 F4:8 A4:8 C5:8 C#5:8 D5:8 E4:8 F4:8~ | F4:1 | F4:8 Db5:8 Db5:8 C5:8 C5:8 Bb4:8 Bb4:8 F4:8 |
    A4:16 Bb4:16 C5:8~ C5:2. | F4:8 Db5:8 Db5:8 C5:8 C5:8 Bb4:8 Bb4:8 A4:8 | C5:1 |
    Ab4:8 E5:8 E5:8 Eb5:8 Eb5:8 Db5:8 Db5:8 Ab4:8 | C5:16 Db5:16 Eb5:8~ Eb5:2. | B4:8 Db5:8 Eb5:2. |
    C5:8 D5:8 E5:2. | F5:2. G5:4 | G5:4 C5:2. | F5:8 F5:8 F5:8 F5:8 F5:8 F#5:8 G5:8 C5:8~ | C5:1 | D5:2. F5:4 |
    F5:4 Bb4:2. | E4:8 F4:8 A4:8 C5:8 C#5:8 D5:8 E4:8 F4:8~ | F4:1`,
  chords: `Ab Fm7 | Ebm7 Ab7 | Ab7 | Ab7 |
    Ab7 | Ebm7 Ab7 | Db7 | Gbmaj7 |
    Abmaj7 Eb7 | Ab | Ab7 | Ab7 |
    Ab7 | Ebm7 Ab7 | Db7 | Gbmaj7 |
    Abmaj7 Eb7 | Ab | Dbm7 Gb7 | Ab |
    Dbm7 Gb7 | Ab | Em7 A7 | B |
    E7 | Eb7 | Ab7 | Ab7 |
    Ab7 | Ebm7 Ab7 | Db7 | Gbmaj7 |
    Abmaj7 Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    light | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Première phrase", from: 3, to: 10 },
    { name: "Encore la première", from: 11, to: 18 },
    { name: "Pont", from: 19, to: 26 },
    { name: "Retour", from: 27, to: 34 },
  ],
};
