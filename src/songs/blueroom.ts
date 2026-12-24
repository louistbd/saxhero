import type { SongSource } from "../core/notation";

/**
 * « Blue Room » (Richard Rodgers, 1926), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const blueroom: SongSource = {
  id: "blueroom",
  title: "Blue Room",
  credit: "Richard Rodgers, 1926",
  level: "Moyen",
  mood: "Swing en chambre bleue",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C4:4 F4:2 D4:4 | C4:4 G4:2 D4:4 |
    C4:4 A4:2 D4:4 | C4:4 Bb4:2 D4:4 | C4:4 C5:4 C5:4 C5:4 | C5:8 D5:8 Bb4:2 G4:4 |
    F4:4 F4:4 F4:8 G4:8 A4:4 | C4:2. r:4 | C4:4 F4:2 D4:4 | C4:4 G4:2 D4:4 |
    C4:4 A4:2 D4:4 | C4:4 Bb4:2 D4:4 | C4:4 C5:4 C5:4 C5:4 | C5:8 D5:8 Bb4:2 G4:4 |
    F4:4 F4:4 F4:8 G4:8 A4:8 G4:8 | F4:2. r:4 | E4:4 F4:4 G4:4 A4:4 | Bb4:4 C5:4 D5:4 E5:4 |
    r:4 F5:4 F5:8 E5:8 D5:4 | C5:2 D5:2 | r:4 E5:4 E5:8 D5:8 C5:4 | Bb4:2 C5:2 |
    r:4 A4:4 A4:8 G4:8 F4:4 | C4:2. r:4 | C4:4 F4:2 D4:4 | C4:4 G4:2 D4:4 |
    C4:4 A4:2 D4:4 | C4:4 Bb4:2 D4:4 | C4:4 C5:4 C5:4 C5:4 | C5:8 F5:8 Bb4:2 A4:8 G4:8 |
    F4:4 F4:4 F4:8 G4:8 A4:8 G4:8 | F4:1 | C4:4 F4:2 D4:4 | C4:4 G4:2 D4:4 |
    C4:4 A4:2 D4:4 | C4:4 Bb4:2 D4:4 | C4:4 C5:4 C5:4 C5:4 | C5:8 F5:8 Bb4:2 A4:8 G4:8 |
    F4:4 F4:4 F4:8 G4:8 A4:8 G4:8 | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab6 Fm7 | Bbm7 Eb7 |
    Abmaj7 Fm7 | Bbm7 Eb7 | Abmaj7 Ab7 | Dbmaj7 Bbm7 |
    Ab6 Bb7 | Bbm7 Eb7 | Ab6 Fm7 | Bbm7 Eb7 |
    Abmaj7 Fm7 | Bbm7 Eb7 | Abmaj7 Ab7 | Dbmaj7 Bbm7 |
    Ab Eb7 | Ab | Eb7 | Eb7 |
    Abmaj7 | Abmaj7 | Eb7 | Bbm7 Eb7 |
    Fm7 Bb7 | Bbm7 Eb7 | Ab6 | Eb7 |
    Abmaj7 Fm7 | Bbm7 Eb7 | Abmaj7 Ab7 | Dbmaj7 Bbm7 |
    Ab Eb7 | Ab | Ab6 | Eb7 |
    Abmaj7 Fm7 | Bbm7 Eb7 | Abmaj7 Ab7 | Dbmaj7 Bbm7 |
    Ab Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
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
