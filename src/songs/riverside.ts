import type { SongSource } from "../core/notation";

/**
 * « Down by the Riverside », chant traditionnel, en fa écrit (la♭ réel) : couplet, refrain, solo écrit pour le jeu, puis
 * le couplet en fanfare. Contrôle : docs/sources.md.
 */
export const riverside: SongSource = {
  id: "riverside",
  title: "Down by the Riverside",
  credit: "Negro spiritual, imprimé en 1918",
  level: "Difficile",
  mood: "Hard bop",
  preview: { from: 19, to: 26 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:2. G#4:4 | A4:4 C4:4 D4:4 F4:4 | F4:8 F4:4 A4:8~ A4:2 |
    r:4 A4:4 A4:4. G#4:8 | A4:8 G4:4 F4:8~ F4:2 | r:4 G4:4 G4:4. F#4:8 | G4:8 F4:4 E4:8~ E4:2 |
    r:4 A4:4 A4:4. G#4:8 | A4:8 G4:4 F4:8~ F4:4 A4:8 G#4:8 | A4:4 C4:4 D4:4 F4:4 | F4:8 F4:4 A4:8~ A4:2 |
    r:4 A4:4 A4:4. G#4:8 | A4:8 G4:4 F4:8~ F4:2 | A4:4 G4:2 Bb4:4 | A4:2 G4:2 |
    F4:1~ | F4:4 F4:4 G4:4 A4:4 | r:4 Bb4:4 Bb4:8 Bb4:4. | Bb4:4 F4:4 G4:4 G#4:4 |
    A4:4 A4:4 A4:8 G4:4. | F4:1 | A4:4 G4:2. | F4:2 G4:2 |
    A4:1~ | A4:4 F4:4 G4:4 A4:4 | r:4 Bb4:4 Bb4:8 Bb4:4. | Bb4:4 F4:4 G4:4 G#4:4 |
    A4:4 A4:4 A4:8 G4:4. | F4:2. F4:4 | A4:4 G4:2 G4:4 | A4:2 B4:2 |
    C5:1~ | C5:2. r:4 | r:8 C5:8 D5:8 F5:8 Eb5:4 C5:4 | A4:8 C5:8 D5:8 C5:8 A4:4 F4:4 |
    r:8 F4:8 A4:8 C5:8 D5:8 C5:8 A4:8 G4:8 | Ab4:8 A4:8 F4:4 r:2 | r:4 D5:4 Bb4:8 D5:8 F5:4 | E5:8 D5:8 Bb4:8 G4:8 E4:4 G4:4 |
    A4:8 C5:8 F5:4 Eb5:8 C5:8 A4:4 | Bb4:8 G4:8 Bb4:8 D5:8 C5:4 r:4 | r:8 F5:8 Eb5:8 C5:8 A4:8 C5:8 D5:4 | F5:4 D5:8 C5:8 A4:2 |
    r:8 C5:8 A4:8 F4:8 Ab4:8 A4:8 C5:4 | Eb5:4 C5:8 A4:8 F4:2 | G4:8 Bb4:8 D5:8 F5:8 E5:4 D5:4 | C5:8 Bb4:8 G4:8 E4:8 F4:4 G4:4 |
    A4:4 F4:4 r:2 | r:2. G#4:4 | A4:4 C4:4 D4:4 F4:4 | F4:8 F4:4 A4:8~ A4:2 |
    r:4 A4:4 A4:4. G#4:8 | A4:8 G4:4 F4:8~ F4:2 | A4:4 G4:2 Bb4:4 | A4:2 G4:2 |
    F4:4 A4:8 C5:8 D5:4 C5:4 | F5:1`,
  chords: `Ab7 | Ab7 | Ab6 | Ab6 |
    Ab6 Fm7 | Ab6 | Bbm7 | Eb7 |
    Ab6 Fm7 | Bbm7 Eb7 | Ab6 | Ab6 |
    Ab6 Fm7 | Ab7 | Bbm7 | Eb7 |
    Ab6 Db7 | Ab7 | Db6 | Ddim7 |
    Ab6 | Fm7 | Eb7 | Eb7 |
    Ab6 | Ab7 | Db6 | Ddim7 |
    Ab6 | Fm7 | Bb7 | Bb7 |
    Eb7 | Eb7 | Ab6 | Ab6 |
    Ab6 Fm7 | Ab6 | Bbm7 | Eb7 |
    Ab6 Fm7 | Bbm7 Eb7 | Ab6 | Ab6 |
    Ab6 Fm7 | Ab7 | Bbm7 | Eb7 |
    Ab6 Db7 | Ab7 | Ab6 | Ab6 |
    Ab6 Fm7 | Ab7 | Bbm7 | Eb7 |
    Ab6 Eb7 | Ab6`,
  arrangement: `shout | shout+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout |
    shout+ | end`,
  horns: `[C4 Gb4]:4 r:8 [C4 Gb4]:8 r:2 | [C4 Gb4]:4 r:8 [Db4 F4]:4 [C4 Gb4]:4. | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:2 r:8 [Ab3 F4]:4. | [Ab3 F4]:4 r:4 r:2 |
    r:2 r:8 [C4 Eb4]:4. | [Ab3 Eb4]:4 r:4 r:2 | r:1 | [Bb3 G4]:4 r:8 [Bb3 G4]:8 r:2 |
    r:1 | [C4 Gb4]:2 r:2 | r:2 r:8 [Ab3 F4]:4. | [Ab3 F4]:4 r:4 r:2 |
    r:2 r:8 [C4 Eb4]:4. | [Ab3 Eb4]:4 r:4 r:2 | r:1 | [Bb3 G4]:4 r:8 [Bb3 G4]:8 r:2 |
    r:1 | [C4 Gb4]:2 r:2 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | [C4 Eb4]:4 r:4 r:2 | r:2 [C4 Eb4]:2 |
    [C4 Eb4]:4 r:4 r:2 | [C4 Gb4]:1 | [Db4 F4]:1 | [Db4 G4]:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | [C4 F4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Couplet", from: 2, to: 18 },
    { name: "Refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 50 },
    { name: "Dernier couplet", from: 51, to: 58 },
  ],
};
