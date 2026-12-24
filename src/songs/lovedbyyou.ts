import type { SongSource } from "../core/notation";

/**
 * « I Wanna Be Loved by You » (Herbert Stothart et Harry Ruby, 1928), en do écrit (mi♭ réel), en swing : le refrain,
 * puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const lovedbyyou: SongSource = {
  id: "lovedbyyou",
  title: "I Wanna Be Loved by You",
  credit: "Herbert Stothart et Harry Ruby, 1928",
  level: "Moyen",
  mood: "Swing coquin",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 G4:4 A4:8 Ab4:8 G4:4 | D5:4 Db5:4 C5:4 A4:4 |
    Ab4:4 G4:4 Ab4:8 Ab4:8 G4:4 | C4:4 C4:4 C4:2 | r:4 G4:4 A4:8 Ab4:8 G4:4 | B4:4 B4:4 B4:4. G4:8 |
    C5:8 D5:4 C5:8~ C5:2 | A4:8 A4:4 A#4:8 B4:4 r:4 | r:4 G4:4 A4:8 Ab4:8 G4:4 | D5:4 Db5:4 C5:4 A4:4 |
    Ab4:4 G4:4 Ab4:8 Ab4:8 G4:4 | C4:4 C4:4 C4:2 | r:4 G4:4 A4:8 Ab4:8 G4:4 | B4:4 B4:4 B4:4. G4:8 |
    C5:4 r:4 E5:8 C5:4 D5:8 | C5:4 C5:4 D5:8 Db5:8 C5:4 | A4:4 C5:2.~ | C5:4 C5:4 D5:8 Db5:8 C5:4 |
    C5:4 G4:4~ G4:2~ | G4:4 C5:4 D5:8 Db5:8 C5:4 | A4:4 C5:2 A4:4 | C5:2 E5:4 C5:4 |
    G4:4 G4:8 G4:8~ G4:8 A4:8 B4:4 | D4:8 D4:4 E4:8 G4:4 r:4 | r:4 G4:4 A4:8 Ab4:8 G4:4 | D5:4 Db5:4 C5:4 A4:4 |
    Ab4:4 G4:4 Ab4:8 Ab4:8 G4:4 | C4:4 C4:4 C4:2 | r:4 G4:4 A4:8 Ab4:8 G4:4 | B4:4 B4:4 B4:4. G4:8 |
    C5:8 D5:4 C5:8~ C5:2 | A4:8 A4:4 A#4:8 B4:4 r:4 | r:4 G4:4 A4:8 Ab4:8 G4:4 | D5:4 Db5:4 C5:4 A4:4 |
    Ab4:4 G4:4 Ab4:8 Ab4:8 G4:4 | C4:4 C4:4 C4:2 | r:4 G4:4 A4:8 Ab4:8 G4:4 | B4:4 B4:4 B4:4. G4:8 |
    C5:4 r:4 E5:8 C5:4 D5:8 | C5:2 r:2`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb | Eb |
    Ebaug C7 | F7 | Bb7 Edim7 | Bb7 |
    Eb | F7 Bb7 | Eb | Eb |
    Ebaug C7 | F7 | Bb7 Edim7 | Bb7 |
    Eb | Eb Eb7 | Ab | Abm |
    Eb Cm7 | Eb7 | Ab Cm7/G | F7 |
    Bb7 C9 | F7 Bb7 | Eb | Eb |
    Ebaug C7 | F7 | Bb7 Edim7 | Bb7 |
    Eb | F7 Bb7 | Eb | Eb |
    Ebaug C7 | F7 | Bb7 Edim7 | Bb7 |
    Eb | Eb`,
  arrangement: `light | light+ | light | light |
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
