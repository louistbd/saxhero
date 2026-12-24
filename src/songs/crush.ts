import type { SongSource } from "../core/notation";

/**
 * « I've Got a Crush on You » (George Gershwin, 1928), en sol écrit (si♭ réel), en swing : le refrain, joué deux fois.
 * Contrôle : docs/sources.md.
 */
export const crush: SongSource = {
  id: "crush",
  title: "I've Got a Crush on You",
  credit: "George Gershwin, 1928",
  level: "Moyen",
  mood: "Swing qui en pince",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2 r:8 D4:8 E4:8 F4:8 | F#4:4 A4:8 F#4:8~ F#4:2 | E4:8 G4:4 B4:8~ B4:2 |
    F#4:8 F#4:8 A4:8 A4:8 F#4:8 F#4:4. | E4:8 G4:4 B4:8~ B4:4. A4:8 | D5:4 B4:8 A4:8~ A4:8 G4:8 B4:4 | F#4:4. E4:8~ E4:8 A4:8 B4:8 A4:8 |
    F#4:4. E4:8~ E4:8 A4:8 B4:8 A4:8 | B4:4. A4:8~ A4:2 | F#4:4 A4:8 F#4:8~ F#4:2 | E4:8 G4:4 B4:8~ B4:2 |
    F#4:8 F#4:8 A4:8 A4:8 F#4:8 F#4:4. | E4:8 G4:4 C5:8~ C5:4. B4:8 | D5:4 B4:8 A4:8 A4:8 G4:8 B4:4 | F#4:2. r:4 |
    B3:4 D4:4 E4:4 G4:4 | B4:4 A#4:8 B4:8~ B4:8 A#4:8 B4:4 | G4:1~ | G4:2 r:8 D4:8 E4:8 F4:8 |
    F#4:4 A4:8 F#4:8~ F#4:2 | E4:8 G4:4 B4:8~ B4:2 | F#4:8 F#4:8 A4:8 A4:8 F#4:8 F#4:4. | E4:8 G4:4 B4:8~ B4:4. A4:8 |
    D5:4 B4:8 A4:8~ A4:8 G4:8 B4:4 | F#4:4. E4:8~ E4:8 A4:8 B4:8 A4:8 | F#4:4. E4:8~ E4:8 A4:8 B4:8 A4:8 | B4:4. A4:8~ A4:2 |
    F#4:4 A4:8 F#4:8~ F#4:2 | E4:8 G4:4 B4:8~ B4:2 | F#4:8 F#4:8 A4:8 A4:8 F#4:8 F#4:4. | E4:8 G4:4 C5:8~ C5:4. B4:8 |
    D5:4 B4:8 A4:8 A4:8 G4:8 B4:4 | F#4:2. r:4 | B3:4 D4:4 E4:4 G4:4 | B4:4 A#4:8 B4:8~ B4:8 A#4:8 B4:4 |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Dm7 Dbdim7 | Cm7 F13 |
    Dm7 Dbdim7 | Cm7 F13 | Bb Gm7 | C9 |
    Gm7 C9 | Cm7 Ebdim7 | Dm7 Dbdim7 | Cm7 F13 |
    Dm7 Dbdim7 | Cm7 Cm7b5 | Bb/F Gm7 | C13 |
    Bb/F Gm7 | C9 F13 | Bb Edim7 | Bb/F Bb |
    Dm7 Dbdim7 | Cm7 F13 | Dm7 Dbdim7 | Cm7 F13 |
    Bb Gm7 | C9 | Gm7 C9 | Cm7 Ebdim7 |
    Dm7 Dbdim7 | Cm7 F13 | Dm7 Dbdim7 | Cm7 Cm7b5 |
    Bb/F Gm7 | C13 | Bb/F Gm7 | C9 F13 |
    Bb Edim7 | Bb/F Bb`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 20 },
    { name: "Second refrain", from: 21, to: 38 },
  ],
};
