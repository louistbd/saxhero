import type { SongSource } from "../core/notation";

/**
 * « Glory, Glory, Hallelujah », air de camp américain des années 1850, en do écrit (mi♭ réel) : du mi grave au mi
 * aigu. Le couplet répète l'air du refrain avec plus de notes. Contrôle : docs/sources.md.
 */
export const glory: SongSource = {
  id: "glory",
  title: "Glory Hallelujah",
  credit: "Air de camp américain, 1861",
  level: "Moyen",
  mood: "Parade en grande tenue",
  preview: { from: 13, to: 20 },
  reed: "2½",
  bpm: 120,
  beats: 4,
  beatUnit: 4,
  swing: 0.66,
  fifths: 0,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    G4:4 G4:8 F4:8 E4:8 G4:8 C5:8 D5:8 | E5:4 E5:8 D5:8 C5:4 C5:8 B4:8 | A4:4 A4:8 B4:8 C5:8 B4:8 C5:8 A4:8 | G4:4 A4:8 G4:8 E4:4. r:8 |
    G4:4 G4:8 F4:8 E4:8 G4:8 C5:8 D5:8 | E5:4 E5:8 D5:8 C5:4 r:8 C5:8 | D5:4 D5:4 C5:4 B4:4 | C5:2. r:4 |
    G4:4. F4:8 E4:8 G4:8 C5:8 D5:8 | E5:2 C5:2 | A4:4. B4:8 C5:8 B4:8 C5:8 A4:8 | G4:2 E4:2 |
    G4:4. F4:8 E4:8 G4:8 C5:8 D5:8 | E5:2 C5:4 C5:4 | D5:4 D5:4 C5:4 B4:4 | C5:1 |
    G4:4 G4:8 F4:8 E4:8 G4:8 C5:8 D5:8 | E5:4 E5:8 D5:8 C5:4 C5:8 B4:8 | A4:4 A4:8 B4:8 C5:8 B4:8 C5:8 A4:8 | G4:4 A4:8 G4:8 E4:4. r:8 |
    G4:4 G4:8 F4:8 E4:8 G4:8 C5:8 D5:8 | E5:4 E5:8 D5:8 C5:4 r:8 C5:8 | D5:4 D5:4 C5:4 B4:4 | C5:2. r:4 |
    G4:4. F4:8 E4:8 G4:8 C5:8 D5:8 | E5:2 C5:2 | A4:4. B4:8 C5:8 B4:8 C5:8 A4:8 | G4:2 E4:2 |
    G4:4. F4:8 E4:8 G4:8 C5:8 D5:8 | E5:2 C5:4 C5:4 | D5:4 D5:4 C5:4 B4:4 | C5:1 |
    E5:4 E5:4 D5:4 D5:4 | C5:1`,
  chords: `Eb | Ab | Fm7 Bb7 | Eb Bb7 |
    Eb | Eb | Ab | Eb |
    Eb | G7 Cm | Fm7 Bb7 | Eb |
    Eb | Eb | Ab | Eb |
    Eb | G7 Cm | Fm7 Bb7 | Eb |
    Eb | Eb | Ab | Eb |
    Eb | G7 Cm | Fm7 Bb7 | Eb |
    Eb | Eb | Ab | Eb |
    Eb | G7 Cm | Fm7 Bb7 | Eb |
    Fm7 Bb7 | Eb`,
  arrangement: `drums | drums+ | shout | break |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | break+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | end`,
  horns: `r:1 | r:1 | [Ab3 F4]:4 [Ab3 F4]:4 [Ab3 D4]:4 [Bb3 F4]:4 | [Bb3 G4]:4 r:4 r:2 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:4 [Bb3 G4]:4 r:4 [Bb3 G4]:4 | [C4 Eb4]:1 | r:4 [Bb3 G4]:4 [Bb3 Eb4]:2 |
    r:1 | [B3 F4]:2 [C4 Eb4]:2 | [C4 Ab4]:2 [D4 Ab4]:2 | [Bb3 G4]:2 r:2 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:4 [Bb3 G4]:4 r:4 [Bb3 G4]:4 | [C4 Eb4]:1 | r:4 [Bb3 G4]:4 [Bb3 Eb4]:2 |
    r:1 | [B3 F4]:2 [C4 Eb4]:2 | [C4 Ab4]:2 [D4 Ab4]:2 | [Bb3 G4]:2 r:2 |
    [C4 Ab4]:2 [D4 Ab4]:2 | [Bb3 Eb4 G4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Couplet", from: 5, to: 12 },
    { name: "Refrain", from: 13, to: 20 },
    { name: "Second couplet", from: 21, to: 28 },
    { name: "Grand refrain", from: 29, to: 36 },
    { name: "Fin", from: 37, to: 38 },
  ],
};
