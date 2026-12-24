import type { SongSource } from "../core/notation";

/**
 * « I Got Rhythm » (George Gershwin, 1930), en sol écrit (si♭ réel) : le refrain, un solo be-bop écrit pour le jeu sur sa
 * grille, puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const rhythm: SongSource = {
  id: "rhythm",
  title: "I Got Rhythm",
  credit: "George Gershwin, 1930",
  level: "Difficile",
  mood: "Swing à toute vitesse",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 158,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:2 |
    r:4 A4:2 G4:8 r:8 | E4:4. D4:8~ D4:2 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:8 C5:4 A4:8 |
    B4:4 B4:4 A4:8 B4:8 A4:4 | G4:1 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:2 |
    r:4 A4:2 G4:8 r:8 | E4:4. D4:8~ D4:2 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:8 C5:4 A4:8 |
    B4:4 B4:4 A4:8 B4:8 A4:4 | G4:2. r:4 | r:4 B4:2 B4:4 | B4:4. C#5:8~ C#5:2 |
    r:4 B4:2 B4:4 | B4:4. E4:8~ E4:2 | r:4 A4:2 A4:4 | A4:4. B4:8~ B4:2 |
    r:4 A4:2 A4:4 | A4:4. A4:8~ A4:2 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:2 |
    r:4 A4:2 G4:8 r:8 | E4:4. D4:8~ D4:2 | r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:8 C5:4 A4:8 |
    B4:4 B4:4 A4:8 B4:8 A4:4 | D5:2 r:8 C5:4 G#4:8 | B4:4 B4:4 A4:8 G4:8 A4:8 G4:8~ | G4:1 |
    r:8 D4:8 G4:8 B4:8 E5:8 D5:8 B4:8 G4:8 | A4:8 C5:8 E5:8 C5:8 Eb5:8 C5:8 A4:8 F#4:8 | B4:4 D5:8 F#5:8 F5:8 D5:8 B4:8 G#4:8 | A4:8 B4:8 C5:8 E5:8 D5:8 C5:8 A4:8 F#4:8 |
    G4:8 B4:8 D5:8 F5:8 E5:8 D5:8 B4:8 G4:8 | E4:8 G4:8 C5:8 E5:8 Eb5:8 C5:8 G4:8 Eb4:8 | D4:8 G4:8 B4:8 D5:8 C5:8 A4:8 F#4:8 A4:8 | G4:4 B4:8 D5:8 G4:2 |
    r:8 F#4:8 A4:8 B4:8 D#5:8 F#5:8 E5:8 D#5:8 | C#5:8 B4:8 A4:8 F#4:8 D#4:4 B4:4 | r:8 G#4:8 B4:8 D5:8 E5:8 G#5:8 F#5:8 E5:8 | D5:8 B4:8 G#4:8 B4:8 E4:2 |
    r:8 C#5:8 E5:8 G5:8 F#5:8 E5:8 C#5:8 A4:8 | G4:8 A4:8 C#5:8 E5:8 D5:4 A4:4 | r:8 A4:8 C5:8 E5:8 F#5:8 E5:8 C5:8 A4:8 | F#4:8 G4:8 A4:8 C5:8 B4:4 r:4 |
    r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:2 | r:4 A4:2 G4:8 r:8 | E4:4. D4:8~ D4:2 |
    r:4 D4:2 E4:8 r:8 | G4:4. A4:8~ A4:8 C5:4 A4:8 | B4:4 B4:4 A4:8 B4:8 A4:4 | D5:2 r:8 C5:4 G#4:8 |
    B4:4 B4:4 A4:8 G4:8 A4:8 G4:8~ | G4:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb6 Gm7 | Cm7 F7 |
    Bb Dbdim7 | Cm7 F7 | Bb6 Bb7 | Eb6 Ebm6 |
    Bb F7 | Bb6 F7 | Bb6 Gm7 | Cm7 F7 |
    Bb Dbdim7 | Cm7 F7 | Bb6 Bb7 | Eb6 Ebm6 |
    Bb F7 | Bb6 A7 | D7 | Am7 D7 |
    G7 | Dm7 G7 | C7 | Gm7 C7 |
    Cm7 | F7 | Bb6 Gm7 | Cm7 F7 |
    Bb Dbdim7 | Cm7 F7 | Bb6 Bb7 | Eb6 Ebm7 |
    Bb Ab7 | G7 | C9 F7 | Bb6 F7 |
    Bb6 Gm7 | Cm7 F7 | Bb Dbdim7 | Cm7 F7 |
    Bb6 Bb7 | Eb6 Ebm6 | Bb F7 | Bb6 |
    D7 | Am7 D7 | G7 | Dm7 G7 |
    C7 | Gm7 C7 | Cm7 | F7 |
    Bb6 Gm7 | Cm7 F7 | Bb Dbdim7 | Cm7 F7 |
    Bb6 Bb7 | Eb6 Ebm7 | Bb Ab7 | G7 |
    C9 F7 | Bb6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Pont et fin", from: 19, to: 36 },
    { name: "Solo be-bop", from: 37, to: 52 },
    { name: "Dernière phrase", from: 53, to: 62 },
  ],
};
