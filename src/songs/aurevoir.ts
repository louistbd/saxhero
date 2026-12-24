import type { SongSource } from "../core/notation";

/**
 * Auld Lang Syne, air écossais ancien, en fa écrit (la♭ réel) : du do grave au ré, qui demande l'octave. Couplet et
 * refrain, deux fois, sur un orchestre disco. Contrôle : docs/sources.md.
 */
export const aurevoir: SongSource = {
  id: "aurevoir",
  title: "Ce n'est qu'un au revoir",
  credit: "Air écossais, XVIIIe siècle",
  level: "Facile",
  mood: "Disco du Nouvel An",
  preview: { from: 13, to: 20 },
  reed: "2",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "house",
  melody: `r:1 | r:1 | r:1 | r:2. C4:4 |
    F4:4. F4:8 F4:4 A4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. F4:8 A4:4 C5:4 | D5:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. D4:8 D4:4 C4:4 | F4:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 D5:4 | C5:4. A4:8 A4:4 C5:4 | D5:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. D4:8 D4:4 C4:4 | F4:2. C4:4 |
    F4:4. F4:8 F4:4 A4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. F4:8 A4:4 C5:4 | D5:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. D4:8 D4:4 C4:4 | F4:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 D5:4 | C5:4. A4:8 A4:4 C5:4 | D5:2. D5:4 |
    C5:4. A4:8 A4:4 F4:4 | G4:4. F4:8 G4:4 A4:4 | F4:4. D4:8 D4:4 C4:4 | F4:2. r:4 |
    C5:4 A4:4 F4:4 G4:4 | F4:1`,
  chords: `Fm7 | Dbmaj7 | Bbm7 | Eb7 |
    Abmaj7 | Bbm7 Eb7 | Fm7 | Dbmaj7 |
    Abmaj7 | Bbm7 Eb7 | Fm7 Eb7 | Ab |
    Abmaj7 | Bbm7 Eb7 | Fm7 | Dbmaj7 |
    Abmaj7 | Bbm7 Eb7 | Fm7 Eb7 | Ab |
    Abmaj7 | Bbm7 Eb7 | Fm7 | Dbmaj7 |
    Abmaj7 | Bbm7 Eb7 | Fm7 Eb7 | Ab |
    Abmaj7 | Bbm7 Eb7 | Fm7 | Dbmaj7 |
    Abmaj7 | Bbm7 Eb7 | Fm7 Eb7 | Ab |
    Ab Eb7 | Ab`,
  arrangement: `drums | drums | light | light+ |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | break+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | end`,
  sections: [
    { name: "Introduction", from: 1, to: 3 },
    { name: "Couplet", from: 4, to: 12 },
    { name: "Refrain", from: 13, to: 20 },
    { name: "Second couplet", from: 21, to: 28 },
    { name: "Grand refrain", from: 29, to: 36 },
    { name: "Fin", from: 37, to: 38 },
  ],
};
