import type { SongSource } from "../core/notation";

/**
 * Le Toréador, tel que le prélude de Carmen le joue (Bizet, 1875), en fa écrit (la♭ réel). Les rythmes pointés
 * deviennent un balancement, et deux petits ornements en doubles croches sont simplifiés. Au milieu, le
 * passage en mineur du même prélude, deux fois plus lent. Contrôle : docs/sources.md.
 */
export const carmen: SongSource = {
  id: "carmen",
  title: "L'Air du toréador",
  credit: "Georges Bizet, Carmen, 1875",
  level: "Moyen",
  mood: "Funk au soleil couchant",
  preview: { from: 23, to: 30 },
  reed: "2½",
  bpm: 104,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "funk",
  melody: `r:1 | r:1 | C5:4 D5:8 C5:8 A4:4 A4:4 | A4:8 G4:8 A4:8 Bb4:8 A4:4. r:8 |
    Bb4:4 G4:8 C5:8 A4:4. r:8 | F4:4 D4:8 G4:8 C4:4. r:8 | G4:2 G4:8 D5:8 C5:8 Bb4:8 | A4:8 G4:8 A4:8 Bb4:8 A4:4. r:8 |
    E4:4 A4:4 A4:4 G#4:8 B4:8 | E5:1~ | E5:8 D5:8 C5:8 D5:8 G4:8 A4:8 Bb4:4~ | Bb4:8 A4:8 F4:8 D5:8 C5:4. r:8 |
    E5:4 A5:4 E5:4 D5:4 | C5:4 B4:8 A4:8 B4:4 E4:4 | A4:4 B4:4 C5:4 E5:4 | G#5:4 F#5:8 G#5:8 E5:4 E4:4 |
    E5:4 A5:4 E5:4 D5:4 | C5:4 B4:8 A4:8 B4:4 E4:4 | A4:4 B4:4 C5:4 E5:4 | G#5:4 F#5:8 G#5:8 E5:4 r:4 |
    C5:4 D5:8 C5:8 A4:4 A4:4 | A4:8 G4:8 A4:8 Bb4:8 A4:4. r:8 | Bb4:4 G4:8 C5:8 A4:4. r:8 | F4:4 D4:8 G4:8 C4:4. r:8 |
    G4:2 G4:8 D5:8 C5:8 Bb4:8 | A4:8 G4:8 A4:8 Bb4:8 A4:4. r:8 | E4:4 A4:4 A4:4 G#4:8 B4:8 | E5:1~ |
    E5:8 D5:8 C5:8 D5:8 G4:8 A4:8 Bb4:4~ | Bb4:8 A4:8 F4:8 D5:8 C5:4. r:8 | r:8 F5:8 C5:8 Bb4:8 A4:4 G4:4 | F4:1`,
  chords: `Ab | Bbm7 Eb7 | Ab | Ab |
    Eb7 Ab | Fm7 Eb | Eb7 | Ab |
    Cm7 G7 | Cm7 | Bb7 Dbmaj7 | Ab Eb7 |
    Cm7 | Cm7 G7 | Abmaj7 | G7 |
    Cm7 | Cm7 G7 | Abmaj7 | G7 |
    Ab | Ab | Eb7 Ab | Fm7 Eb |
    Eb7 | Ab | Cm7 G7 | Cm7 |
    Bb7 Dbmaj7 | Ab Eb7 | Ab Eb7 | Ab`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | break+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:2 r:8 [Ab3 Eb4]:8 r:8 [Ab3 Eb4]:8 | r:1 | r:2 r:8 [G3 Eb4]:8 [G3 Eb4]:4 |
    [Db4 G4]:1 | r:2 r:8 [C4 Eb4]:8 r:8 [C4 Eb4]:8 | [Eb4 G4]:2 [D4 F4]:2 | [Eb4 Bb4]:4 [Eb4 Bb4]:8 r:8 r:8 [Eb4 Bb4]:8 [Eb4 G4]:4 |
    [D4 Ab4]:2 [Db4 F4]:2 | [C4 Eb4]:2 [Db4 G4]:2 | r:1 | [Ab3 C4 Eb4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Le toréador", from: 3, to: 12 },
    { name: "Passage en mineur", from: 13, to: 20 },
    { name: "Retour en fanfare", from: 21, to: 30 },
    { name: "Fin", from: 31, to: 32 },
  ],
};
