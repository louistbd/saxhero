import type { SongSource } from "../core/notation";

/**
 * « Frankie and Johnny », ballade traditionnelle de Saint-Louis, blues de douze mesures en ré écrit (fa réel) : couplet,
 * solo écrit pour le jeu, dernier couplet. Contrôle : docs/sources.md.
 */
export const frankie: SongSource = {
  id: "frankie",
  title: "Frankie and Johnny",
  credit: "Air traditionnel américain, vers 1900",
  level: "Facile",
  mood: "Blues qui balance",
  preview: { from: 3, to: 14 },
  reed: "2",
  bpm: 108,
  beats: 4,
  beatUnit: 4,
  swing: 0.6666666666666666,
  fifths: 2,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | D4:8 E4:8 F#4:8 B4:8~ B4:8 A4:8 B4:4 | D4:8 D4:4. r:2 |
    D4:8 E4:8 F#4:8 B4:8~ B4:8 A4:8 B4:4 | D4:4 r:4 r:2 | G4:8 A4:8 B4:8 D5:8~ D5:8 E5:4 B4:8 | D5:8 D5:4.~ D5:8 r:8 B4:8 C#5:8 |
    D5:4 D5:4 C#5:4 B4:4 | A4:4 F#4:4 F#4:8 F4:4 E4:8~ | E4:1~ | E4:8 r:8 E4:8 F#4:8 G4:4 F#4:4 |
    D4:4 r:4 r:2 | r:1 | D4:4 F4:8 F#4:8 A4:4 B4:4 | A4:2 r:8 B4:8 A4:8 F#4:8 |
    D4:4 F#4:4 A4:4 C5:4 | B4:8 A4:8 F#4:8 A4:8 D4:2 | r:4 G4:4 B4:4 D5:4 | B4:4 A4:8 G4:8 F4:2 |
    D4:4 F4:4 G4:4 G#4:4 | A4:4 B4:4 F#4:4 D#4:4 | E4:4 G4:4 B4:4 D5:4 | C#5:4 B4:4 A4:4 G4:4 |
    F#4:4 D4:4 r:2 | r:1 | D4:8 E4:8 F#4:8 B4:8~ B4:8 A4:8 B4:4 | D4:8 D4:4. r:4 r:8 D4:8 |
    D4:8 E4:8 F#4:8 B4:8~ B4:8 A4:8 B4:4 | D4:1 | G4:8 A4:8 B4:8 D5:8~ D5:8 E5:4 B4:8 | D5:8 D5:4.~ D5:8 r:8 B4:8 C#5:8 |
    D5:4 D5:4 C#5:4 B4:4 | A4:4 F#4:4 F#4:8 F4:4 E4:8~ | E4:1~ | E4:4 B4:8 A4:8 B4:4 A4:4 |
    D5:4 A4:4 F#4:4 A4:4 | D5:1`,
  chords: `Bb7 Bdim7 | F C7 | F | F |
    F | F7 | Bb7 | Bb7 |
    Bb6 Bdim7 | F D7 | Gm7 | C7 |
    F D7 | Gm7 C7 | F | F |
    F | F7 | Bb7 | Bb7 |
    Bb6 Bdim7 | F D7 | Gm7 | C7 |
    F D7 | Gm7 C7 | F | F |
    F | F7 | Bb7 | Bb7 |
    Bb6 Bdim7 | F D7 | Gm7 | C7 |
    F C7 | F6`,
  arrangement: `light | light+ | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout+ | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:2 [A3 D4]:4 r:4 | r:4 [A3 Eb4]:4 [A3 Eb4]:4 r:4 |
    r:2 [A3 D4]:4 r:4 | r:4 [A3 Eb4]:4 [A3 Eb4]:4 r:4 | [Ab3 D4]:1 | r:2 [Ab3 D4]:2 |
    [Bb3 D4]:2 [B3 F4]:2 | [A3 F4]:2 [C4 F#4]:2 | [Bb3 F4]:1 | [Bb3 E4]:1 |
    r:1 | [A3 D4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Couplet", from: 3, to: 14 },
    { name: "Solo", from: 15, to: 26 },
    { name: "Dernier couplet", from: 27, to: 38 },
  ],
};
