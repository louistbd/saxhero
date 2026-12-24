import type { SongSource } from "../core/notation";

/**
 * Galop infernal d'Orphée aux Enfers (Offenbach, 1858), en sol écrit (si♭ réel), puis en do, plus haut, pour la
 * fin. L'introduction, le pont en mi mineur et la dernière mesure sont écrits pour le jeu. Contrôle : docs/sources.md.
 */
export const cancan: SongSource = {
  id: "cancan",
  title: "French Cancan",
  credit: "Jacques Offenbach, 1858",
  level: "Difficile",
  mood: "fanfare en folie",
  preview: { from: 29, to: 36 },
  reed: "3",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "nouvelle-orleans",
  melody: `r:1 | r:1 | r:1 | r:1 |
    G4:2 A4:8 C5:8 B4:8 A4:8 | D5:4 D5:4 D5:8 E5:8 B4:8 C5:8 | A4:4 A4:4 A4:8 C5:8 B4:8 A4:8 | G4:8 G5:8 F#5:8 E5:8 D5:8 C5:8 B4:8 A4:8 |
    G4:2 A4:8 C5:8 B4:8 A4:8 | D5:4 D5:4 D5:8 E5:8 B4:8 C5:8 | A4:4 A4:4 A4:8 C5:8 B4:8 A4:8 | G4:8 D5:8 A4:8 B4:8 G4:2 |
    E5:8 D#5:8 E5:8 F#5:8 G5:4 E5:4 | B4:4 B4:4 B4:2 | E5:8 D#5:8 E5:8 F#5:8 G5:4 B5:4 | F#5:2. r:4 |
    C5:8 B4:8 C5:8 D5:8 E5:4 C5:4 | B4:8 A4:8 B4:8 C5:8 D5:4 B4:4 | A4:8 B4:8 C5:8 C#5:8 D5:8 E5:8 F#5:8 A5:8 | D5:4 D5:4 D5:4 r:4 |
    G4:2 A4:8 C5:8 B4:8 A4:8 | D5:4 D5:4 D5:8 E5:8 B4:8 C5:8 | A4:4 A4:4 A4:8 C5:8 B4:8 A4:8 | G4:8 G5:8 F#5:8 E5:8 D5:8 C5:8 B4:8 A4:8 |
    G4:2 A4:8 C5:8 B4:8 A4:8 | D5:4 D5:4 D5:8 E5:8 B4:8 C5:8 | A4:4 A4:4 A4:8 C5:8 B4:8 A4:8 | G4:8 D5:8 A4:8 B4:8 G4:2 |
    C5:2 D5:8 F5:8 E5:8 D5:8 | G5:4 G5:4 G5:8 A5:8 E5:8 F5:8 | D5:4 D5:4 D5:8 F5:8 E5:8 D5:8 | C5:8 C6:8 B5:8 A5:8 G5:8 F5:8 E5:8 D5:8 |
    C5:2 D5:8 F5:8 E5:8 D5:8 | G5:4 G5:4 G5:8 A5:8 E5:8 F5:8 | D5:4 D5:4 D5:8 F5:8 E5:8 D5:8 | C5:8 G5:8 D5:8 E5:8 C5:2 |
    C5:8 D5:8 E5:8 F5:8 G5:8 A5:8 B5:8 G5:8 | C6:4 G5:4 C6:4 r:4 | C5:1`,
  chords: `Bb | F7 | Bb | F7 |
    Bb F7 | Bb | F7 | Bb F7 |
    Bb F7 | Bb | F7 | Bb |
    Gm | Gm | Gm | D7 |
    Eb | Bb | F7 | F7 |
    Bb F7 | Bb | F7 | Bb F7 |
    Bb F7 | Bb | F7 | Bb |
    Eb Bb7 | Eb | Bb7 | Eb Bb7 |
    Eb Bb7 | Eb | Bb7 | Eb |
    Eb Bb7 | Eb Bb7 | Eb`,
  arrangement: `drums | drums+ | shout | break |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | break+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | stop | end`,
  horns: `r:1 | r:1 | [D4 F4]:4 [D4 F4]:8 [D4 F4]:8 [D4 F4]:4 [F4 Bb4]:4 | [C4 Eb4]:4 [C4 Eb4]:4 r:2 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:4 [D4 F4]:4 r:4 [D4 F4]:4 | r:4 [C4 Eb4]:4 r:4 [C4 Eb4]:4 | [D4 F4]:2 [C4 Eb4]:2 |
    r:1 | r:4 [D4 F4]:4 r:4 [D4 F4]:4 | r:4 [C4 Eb4]:4 r:4 [C4 Eb4]:4 | r:2 [D4 F4]:8 [D4 F4]:8 [D4 F4]:4 |
    [Eb4 G4]:2 [D4 Ab4]:2 | r:4 [Eb4 G4]:4 r:4 [Eb4 G4]:4 | r:4 [D4 Ab4]:4 r:4 [D4 Ab4]:4 | [Eb4 G4]:2 [D4 Ab4]:2 |
    [Eb4 G4]:2 [D4 Ab4]:2 | r:4 [Eb4 G4]:4 r:4 [Eb4 G4]:4 | r:4 [D4 Ab4]:4 r:4 [D4 Ab4]:4 | r:2 [Eb4 G4]:8 [Eb4 G4]:8 [Eb4 G4]:4 |
    [Eb4 G4]:2 [D4 Ab4]:2 | r:1 | [Eb4 G4 Bb4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Galop", from: 5, to: 12 },
    { name: "Pont", from: 13, to: 20 },
    { name: "Retour du galop", from: 21, to: 28 },
    { name: "Plus haut", from: 29, to: 36 },
    { name: "Fin", from: 37, to: 39 },
  ],
};
