import type { SongSource } from "../core/notation";

/**
 * « My Ideal » (Richard Whiting et Newell Chase, 1930), en fa écrit (la♭ réel), en ballade : le couplet, le refrain,
 * puis une fin prolongée. Contrôle : docs/sources.md.
 */
export const myideal: SongSource = {
  id: "myideal",
  title: "My Ideal",
  credit: "Richard Whiting et Newell Chase, 1930",
  level: "Facile",
  mood: "Ballade rêveuse",
  preview: { from: 15, to: 22 },
  reed: "2",
  bpm: 84,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | C5:8 D5:8 E5:8 F5:8 E5:8 D5:8 C5:4 | A4:8 Bb4:8 C5:8 D5:8 C5:8 Bb4:8 A4:8 D4:8 |
    G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | F4:1 | Bb4:8 C5:8 Bb4:8 C5:8~ C5:4 C5:4 | D5:1 |
    C5:8 D5:8 E5:8 F5:8 E5:8 D5:8 C5:4 | B4:8 C5:8 D5:8 E5:8 D5:8 C5:8 B4:8 B4:8 | A4:8 B4:8 A4:8 C5:8~ C5:4 C5:4 | A4:1 |
    G4:8 A4:8 G4:8 A4:8~ A4:4 A4:4 | C5:1 | D5:8 C5:8 A4:8 F4:8 E5:4. D5:8 | C5:8 Bb4:8 C5:8 Bb4:8~ Bb4:4. D4:8 |
    Bb4:8 A4:8 Bb4:8 A4:8~ A4:4 D4:4 | A4:1 | A4:8 G4:8 E4:8 C4:8 Bb4:4. A4:8 | C5:8 A4:8 C5:8 A4:8~ A4:2 |
    F4:8 G4:8 A4:8 C5:8 D5:8 D5:4. | Db5:8 Ab4:8 Bb4:8 C5:8~ C5:2 | D5:8 C5:8 A4:8 F4:8 E5:4. D5:8 | C5:8 Bb4:8 C5:8 Bb4:8~ Bb4:4. D4:8 |
    Bb4:8 A4:8 Bb4:8 A4:8~ A4:4 D4:4 | D5:2. D4:4 | A4:8 G4:8 F4:8 D4:8 C5:4. Bb4:8 | A4:8 C5:8 E5:8 D5:8 C5:8 F5:8 F4:8 D4:8 |
    G4:2 A4:2 | C5:1 | G4:2 A4:2 | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab/Eb Eb7 | Ab/C F7 |
    Bbm Eb7 | Ab | Bbm7 Ebaug | Ab Ebaug |
    Ab/Eb Eb7 | Fm Cm | Cm Cm7 | F7 |
    Eb Bb7 | Bbm7 Ebaug | Abmaj7 F7 | Bbm7 |
    F#7 F7 | Bb7 | Bbm7 Eb7 | Eb7 C7 |
    Fm7 Bb7 | E7 Eb7 | Abmaj7 F7 | Bbm7 |
    F#7 F7 | Bb7 | Bbm7 Bbm7b5 | Ab/Eb F7 |
    Bbm7 Eb7 | Abmaj7 | Bbm Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 32 },
  ],
};
