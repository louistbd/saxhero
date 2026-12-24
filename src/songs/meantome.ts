import type { SongSource } from "../core/notation";

/**
 * « Mean to Me » (Fred Ahlert, 1929), en fa écrit (la♭ réel), en swing : le refrain, puis sa dernière phrase. Contrôle :
 * docs/sources.md.
 */
export const meantome: SongSource = {
  id: "meantome",
  title: "Mean to Me",
  credit: "Fred Ahlert, 1929",
  level: "Moyen",
  mood: "Swing boudeur",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 112,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. G#4:4 | A4:4 C4:8 D4:8~ D4:2 | Bb4:4. D4:8~ D4:8 D#4:8 E4:4 |
    C5:4 E4:8 F4:8~ F4:2 | D5:4. F4:8~ F4:8 G4:8 G#4:4 | A4:4 C4:8 D4:8~ D4:2 | Bb4:8 C5:8 Bb4:8 C5:8~ C5:4 A4:4 |
    G4:4 F4:2. | G4:8 A4:8 G4:8 C5:8~ C5:2 | A4:4 C4:8 D4:8~ D4:2 | Bb4:4. D4:8~ D4:8 D#4:8 E4:4 |
    C5:4 E4:8 F4:8~ F4:2 | D5:4. F4:8~ F4:8 G4:8 G#4:4 | A4:4 C4:8 D4:8~ D4:2 | Bb4:8 C5:8 Bb4:8 C5:8~ C5:4 A4:4 |
    G4:4 F4:2. | r:4 D5:4 D5:4 C5:4 | C5:2 Bb4:2 | r:4 D5:8 D5:8~ D5:8 Db5:8 C5:4 |
    Bb4:1~ | Bb4:4 Bb4:4 Bb4:4 A4:4 | A4:2 G4:2 | r:4 Bb4:4 Bb4:4 A4:4 |
    A4:4. D4:8~ D4:8 E4:8 F4:4 | G4:2 G#4:2 | A4:4 C4:8 D4:8~ D4:2 | Bb4:4. D4:8~ D4:8 D#4:8 E4:4 |
    C5:4 E4:8 F4:8~ F4:2 | D5:4. F4:8~ F4:8 G4:8 G#4:4 | A4:4 C4:8 D4:8~ D4:8 F4:8 A4:4 | C5:2. A4:4 |
    A4:4 F4:2.~ | F4:4 r:4 r:2 | A4:4 C4:8 D4:8~ D4:2 | Bb4:4. D4:8~ D4:8 D#4:8 E4:4 |
    C5:4 E4:8 F4:8~ F4:2 | D5:4. F4:8~ F4:8 G4:8 G#4:4 | A4:4 C4:8 D4:8~ D4:8 F4:8 A4:4 | C5:2. A4:4 |
    A4:4 F4:2.~ | F4:4 r:4 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 Fm7 | Bbm7 Eb7 |
    Abmaj7 Fm7 | Dbmaj7 F#7 | Cm7 F7 | Bbm7 Eb7 |
    Cm7 Fm7 | Bb7 Eb7 | Abmaj7 Fm7 | Bbm7 Eb7 |
    Abmaj7 Fm7 | Dbmaj7 F#7 | Cm7 F7 | Bbm7 Eb7 |
    Abmaj7 | Bb7 Eb7 | Dbmaj7 | Ebm7 Ab7 |
    Dbmaj7 | Cm7b5 F7 | Bbm7 | C7 F7 |
    Bb7 | Eb7 | Abmaj7 Fm7 | Bbm7 Eb7 |
    Cm7 Fm7 | Dbmaj7 F#7 | Abmaj7 F7 | Bbm7 Eb7 |
    Abmaj7 | Bbm7 Eb7 | Abmaj7 Fm7 | Bbm7 Eb7 |
    Cm7 Fm7 | Dbmaj7 F#7 | Abmaj7 F7 | Bbm7 Eb7 |
    Abmaj7 | Bbm7 Eb7`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
