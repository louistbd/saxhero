import type { SongSource } from "../core/notation";

/**
 * Air « New Britain », XIXe siècle, en sol écrit (si♭ réel), passé de trois à quatre temps. Le premier couplet donne
 * l'air ; le second monte d'une quarte, en do écrit, avec des ornements de gospel écrits pour le jeu.
 * Contrôle : docs/sources.md.
 */
export const grace: SongSource = {
  id: "grace",
  title: "Amazing Grace",
  credit: "Air « New Britain », 1829",
  level: "Facile",
  mood: "Soul gospel",
  preview: { from: 19, to: 26 },
  reed: "2½",
  bpm: 96,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "soul",
  melody: `r:1 | r:2. D4:4 | G4:2. B4:8 G4:8 | B4:2. A4:4 |
    G4:2. E4:4 | D4:2. D4:4 | G4:2. B4:8 G4:8 | B4:2. A4:4 |
    D5:1~ | D5:2. B4:4 | D5:4. B4:8 D5:4 B4:4 | G4:2. D4:4 |
    E4:4. G4:8 G4:4 E4:4 | D4:2. D4:4 | G4:2. B4:8 G4:8 | B4:2. A4:4 |
    G4:1~ | G4:2 r:4 G4:4 | C5:2 r:8 C5:8 E5:8 C5:8 | E5:2 G5:8 E5:8 D5:4 |
    C5:2 C5:8 D5:8 C5:8 A4:8 | G4:2 r:4 G4:8 A4:8 | C5:2 r:8 D5:8 E5:8 C5:8 | E5:2 G5:8 E5:8 D5:4 |
    G5:1~ | G5:2 r:4 E5:8 G5:8 | A5:4 G5:8 E5:8 G5:4 E5:4 | C5:2. G4:4 |
    A4:4 C5:8 D5:8 C5:4 A4:4 | G4:2 r:4 G4:8 A4:8 | C5:2 r:8 C5:8 E5:8 C5:8 | E5:2 G5:8 E5:8 D5:4 |
    C5:2 A4:4 C5:4 | C5:1`,
  chords: `Bb Eb | Cm7 F7 | Bb | Gm7 |
    Ebmaj7 | Bb Bb7 | Bb | Gm7 C7 |
    F7 | F7 | Bb | Gm7 |
    Eb Edim7 | Bb/F F7 | Gm7 | Cm7 F7 |
    Bb Eb | Bb Bb7 | Eb | Cm7 |
    Abmaj7 | Eb Eb7 | Eb | Cm7 F7 |
    Bb7 | Bb7 | Eb | Cm7 |
    Ab Adim7 | Eb/Bb Bb7 | Cm7 | Fm7 Bb7 |
    Eb Ab | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout |
    shout | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Premier couplet", from: 2, to: 18 },
    { name: "Second couplet, plus haut", from: 19, to: 34 },
  ],
};
