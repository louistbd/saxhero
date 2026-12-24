import type { SongSource } from "../core/notation";

/**
 * Maple Leaf Rag (Scott Joplin, 1899), d'après la gravure Mutopia de l'édition d'origine : les quatre parties, sans les
 * reprises. La mélodie est la note du haut de la main droite, en fa écrit, une octave plus bas que le piano ; les
 * mesures 7 à 12 sont repliées dans l'étendue de l'alto. La main gauche est celle de Joplin. Contrôle : docs/sources.md.
 */
export const mapleleaf: SongSource = {
  id: "mapleleaf",
  title: "Maple Leaf Rag",
  credit: "Scott Joplin, 1899",
  level: "Difficile",
  mood: "Ragtime de virtuose",
  preview: { from: 17, to: 24 },
  reed: "3",
  bpm: 88,
  beats: 2,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "ragtime",
  genre: "jazz",
  melody: `r:16 F4:16 C5:16 F4:16 A4:16 C5:8 E4:16 | C5:16 E4:16 G4:16 C5:16~ C5:4 | r:16 F4:16 C5:16 F4:16 A4:16 C5:8 E4:16 | C5:16 E4:16 G4:16 C5:16~ C5:8 r:16 C5:16 |
    r:16 F4:16 Ab4:16 Db5:16 r:16 C5:16 r:16 C5:16 | r:16 F4:16 Ab4:16 Db5:16 r:16 C5:16 r:8 | r:16 F4:16 Ab4:16 F5:16 r:16 F4:16 Ab4:16 F5:16 | r:16 F4:16 Ab4:16 F5:16 r:16 F4:16 Ab4:16 F5:16 |
    F5:8 F5:8 F5:8 F5:16 F5:16~ | F5:16 C5:16 D5:16 A4:16 C5:16 D5:8 F4:16~ | F4:16 G4:16 Ab4:16 F4:16 G4:16 A4:8 F4:16 | A4:16 F4:16 G4:8 F4:8 r:16 F5:16~ |
    F5:8 F5:8 F5:8 F5:16 F5:16~ | F5:16 C5:16 D5:16 A4:16 C5:16 D5:8 F4:16~ | F4:16 G4:16 Ab4:16 F4:16 G4:16 A4:8 F4:16 | A4:16 F4:16 G4:8 F4:8 r:8 |
    r:16 E5:16 C6:16 E5:16 G5:16 B5:8 E5:16 | Bb5:16 E5:16 G5:16 A5:16~ A5:16 C5:16 G5:16 C5:16 | r:16 A4:16 F5:16 A4:16 C5:16 D5:8 A4:16 | F5:16 A4:16 C5:16 D5:16~ D5:16 A4:16 D5:8 |
    r:16 C5:16 E5:16 G4:16 Bb4:16 D5:8 C5:16 | E5:16 G4:16 Bb4:16 D5:16~ D5:16 Bb4:16 D5:8 | r:16 A4:16 F5:16 A4:16 C5:16 D5:8 A4:16 | F5:16 A4:16 C5:16 D5:16~ D5:16 A4:16 D5:8 |
    r:16 E5:16 C6:16 E5:16 G5:16 B5:8 E5:16 | Bb5:16 E5:16 G5:16 A5:16~ A5:16 C5:16 G5:16 C5:16 | r:16 A4:16 F5:16 A4:16 C5:16 D5:8 A4:16 | F5:8 F5:8 E5:8 Eb5:8 |
    r:16 D4:16 F#4:16 A4:16 D5:16 A4:16 F#4:16 D4:16 | r:16 D4:16 G4:16 Bb4:16 D5:8 Bb4:8 | A4:8 r:16 A4:16 r:16 G4:8 C4:16 | r:16 F4:16 A4:16 C5:16 F5:8 r:8 |
    F5:8. F5:16~ F5:16 C5:16 G4:8 | F5:8. F5:16~ F5:16 C5:16 G4:16 C5:16 | F4:16 Bb4:16 G4:16 Bb4:16 D5:16 F4:16 Bb4:16 D5:16 | G4:16 Bb4:16 D5:16 F4:16~ F4:16 D5:16 G4:16 D5:16 |
    F5:8. F5:16~ F5:16 C5:16 G4:8 | F5:8. F5:16~ F5:16 C5:16 G4:16 C5:16 | F4:16 Bb4:16 G4:16 Bb4:16 D5:16 F4:16 Bb4:16 D5:16 | G4:16 Bb4:16 D5:16 F4:16~ F4:16 D5:16 F#4:16 D5:16 |
    G5:8. G5:16~ G5:16 D5:16 A4:8 | G5:8. G5:16~ G5:16 D5:16 A4:16 D5:16 | r:16 C5:16 G5:16 C5:16 Eb5:16 A5:8 C5:16 | G5:16 C5:16 Eb5:16 A5:16~ A5:16 C5:16 G5:8 |
    Bb5:8 Bb5:8 A5:8 G5:8 | D5:16 Bb4:16 C5:16 Eb5:16~ Eb5:16 G4:16 D5:8 | D5:16 Bb4:16 C5:16 D5:16~ D5:16 A4:16 C5:16 Bb4:16~ | Bb4:16 Bb4:16 D5:16 F5:16 Bb5:8 r:8 |
    F5:8 D5:8 F5:8 D5:8 | F5:8 G5:16 A5:16~ A5:16 G5:16 F5:16 D5:16 | C5:16 D5:8 A4:16~ A4:4 | r:16 C5:16 D5:16 A4:16 C5:16 D5:8 A4:16 |
    C5:8 D5:16 G4:16~ G4:4 | r:16 Bb4:16 D5:16 G4:16 Bb4:16 D5:8 A4:16~ | A4:16 C5:16 D5:16 A4:16 C5:16 D5:8 A4:16~ | A4:16 C5:16 D5:16 A4:16 C5:16 D5:8 C5:16 |
    F5:8 D5:8 F5:8 D5:8 | F5:8 G5:16 A5:16~ A5:16 G5:16 F5:16 D5:16 | F5:8 D5:8 C5:16 F5:8 A4:16~ | A4:16 C5:16 D5:16 A4:16 C5:16 D5:8 F4:16~ |
    F4:16 G4:16 F4:8 F4:8 G4:16 F4:16~ | F4:16 G4:16 A4:16 F4:16 G4:16 A4:8 F4:16~ | F4:16 G4:16 A4:16 F4:16 r:16 G4:8 C4:16 | F4:8 C5:8 F5:8 r:8`,
  chords: `Ab Adim7 | Eb7 | Ab Adim7 | Eb7 |
    E Eb | E Eb | Abm | Abm |
    Ddim7 | Ab | E Ab | Eb7 Ab |
    Ddim7 | Ab | E Ab | Eb7 Ab |
    Eb7 | Eb7 | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    F7 | Bbm | Bb7 Eb7 | Ab |
    Ab7 | Ab7 | Db | Db |
    Ab7 | Ab7 | Db | Db |
    Bb7 | Bb7 | Ebm | Ebm |
    Gdim7 | Db Bb7 | Eb7 Ab7 | Db |
    Db | Db Bdim7 | Ab | Ab |
    Eb7 | Eb7 | Ab | Ab |
    Db | Db Bdim7 | Ab | Ab |
    Db Ddim7 | Ab | F7 Eb7 | Ab`,
  arrangement: `light | light | light | light |
    light | light | light | light |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout+ | end`,
  leftHand: `[Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 [A2 A3]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 [A2 A3]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 |
    [Fb2 Fb3]:4 [Eb2 Eb3]:8 [Eb2 Eb3]:8 | [Fb2 Fb3]:4 [Eb2 Eb3]:8 r:8 | Ab1:8 r:8 Ab2:8 r:8 | Ab3:8 r:8 Ab4:8 r:8 |
    [D4 F4 Ab4 B4]:8 [D4 F4 Ab4 B4]:8 [D4 F4 Ab4 B4]:8 [D4 F4 Ab4 B4]:8 | [Eb4 Ab4 C5]:8 [Eb4 Ab4 C5]:8 [Eb4 Ab4 C5]:8 [Eb4 Ab4 C5]:8 | [Fb4 Ab4 Cb5]:8 [Fb4 Ab4 Cb5]:8 [Eb4 Ab4 C5]:8 [Eb4 Ab4 C5]:8 | [Eb4 Ab4 C5]:8 [Eb4 G4 Db5]:8 [Ab4 C5]:8 r:8 |
    [D3 F3 Ab3 B3]:8 [D3 F3 Ab3 B3]:8 [D3 F3 Ab3 B3]:8 [D3 F3 Ab3 B3]:8 | [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 | [Fb3 Ab3 Cb4]:8 [Fb3 Ab3 Cb4]:8 [Eb3 Ab3 C4]:8 [Eb3 Ab3 C4]:8 | [Eb3 Ab3 C4]:8 [Eb3 G3 Db4]:8 [Ab3 C4]:8 [A2 A3]:8 |
    [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [Eb3 G3 Db4]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [G2 G3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Ab2 Ab3]:8 [A2 A3]:8 |
    [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [Eb3 G3 Db4]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Bb2 Bb3]:8 [B2 B3]:8 | [C3 C4]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Ab2 Ab3]:8 [A2 A3]:8 |
    [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [Eb3 G3 Db4]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [G2 G3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 | [Ab2 Ab3]:8 [Ab2 Ab3]:8 [G2 G3]:8 [Gb2 Gb3]:8 |
    [F2 F3]:8 [F2 F3]:8 [A2 A3]:8 [A2 A3]:8 | [Bb2 Bb3]:8 [F3 Bb3 Db4]:8 [F3 Bb3 Db4]:8 [F3 Bb3 Db4]:8 | [Bb2 F3 Bb3]:8 [Bb2 F3 Bb3]:8 [Eb2 Eb3]:8 [G2 G3]:8 | [Ab2 Ab3]:8 [Ab3 C4 Eb4]:8 [Ab3 C4 Eb4]:8 [Eb2 Eb3]:8 |
    [Eb2 Eb3]:8 [Ab3 C4 Gb4]:8 [Gb2 Gb3]:8 [Ab3 C4 Gb4]:8 | [F2 F3]:8 [Ab3 C4 Gb4]:8 [Eb2 Eb3]:8 [C2 C3]:8 | [Db2 Db3]:8 [Ab3 Db4 F4]:8 [Ab2 Ab3]:8 [Ab3 Db4 F4]:8 | [F2 F3]:8 [Ab3 Db4 F4]:8 [Db2 Db3]:8 [D2 D3]:8 |
    [Eb2 Eb3]:8 [Ab3 C4 Gb4]:8 [Gb2 Gb3]:8 [Ab3 C4 Gb4]:8 | [F2 F3]:8 [Ab3 C4 Gb4]:8 [Eb2 Eb3]:8 [C2 C3]:8 | [Db2 Db3]:8 [Ab3 Db4 F4]:8 [Ab2 Ab3]:8 [Ab3 Db4 F4]:8 | [F2 F3]:8 [Ab3 Db4 F4]:8 [Db2 Db3]:8 [C2 C3]:8 |
    [Bb1 Bb2]:8 [Bb3 D4 Ab4]:8 [D2 D3]:8 [Bb3 D4 Ab4]:8 | [F2 F3]:8 [Bb3 D4 Ab4]:8 [Bb2 Bb3]:8 [Bb3 D4 Ab4]:8 | [Eb2 Eb3]:8 [Bb3 Eb4 Gb4]:8 [Gb2 Gb3]:8 [Bb3 Eb4 Gb4]:8 | [Eb2 Eb3]:8 [Bb3 Eb4 Gb4]:8 [Gb2 Gb3]:8 [Bb3 Eb4 Gb4]:8 |
    G3:16 Bb3:8 Db4:16 Fb4:16 Db4:16 Bb3:16 G3:16 | [Ab2 Ab3]:8 [Ab3 Db4 F4]:8 Bb2:8 [Ab3 Bb3 D4]:8 | [Eb3 Bb3 Db4]:8 [Eb3 Bb3 Db4]:8 [Ab3 C4]:8 [Ab3 C4]:8 | [Db3 Db4]:8 [Ab2 Ab3]:8 [Db2 Db3]:8 [C3 C4]:8 |
    [Db3 Db4]:8 [Ab3 Db4 F4]:8 [Ab3 Db4 F4]:8 [C3 C4]:8 | [Db3 Db4]:8 [Ab3 Db4 F4]:8 [Bb2 Bb3]:8 [B2 B3]:8 | [C3 C4]:8 [Ab3 C4 Eb4]:8 [Ab3 C4 Eb4]:8 [Eb2 Eb3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [A2 A3]:8 |
    [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [A2 A3]:8 | [Bb2 Bb3]:8 [Eb3 G3 Db4]:8 [Eb2 Eb3]:8 [G2 G3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Bb2 Bb3]:8 [C3 C4]:8 |
    [Db3 Db4]:8 [Ab3 Db4 F4]:8 [Ab3 Db4 F4]:8 [C3 C4]:8 | [Db3 Db4]:8 [Ab3 Db4 F4]:8 [Bb2 Bb3]:8 [B2 B3]:8 | [C3 C4]:8 [Ab3 C4 Eb4]:8 [Ab3 C4 Eb4]:8 [Eb2 Eb3]:8 | [Ab2 Ab3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 |
    [Db2 Db3]:8 [Db2 Db3]:8 [Bb1 Bb2]:8 [D2 D3]:8 | [Eb2 Eb3]:8 [Eb3 Ab3 C4]:8 [Eb2 Eb3]:8 [E2 E3]:8 | [F2 F3]:8 [F2 F3]:8 [G2 G3]:8 [G2 G3]:8 | [Ab2 Ab3]:8 [Eb2 Eb3]:8 [Ab1 Ab2]:8 r:8`,
  sections: [
    { name: "Première partie", from: 1, to: 16 },
    { name: "Deuxième partie", from: 17, to: 32 },
    { name: "Trio", from: 33, to: 48 },
    { name: "Dernière partie", from: 49, to: 64 },
  ],
};
