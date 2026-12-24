import type { SongSource } from "../core/notation";

/**
 * « Crazy Rhythm » (Joseph Meyer et Roger Wolfe Kahn, 1928), en sol écrit (si♭ réel), en hard bop : le refrain, puis sa
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const crazyrhythm: SongSource = {
  id: "crazyrhythm",
  title: "Crazy Rhythm",
  credit: "Joseph Meyer et Roger Wolfe Kahn, 1928",
  level: "Moyen",
  mood: "Hard bop déréglé",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 |
    r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 A4:4. |
    G4:1~ | G4:4 r:4 r:2 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 |
    r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 A4:4. |
    G4:1~ | G4:4 A4:4 B4:4 C5:4 | r:8 D5:4 D5:8 B4:4 B4:4 | B4:4 B4:8 C5:8~ C5:8 D5:4. |
    D5:8 C5:4 D5:8 C5:4 B4:4 | A4:1 | r:8 C5:4 C5:8 B4:4 B4:4 | A4:4 A4:8 B4:8~ B4:8 C5:4. |
    C5:8 B4:4 C5:8 B4:2 | B4:8 A4:4 B4:8 A4:2 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 |
    r:8 B4:4 B4:8 A4:4 A4:4 | G#4:4 G#4:8 A4:8~ A4:8 A4:8 r:4 | r:8 E5:4 E5:8 D5:4 D5:4 | C#5:4 C#5:8 D5:8~ D5:8 B4:4. |
    G4:1~ | G4:2. r:4 | r:8 A4:4 A4:8 G4:4 G4:4 | F#4:4 F#4:8 G4:8~ G4:8 G4:8 r:4 |
    r:8 B4:4 B4:8 A4:4 A4:4 | G#4:4 G#4:8 A4:8~ A4:8 A4:8 r:4 | r:8 E5:4 E5:8 D5:4 D5:4 | C#5:4 C#5:8 D5:8~ D5:8 B4:4. |
    G4:1~ | G4:2. r:4`,
  chords: `Bb Gm7 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Bbmaj7 | Bbmaj7/D Dbdim7 | Cm7 | F7 |
    Bb6 | Cm7 F7 | Bbmaj7 | Bbmaj7 |
    Bbmaj7 | Bbmaj7/D Dbdim7 | Cm7 | F7 |
    Bb6 | Bb6 F7 | Fm7 | Bb7 |
    Eb Bb7 | Eb | Ebm | Ab9 |
    G7 | C7 F7 | Bbmaj7 | Bbmaj7 |
    C7 | C7 | F7 | F7 |
    Bb6 | Bb | Bbmaj7 | Bbmaj7 |
    C7 | C7 | F7 | F7 |
    Bb6 | Bb`,
  arrangement: `drums | drums+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | break | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | break+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
