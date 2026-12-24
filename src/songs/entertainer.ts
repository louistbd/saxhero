import type { SongSource } from "../core/notation";

/**
 * D'après docs/partitions/entertainer.ly (édition de 1902) : introduction, première partie, deuxième partie,
 * retour de la première, sans les reprises. La mélodie est la note du haut de la main droite, une quarte plus
 * bas (do → sol écrit). Le motif du début est monté d'une octave : il descendrait sous le si♭ grave.
 * La main gauche est celle de Joplin. entertainer.test.ts compare tout à la gravure, note à note.
 */
export const entertainer: SongSource = {
  id: "entertainer",
  title: "The Entertainer",
  credit: "Scott Joplin, 1902",
  level: "Difficile",
  mood: "Ragtime",
  preview: { from: 5, to: 12 },
  reed: "3",
  bpm: 80,
  beats: 2,
  beatUnit: 4,
  swing: 0.5,
  fifths: 1,
  style: "ragtime",
  genre: "jazz",
  melody: `A5:16 B5:16 G5:16 E5:16~ E5:16 F#5:16 D5:8 | A4:16 B4:16 G4:16 E4:16~ E4:16 F#4:16 D4:8 | A4:16 B4:16 G4:16 E4:16~ E4:16 F#4:16 E4:16 Eb4:16 | D4:8 r:8 D5:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:16 G5:16 A5:16 A#5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4~ G5:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:8 E5:16 D5:16 | C#5:16 E5:16 G5:16 B5:16~ B5:16 A5:16 G5:16 E5:16 | A5:4~ A5:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:16 G5:16 A5:16 A#5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4~ G5:8 G5:16 A5:16 |
    B5:16 G5:16 A5:16 B5:16~ B5:16 G5:16 A5:16 G5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 G5:16 A5:16 G5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4~ G5:16 B4:16 C5:16 C#5:16 |
    D5:8 E5:16 D5:16~ D5:16 B4:16 C5:16 C#5:16 | D5:8 E5:16 D5:16~ D5:16 B4:16 G4:16 D4:16 | E4:16 F#4:16 G4:16 A4:16 B4:16 A4:16 G4:16 A4:16 | D4:16 B4:16 C5:16 D5:16 E5:16 D5:16 B4:16 C5:16 |
    D5:8 E5:16 D5:16~ D5:16 B4:16 C5:16 C#5:16 | D5:8 E5:16 D5:16~ D5:16 D5:16 E5:16 F5:16 | F#5:16 F#5:8 F#5:16~ F#5:16 E5:16 C#5:16 A4:16 | D5:4~ D5:16 B4:16 C5:16 C#5:16 |
    D5:8 E5:16 D5:16~ D5:16 B4:16 C5:16 C#5:16 | D5:8 E5:16 D5:16~ D5:16 B4:16 G4:16 D4:16 | E4:16 F#4:16 G4:16 A4:16 B4:16 A4:16 G4:16 A4:16 | G4:4~ G4:16 D4:16 C#4:16 D4:16 |
    G4:8 E4:16 G4:16~ G4:16 E4:16 G4:16 E4:16 | D4:16 G4:16 B4:16 D5:16~ D5:16 B4:16 G4:16 D4:16 | E4:8 G4:8 B4:16 A4:8 G4:16~ | G4:4~ G4:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:16 G5:16 A5:16 A#5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4~ G5:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:8 E5:16 D5:16 | C#5:16 E5:16 G5:16 B5:16~ B5:16 A5:16 G5:16 E5:16 | A5:4~ A5:8 A4:16 A#4:16 |
    B4:16 G5:8 B4:16 G5:8 B4:16 G5:16~ | G5:4~ G5:16 G5:16 A5:16 A#5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4~ G5:8 G5:16 A5:16 |
    B5:16 G5:16 A5:16 B5:16~ B5:16 G5:16 A5:16 G5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 G5:16 A5:16 G5:16 | B5:16 G5:16 A5:16 B5:16~ B5:16 F#5:16 A5:8 | G5:4 G5:8 r:8`,
  chords: `Bb | Bb | Bb | F7 |
    Bb Bb7 | Eb Bb/D | Bb/F F7 | Bb |
    Bb Bb7 | Eb Bb/D | C7 | F |
    Bb Bb7 | Eb Bb/D | Bb/F F7 | Bb |
    Bb Bb/Ab | Eb/G Ebm/Gb | Bb/F F7 | Bb |
    Bb | Bb | Eb Ebm | Bb |
    Bb | Bb Bb/D | F C7 | F |
    Bb | Bb | Eb Ebm | Bb Bb7 |
    Eb C#dim7 | Bb/F | C7 F7 | Bb |
    Bb Bb7 | Eb Bb/D | Bb/F F7 | Bb |
    Bb Bb7 | Eb Bb/D | C7 | F |
    Bb Bb7 | Eb Bb/D | Bb/F F7 | Bb |
    Bb Bb/Ab | Eb/G Ebm/Gb | Bb/F F7 | Bb`,
  arrangement: `tacet | tacet | tacet | light |
    light | light | light | light | light | light | light | light | groove | groove | groove | groove | groove | groove | groove | groove+ |
    shout | shout | shout | shout | shout | shout | shout | shout+ | shout | shout | shout | shout | shout | shout | shout | light |
    groove | groove | groove | groove | groove | groove | groove | groove+ | shout | shout | shout | shout | shout | shout | shout | end`,
  leftHand: `C5:16 D5:16 Bb4:16 G4:16~ G4:16 A4:16 F4:8 | C4:16 D4:16 Bb3:16 G3:16~ G3:16 A3:16 F3:8 | C3:16 D3:16 Bb2:16 G2:16~ G2:16 A2:16 G2:16 Gb2:16 | F2:8 r:8 [F1 F2]:8 [F3 A3]:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [F3 Bb3]:8 | F2:8 [D3 F3 Bb3]:8 F2:8 [Eb3 F3 A3]:8 | Bb2:8 [D3 F3 Bb3]:8 [D3 F3 Bb3]:8 [F3 A3]:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [Db2 Db3]:8 | [C2 C3]:8 [C3 E3 G3 Bb3]:8 C3:8 [E3 G3 Bb3]:8 | [F3 A3]:8 [F2 F3]:8 [G2 G3]:8 [A2 A3]:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [F3 Bb3]:8 | F2:8 [D3 F3 Bb3]:8 F2:8 [Eb3 F3 A3]:8 | Bb2:8 [D3 F3 Bb3]:8 [F3 Bb3 D4]:8 r:8 |
    [Bb2 Bb3]:8 [F3 Bb3 D4]:8 [Ab2 Ab3]:8 [F3 Bb3 D4]:8 | [G2 G3]:8 [G3 Bb3 Eb4]:8 [Gb2 Gb3]:8 [Gb3 Bb3 Eb4]:8 | [F2 F3]:8 [F3 Bb3 D4]:8 F2:8 [F3 A3]:8 | [Bb2 F3 Bb3]:8 [F2 F3]:8 [Bb1 Bb2]:8 r:8 |
    [Bb1 Bb2]:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 | Bb2:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 | Eb2:8 [G3 Bb3 Eb4]:8 Eb3:8 [Gb3 Bb3 Eb4]:8 | D3:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 |
    Bb2:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 | Bb2:8 [F3 Bb3 D4]:8 D3:8 Db3:8 | C3:8 [F3 A3 C4]:8 C3:8 [G3 Bb3 C4]:8 | [F3 A3 C4]:8 [Eb2 Eb3]:8 [D2 D3]:8 [C2 C3]:8 |
    [Bb1 Bb2]:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 | Bb2:8 [F3 Bb3 D4]:8 F2:8 [F3 Bb3 D4]:8 | Eb2:8 [G3 Bb3 Eb4]:8 Eb3:8 [Gb3 Bb3 Eb4]:8 | D3:8 [F3 Bb3 D4]:8 Bb2:8 [Ab3 Bb3 D4]:8 |
    [Eb3 G3 Bb3 Eb4]:8 [Eb3 G3 Bb3 Eb4]:8 [E3 G3 Bb3 C#4]:8 [E3 G3 Bb3 C#4]:8 | [F3 Bb3 D4]:8 [F3 Bb3 D4]:8 [F3 Bb3 D4]:8 [F3 Bb3 D4]:8 | [C3 Bb3]:8 [C3 G3]:8 [F3 A3]:8 [F3 A3]:8 | [Bb2 Bb3]:8 [F2 F3]:8 [Bb1 Bb2]:8 r:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [F3 Bb3]:8 | F2:8 [D3 F3 Bb3]:8 F2:8 [Eb3 F3 A3]:8 | Bb2:8 [D3 F3 Bb3]:8 [D3 F3 Bb3]:8 [F3 A3]:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [Db2 Db3]:8 | [C2 C3]:8 [C3 E3 G3 Bb3]:8 C3:8 [E3 G3 Bb3]:8 | [F3 A3]:8 [F2 F3]:8 [G2 G3]:8 [A2 A3]:8 |
    Bb2:8 [D3 F3 Bb3]:8 [F2 F3]:8 [F3 Ab3 Bb3]:8 | [Eb2 Eb3]:8 [G3 Bb3]:8 [D2 D3]:8 [F3 Bb3]:8 | F2:8 [D3 F3 Bb3]:8 F2:8 [Eb3 F3 A3]:8 | Bb2:8 [D3 F3 Bb3]:8 [F3 Bb3 D4]:8 r:8 |
    [Bb2 Bb3]:8 [F3 Bb3 D4]:8 [Ab2 Ab3]:8 [F3 Bb3 D4]:8 | [G2 G3]:8 [G3 Bb3 Eb4]:8 [Gb2 Gb3]:8 [Gb3 Bb3 Eb4]:8 | [F2 F3]:8 [F3 Bb3 D4]:8 F2:8 [F3 A3]:8 | [Bb2 F3 Bb3]:8 [F2 F3]:8 [Bb1 Bb2]:8 r:8`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Première partie", from: 5, to: 20 },
    { name: "Deuxième partie", from: 21, to: 36 },
    { name: "Retour de la première", from: 37, to: 52 },
  ],
};
