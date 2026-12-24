import type { SongSource } from "../core/notation";

/**
 * « Royal Garden Blues » (Clarence Williams et Spencer Williams, 1919), en fa écrit (la♭ réel), façon Nouvelle-Orléans :
 * deux blues, le passage qui change de ton, puis le dernier blues. Contrôle : docs/sources.md.
 */
export const royalgarden: SongSource = {
  id: "royalgarden",
  title: "Royal Garden Blues",
  credit: "Clarence Williams et Spencer Williams, 1919",
  level: "Difficile",
  mood: "Blues de jardin",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:4 A4:8 F4:8 Bb4:8 C5:4 r:8 | A4:4 A4:8 F4:8 Bb4:8 C5:4 Bb4:8 |
    A4:4 A4:8 F4:8 Bb4:8 C5:4 Bb4:8 | A4:8 F4:4 G4:8~ G4:4 r:4 | G4:4 G4:8 F4:8 G4:8 A4:4. | G4:4 G4:8 F4:8 G4:8 A4:4. |
    G4:4 G4:8 F4:8 G4:8 A4:4 F4:8 | G4:8 F4:4 D4:8~ D4:2 | C4:2 D4:4 D#4:4 | E4:4 Ab4:4 A4:8 G4:4. |
    F4:1~ | F4:4 r:4 r:2 | A4:4 A4:8 F4:8 Bb4:8 C5:4 Bb4:8 | A4:4 A4:8 F4:8 Bb4:8 C5:8 C5:8 Bb4:8 |
    A4:4 A4:8 F4:8 Bb4:8 C5:4 Bb4:8 | A4:8 F4:4 G4:8~ G4:4 r:4 | G4:4 G4:8 F4:8 G4:8 A4:4. | G4:4 G4:8 F4:8 G4:8 A4:4. |
    G4:4 G4:8 F4:8 G4:8 A4:4 F4:8 | G4:8 F4:4 D4:8~ D4:2 | C4:2 D4:4 D#4:4 | E4:4 Ab4:4 A4:8 G4:4. |
    F4:1~ | F4:4 r:4 r:2 | C5:8t D5:8t C5:8t A4:8 F4:8 Eb4:4 r:4 | C5:8t D5:8t C5:8t A4:8 F4:8 Eb4:4 r:4 |
    C5:8t D5:8t C5:8t A4:8 F4:8 Eb4:4 r:4 | r:1 | r:4 G4:8 F4:8 G4:4 r:4 | r:8 C#4:8 D4:8 F4:8 Ab4:8 G4:4. |
    F4:1~ | F4:8 G4:8 G#4:8 A4:8 E5:8 D5:4. | C5:1~ | C5:8 D#4:8 E4:8 Bb4:8~ Bb4:4 A4:4 |
    F4:1~ | F4:2. r:4 | F4:4 F4:4 G4:8 A4:4. | F4:4 F4:4 G4:8 A4:4. |
    F4:4 F4:4 G4:8 A4:4. | F4:4 r:4 r:2 | Bb4:4 r:4 Bb4:8 C5:8 C#5:8 D5:8 | Bb4:8 Bb4:4 Bb4:8~ Bb4:4 r:4 |
    Bb4:4 r:4 Bb4:8 C5:8 C#5:8 D5:8 | Bb4:8 Bb4:4 Bb4:8~ Bb4:4 r:4 | Bb4:4 r:4 Bb4:8 C5:8 C#5:8 D5:8 | Bb4:8 Bb4:4 Bb4:8~ Bb4:4 r:4 |
    Bb4:4 r:4 Bb4:8 C5:8 C#5:8 D5:8 | G4:8 G4:4 G4:8~ G4:4 r:4 | G4:4 r:4 Bb4:8 C5:8 C#5:8 D5:8 | F4:8 F4:4 F4:8~ F4:8 r:8 r:4 |
    Bb4:4 r:4 Bb4:4 r:4 | C5:4 Bb4:4 Bb4:4 r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab Dbm | Ab Dbm |
    Ab Dbm | Ab Ab9 | Db6 Abaug | Db6 Abaug |
    Db6 Abaug | Dbdim7 Db7 | Eb7 Ebdim7 | Eb7 |
    Ab | Ab Eb7 | Ab Dbm | Ab Dbm |
    Ab Dbm | Ab Ab9 | Db6 Abaug | Db6 Abaug |
    Db6 Abaug | Db Db7 | Eb7 Ebdim7 | Eb7 |
    Ab | Ab Eb7 | Ab Ab7 | Ab Ab7 |
    Ab Ab7 | Eb7 | Db6 | Db6 Eb7 |
    Ab | Ab Abm7b5 | Eb7/Bb | Eb7 |
    Ab | Ab Eb7 | Ab7 | Db |
    Dbm | Ab Ab7 | Db | Db |
    Db | Db7 | F# | F#m |
    Db | Bb7 | Eb7 | Ab7 |
    Db F#m6 | Db`,
  arrangement: `drums | drums+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 54 },
  ],
};
