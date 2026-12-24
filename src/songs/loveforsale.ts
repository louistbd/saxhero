import type { SongSource } from "../core/notation";

/**
 * « Love for Sale » (Cole Porter, 1930), en si mineur écrit (ré mineur réel) : la phrase, le pont, puis la phrase et sa
 * longue fin. Contrôle : docs/sources.md.
 */
export const loveforsale: SongSource = {
  id: "loveforsale",
  title: "Love for Sale",
  credit: "Cole Porter, 1930",
  level: "Moyen",
  mood: "Swing de minuit",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | B4:1~ | B4:2. Ab4:4 |
    Gb4:1~ | Gb4:1 | r:4 B4:8 B4:8 B4:4 B4:4 | E5:4 Db5:4 B4:4 Ab4:4 |
    Gb4:1~ | Gb4:2. r:4 | r:4 B4:8 B4:8 B4:4 B4:4 | B4:4 Db5:4 Db5:2 |
    r:4 D5:8 D5:8 D5:4 D5:4 | D5:4 G4:4 G4:2 | Gb4:1~ | Gb4:2. D4:4 |
    B3:1~ | B3:2. r:4 | r:4 B3:8 Db4:8 D4:4 E4:4 | Gb4:4 E4:4 E4:2 |
    r:4 Db4:8 D4:8 E4:4 Gb4:4 | A4:1 | r:4 B3:8 Db4:8 D4:4 E4:4 | Gb4:4 E4:4 E4:2 |
    r:4 Db4:8 D4:8 E4:4 Gb4:4 | B4:1 | r:4 B3:8 Db4:8 Eb4:4 Gb4:4 | G4:4 Gb4:4 Gb4:2 |
    r:4 Eb4:4 E4:4t Gb4:4t G4:4t | Db5:4 B4:4 B4:2 | D5:2 Db5:2 | D5:2 Db5:2 |
    r:4 C5:8 C5:8 C5:4 C5:4 | C5:2 B4:2 | B4:1~ | B4:2. Ab4:4 |
    Gb4:1~ | Gb4:2. r:4 | r:4 B4:8 B4:8 B4:4 B4:4 | B4:4 B4:2 Ab4:4 |
    Gb4:1~ | Gb4:2. r:4 | r:4 B4:8 B4:8 B4:4 B4:4 | B4:4 Db5:4 Db5:2 |
    r:4 D5:8 D5:8 D5:4 D5:4 | D5:4 E5:4 E5:2 | Gb5:1~ | Gb5:2. D5:4 |
    B4:1~ | B4:2. r:4 | Gb5:1~ | Gb5:2 Gb5:8 D5:8 B4:8 Ab4:8 |
    B4:8 Db5:8 D5:8 E5:8 Gb5:4 Gb5:4 | Gb5:2. D5:4 | B4:1~ | B4:1~ |
    B4:1~ | B4:1`,
  chords: `Dm | A7 | G7 | G7 |
    Dm | Dm | G7 | G7 |
    Dm | Dm | Gm7 | C7 |
    F7 | Bb7 | Em7b5 | Aaug |
    Dm | Dm7 | Gm7 | C7 |
    Fmaj7 | Am7b5 D7 | Gm7 | C7 |
    Fmaj7 | Dm7 | D7 | D7 |
    Gm | Gm | Bm7b5 | E7 |
    Am7b5 | D7 | G7 | G7 |
    Dm | Dm | G7 | G7 |
    Dm | Dm | Gm7 | C7 |
    F7 | Bb7 | Em7b5 | Aaug |
    Dm | Dm7/C | Bm7b5 Bm7b5/A | G7 |
    Gm7 Gm7/F | Em7b5 | Dm | G7 |
    D | D`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 18 },
    { name: "Pont", from: 19, to: 34 },
    { name: "Dernier thème", from: 35, to: 58 },
  ],
};
