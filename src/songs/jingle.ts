import type { SongSource } from "../core/notation";

/**
 * James Lord Pierpont, 1857, en fa écrit (la♭ réel). Le refrain d'abord, celui que tout le monde chante : cinq notes,
 * fa sol la si♭ do. Le couplet descend au do grave ; un seul ré demande l'octave. Contrôle : docs/sources.md.
 */
export const jingle: SongSource = {
  id: "jingle",
  title: "Jingle Bells",
  credit: "James Lord Pierpont, 1857",
  level: "Facile",
  mood: "swing de Noël",
  preview: { from: 5, to: 12 },
  reed: "2",
  bpm: 140,
  beats: 4,
  beatUnit: 4,
  swing: 0.58,
  fifths: -1,
  style: "swing",
  melody: `r:1 | r:1 | r:1 | r:1 |
    A4:4 A4:4 A4:2 | A4:4 A4:4 A4:2 | A4:4 C5:4 F4:4. G4:8 | A4:1 |
    Bb4:4 Bb4:4 Bb4:4. Bb4:8 | Bb4:4 A4:4 A4:4 A4:8 A4:8 | A4:4 G4:4 G4:4 A4:4 | G4:2 C5:2 |
    A4:4 A4:4 A4:2 | A4:4 A4:4 A4:2 | A4:4 C5:4 F4:4. G4:8 | A4:1 |
    Bb4:4 Bb4:4 Bb4:4. Bb4:8 | Bb4:4 A4:4 A4:4 A4:8 A4:8 | C5:4 C5:4 Bb4:4 G4:4 | F4:2. r:4 |
    C4:4 A4:4 G4:4 F4:4 | C4:2. C4:8 C4:8 | C4:4 A4:4 G4:4 F4:4 | D4:2. r:4 |
    D4:4 Bb4:4 A4:4 G4:4 | E4:2. r:4 | C5:4 C5:4 Bb4:4 G4:4 | A4:2. r:4 |
    C4:4 A4:4 G4:4 F4:4 | C4:2. r:4 | C4:4 A4:4 G4:4 F4:4 | D4:2. D4:4 |
    D4:4 Bb4:4 A4:4 G4:4 | C5:4 C5:4 C5:4 C5:4 | D5:4 C5:4 Bb4:4 G4:4 | F4:2 C5:2 |
    A4:4 A4:4 A4:2 | A4:4 A4:4 A4:2 | A4:4 C5:4 F4:4. G4:8 | A4:1 |
    Bb4:4 Bb4:4 Bb4:4. Bb4:8 | Bb4:4 A4:4 A4:4 A4:8 A4:8 | A4:4 G4:4 G4:4 A4:4 | G4:2 C5:2 |
    A4:4 A4:4 A4:2 | A4:4 A4:4 A4:2 | A4:4 C5:4 F4:4. G4:8 | A4:1 |
    Bb4:4 Bb4:4 Bb4:4. Bb4:8 | Bb4:4 A4:4 A4:4 A4:8 A4:8 | C5:4 C5:4 Bb4:4 G4:4 | F4:1`,
  chords: `Ab6 | F7 | Bbm7 | Eb7 |
    Ab | Ab6 | Ab | Ab7 | Db6 | Ab6 | Bb7 | Eb7 | Ab | Ab6 | Ab | Ab7 | Db6 | Ab6 | Bbm7 Eb7 | Ab6 |
    Ab6 | Ab6 | Ab7 | Db6 | Bbm7 | Eb7 | Eb7 | Ab6 | Ab6 | Ab6 | Ab7 | Db6 | Bbm7 | Ab/Eb | Eb7 | Ab6 Eb7 |
    Ab | Ab6 | Ab | Ab7 | Db6 | Ab6 | Bb7 | Eb7 | Ab | Ab6 | Ab | Ab7 | Db6 | Ab6 | Bbm7 Eb7 | Ab6`,
  arrangement: `groove | groove | groove | break+ |
    light | light | light | light+ | light | light | light | light+ |
    groove | groove | groove | groove+ | groove | groove | groove | groove+ |
    light | light | light | light+ | light | light | light | light+ |
    groove | groove | groove | groove+ | groove | groove | shout | shout+ |
    shout | shout | shout | shout+ | shout | shout | shout | shout+ |
    shout | shout | shout | shout+ | shout | shout | shout | end`,
  horns: `r:4 [Ab3 F4]:4 r:8 [Ab3 F4]:4. | r:4 [A3 Eb4]:4 r:8 [A3 Eb4]:4. | [Bb3 F4]:4 [Ab3 Db4]:4 [Bb3 F4]:2 | [Bb3 G4]:4 r:4 r:2 |
    r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:4 [C4 Gb4]:8 r:8 r:8 [C4 Gb4]:4. | r:1 | r:1 | r:1 | r:4 [C4 F4]:8 [C4 F4]:8 r:8 [C4 F4]:4. |
    r:1 | r:4 [Ab3 C4]:4 r:8 [C4 F4]:4. | r:1 | r:4 [Ab3 F4]:4 r:8 [Bb3 F4]:4. | r:1 | r:4 [G3 Db4]:4 r:8 [G3 Db4]:4. | r:1 | r:4 [Ab3 Eb4]:4 r:8 [Ab3 Eb4]:4. |
    r:1 | r:4 [Ab3 C4]:4 r:8 [C4 F4]:4. | r:1 | r:4 [Ab3 F4]:4 r:8 [Bb3 F4]:4. | [Ab3 Db4]:1 | [Ab3 Eb4]:1 | [G3 Db4]:1 | r:4 [C4 F4]:4 r:8 [Db4 G4]:4. |
    r:2 r:8 [Ab4 C5]:8 r:4 | r:2 r:8 [Ab4 C5]:8 r:4 | [Ab3 Eb4]:1 | r:4 [C4 Gb4]:8 r:8 r:8 [C4 Gb4]:4. |
    [Bb3 F4]:1 | [C4 F4]:1 | [Ab3 D4]:2 [Ab3 F4]:2 | r:4 [Bb3 G4]:4 r:8 [Db4 G4]:4. |
    r:2 r:8 [Ab4 C5]:8 r:4 | r:2 r:8 [Ab4 C5]:8 r:4 | [Ab3 Eb4]:1 | r:4 [C4 Gb4]:8 r:8 r:8 [C4 Gb4]:4. |
    [Bb3 F4]:1 | [C4 F4]:1 | [Ab3 F4]:2 [Db4 G4]:2 | [C4 F4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Refrain", from: 5, to: 20 },
    { name: "Couplet", from: 21, to: 36 },
    { name: "Grand refrain", from: 37, to: 52 },
  ],
};
