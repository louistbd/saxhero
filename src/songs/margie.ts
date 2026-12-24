import type { SongSource } from "../core/notation";

/**
 * « Margie » (Con Conrad et J. Russel Robinson, 1920), en fa écrit (la♭ réel), façon Nouvelle-Orléans : le refrain, puis
 * sa dernière phrase. Contrôle : docs/sources.md.
 */
export const margie: SongSource = {
  id: "margie",
  title: "Margie",
  credit: "Con Conrad et J. Russel Robinson, 1920",
  level: "Moyen",
  mood: "Fanfare pour Margie",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:4 C5:4 C5:4 C5:4 | C5:1 | A4:1 |
    r:4 C5:4 B4:4 C5:4 | D5:4 C5:4 A4:4 G4:4 | F4:1 | D4:1 |
    r:4 F4:4 E4:4 F4:4 | Bb4:4 F4:4 G4:4 G#4:4 | A4:2 C5:2 | B4:2 C5:2 |
    D5:4 C5:4 A4:4 F#4:4~ | F#4:2. r:4 | G4:2 D5:2 | C#5:2 D5:2 |
    E5:4 D5:4 Bb4:4 G4:4 | D5:4 C5:4 B4:4 Bb4:4 | C5:1 | A4:1 |
    r:4 C5:4 B4:4 C5:4 | D5:4 C5:4 A4:4 G4:4 | F4:2 Bb4:2 | F4:2 G4:2 |
    A4:1~ | A4:4 r:4 A4:4 Bb4:4 | C5:4 F5:4 E5:4 F5:4 | C5:2 A4:4 Bb4:4 |
    C5:4 D5:4 C5:4 D5:4 | E5:2. D5:4 | Bb4:2 Bb4:2 | Bb4:4 A4:2 G4:4 |
    F4:1~ | F4:2. r:4 | C5:4 F5:4 E5:4 F5:4 | C5:2 A4:4 Bb4:4 |
    C5:4 D5:4 C5:4 D5:4 | E5:2. D5:4 | Bb4:2 Bb4:2 | Bb4:4 A4:2 G4:4 |
    F4:1~ | F4:2. r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab | Ab |
    Ab | Ab7 Abaug | Db6 | Db6 |
    Db6 | Db6 | Ab | Abdim7 Ab |
    F7 | F7 | Bb7 | Bbdim7 Bb7 |
    Eb7 | Eb7 | Ab | Ab |
    Ab | Ab7 Abaug | Db | Db |
    C Ebdim7 | C7/E Eb7 | Ab | Eb7 |
    Ab | Cm7 F7 | Bbm7 | Eb7 |
    Ab Db7 | Ab | Ab | Eb7 |
    Ab | Cm7 F7 | Bbm7 | Eb7 |
    Ab Db7 | Ab`,
  arrangement: `drums | drums+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
