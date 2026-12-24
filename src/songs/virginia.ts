import type { SongSource } from "../core/notation";

/**
 * « I'm Coming Virginia » (Donald Heywood, 1927), en fa écrit (la♭ réel), en swing : le couplet en mineur, puis le
 * refrain entier. Contrôle : docs/sources.md.
 */
export const virginia: SongSource = {
  id: "virginia",
  title: "I'm Coming Virginia",
  credit: "Donald Heywood, 1927",
  level: "Moyen",
  mood: "Swing du retour au pays",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 116,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 Ab4:8 F4:8 Ab4:8 F4:8 G4:4 | F4:4. C5:8 C5:2 |
    r:4 Ab4:8 F4:8 Ab4:8 F4:8 G4:4 | F4:1~ | F4:4 F4:8 G4:8 Ab4:8 F4:8 G4:8 Ab4:8 | C5:4. C5:8 C5:2~ |
    C5:4 C5:8 D5:8 Eb5:8 C5:8 D5:4 | C5:1~ | C5:4 Ab4:8 F4:8 Ab4:8 F4:8 G4:4 | F4:4. C5:8 C5:2 |
    r:4 Ab4:8 F4:8 Ab4:8 F4:8 G4:4 | F4:1~ | F4:4 F4:8 G4:8 Ab4:8 F4:8 G4:8 Ab4:8 | C5:4. C5:8 C5:2~ |
    C5:4 C5:8 D5:8 Eb5:8 C5:8 D5:4 | C5:1~ | C5:4 C5:4 D5:8 C5:8 D5:4 | F5:4. F5:8~ F5:2~ |
    F5:4 C5:4 D5:8 C5:8 D5:4 | A4:1~ | A4:4 A4:4 A4:8 F4:8 A4:4 | F4:4. F4:8~ F4:2~ |
    F4:4 F4:4 A4:8 F4:8 A4:4 | F4:1~ | F4:4 C5:4 D5:8 C5:8 D5:4 | F5:4. F5:8~ F5:2~ |
    F5:4 C5:4 D5:8 C5:8 D5:4 | E5:1~ | E5:4 A4:4 B4:4 C5:4 | D5:8 D5:4 D5:8~ D5:4 E5:4 |
    C5:8 C5:4 C5:8~ C5:4 D5:4 | Bb4:8 Bb4:4 Bb4:8~ Bb4:4 C5:4 | A4:4 F4:4 A4:8 F4:8 A4:4 | G4:4. G4:8~ G4:2~ |
    G4:4 F4:4 A4:8 F4:8 A4:4 | G4:1~ | G4:4 C5:4 D5:8 C5:8 D5:4 | F5:4. D5:8~ D5:2~ |
    D5:4 F4:4 A4:8 F4:8 A4:4 | F4:1~ | F4:2 r:2`,
  chords: `Abm | Dbm Eb7 | Abm Eb7 | Abm |
    Abm Eb7 | Abm | Abm | Eb/G Ebm/F# |
    F7 Bb7 | Ebm | Abm Eb7 | Abm |
    Abm Eb7 | Abm | Abm | Eb/G Ebm/F# |
    F7 Bb7 | Ebm | Eb7 | Ab Dbm |
    Ab Ab7 | Fm C7 | Fm Ab7 | Db B7 |
    Bb7 Eb7 | Ab | Ab Eb7 | Ab Dbm |
    Ab Fm7 | Cm G7 | Cm | Abdim7 G7 |
    Ebm6/F# F7 | Dbm/E Eb7 | Ab Ab7 | Db |
    Db | Dbm | Eb7 | Db B7 |
    Bb7 Eb7 | Ab Db7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light | light | light |
    light | light | light | light |
    light | light+ | break | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | break | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Couplet", from: 3, to: 18 },
    { name: "Refrain", from: 19, to: 43 },
  ],
};
