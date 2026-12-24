import type { SongSource } from "../core/notation";

/**
 * Hymne à la joie (Beethoven, neuvième symphonie, 1824), en fa écrit (la♭ réel) : presque tout en notes voisines, de
 * fa à do, avec un do grave à la fin d'une phrase. Contrôle : docs/sources.md.
 */
export const joie: SongSource = {
  id: "joie",
  title: "L'Hymne à la joie",
  credit: "Ludwig van Beethoven, 1824",
  level: "Facile",
  mood: "Funk joyeux",
  preview: { from: 19, to: 26 },
  reed: "2",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "funk",
  melody: `r:1 | r:1 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | A4:4. G4:8 G4:2 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | G4:4. F4:8 F4:2 | G4:4 G4:4 A4:4 F4:4 | G4:4 A4:8 Bb4:8 A4:4 F4:4 |
    G4:4 A4:8 Bb4:8 A4:4 G4:4 | F4:4 G4:4 C4:2 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | G4:4. F4:8 F4:2 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | A4:4. G4:8 G4:2 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | G4:4. F4:8 F4:2 | G4:4 G4:4 A4:4 F4:4 | G4:4 A4:8 Bb4:8 A4:4 F4:4 |
    G4:4 A4:8 Bb4:8 A4:4 G4:4 | F4:4 G4:4 C4:2 | A4:4 A4:4 Bb4:4 C5:4 | C5:4 Bb4:4 A4:4 G4:4 |
    F4:4 F4:4 G4:4 A4:4 | G4:4. F4:8 F4:2 | C5:4 Bb4:4 A4:4 G4:4 | F4:1`,
  chords: `Ab | Bbm7 Eb7 | Ab | Eb7 |
    Fm7 | Bbm7 Eb7 | Ab | Eb7 |
    Fm7 | Eb7 Ab | Eb7 Ab | Eb7 Ab |
    Eb7 C7 | Fm7 Eb7 | Ab | Eb7 |
    Fm7 | Eb7 Ab | Ab | Eb7 |
    Fm7 | Bbm7 Eb7 | Ab | Eb7 |
    Fm7 | Eb7 Ab | Eb7 Ab | Eb7 Ab |
    Eb7 C7 | Fm7 Eb7 | Ab | Eb7 |
    Fm7 | Eb7 Ab | Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:2 r:8 [Db4 G4]:8 r:4 |
    r:1 | r:4 [Ab3 Db4]:4 r:8 [G3 Db4]:4. | r:1 | r:2 r:8 [Db4 G4]:8 r:4 |
    [Ab3 Eb4]:1 | [G3 Db4]:2 [Ab3 C4]:2 | [G3 Db4]:2 [Ab3 C4]:2 | [G3 Db4]:2 [Ab3 C4]:2 |
    [G3 Db4]:2 [Bb3 E4]:2 | [Ab3 Eb4]:2 [G3 Db4]:2 | r:1 | r:2 r:8 [Db4 G4]:8 r:4 |
    [Ab3 Eb4]:1 | [G3 Db4]:2 [Ab3 C4]:2 | r:1 | [Ab3 C4 Eb4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Thème", from: 3, to: 10 },
    { name: "Réponse", from: 11, to: 18 },
    { name: "Thème, tous ensemble", from: 19, to: 26 },
    { name: "Grande réponse", from: 27, to: 34 },
    { name: "Fin", from: 35, to: 36 },
  ],
};
