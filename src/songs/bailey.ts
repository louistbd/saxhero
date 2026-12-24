import type { SongSource } from "../core/notation";

/**
 * « Bill Bailey, Won't You Please Come Home » (Hughie Cannon, 1902) : le refrain, en sol écrit (si♭ réel), puis un solo
 * écrit pour le jeu sur sa seconde moitié. Contrôle : docs/sources.md.
 */
export const bailey: SongSource = {
  id: "bailey",
  title: "Bill Bailey",
  credit: "Hughie Cannon, 1902",
  level: "Moyen",
  mood: "Swing qui file",
  preview: { from: 5, to: 12 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    D4:4 E4:2 G4:4 | B4:4. A#4:8 B4:4 D5:4 | D4:4 E4:2 G4:4 | B4:1 |
    D4:4 E4:2 G4:4 | B4:2 D5:2 | D5:4 F#4:2.~ | F#4:1 |
    D4:4 F#4:2 A4:4 | C5:4 B4:4 C5:4 D5:4 | D4:4 F#4:2 A4:4 | C5:1 |
    D4:4 F#4:2 A4:4 | D5:2 E5:2 | E5:4 B4:2.~ | B4:1 |
    D4:4 E4:2 G4:4 | B4:4. A#4:8 B4:4 D5:4 | D4:4 E4:2 G4:4 | B4:2. D4:4 |
    D4:4 D4:4 G4:4 B4:4 | D5:2 F5:2 | E5:1~ | E5:2. G4:4 |
    G4:4 G4:2 G4:4 | A4:2 G4:2 | D5:4 D5:2 E5:4 | B4:2. B4:4 |
    B4:4 A4:4 G#4:4 A4:4 | C5:2 B4:2 | G4:1~ | G4:4 r:4 r:2 |
    r:8 D4:8 G4:8 A4:8 B4:4 D5:4 | B4:8 A4:8 G4:8 E4:8 D4:2 | r:8 G4:8 B4:8 D5:8 E5:4 D5:4 | Bb4:8 B4:8 G4:4 r:2 |
    r:4 D5:4 B4:8 D5:8 G5:4 | F5:4 D5:8 B4:8 G4:2 | E5:8 C5:8 A4:8 C5:8 B4:4 G#4:4 | A4:2. r:4 |
    r:8 E5:8 G5:8 E5:8 C5:4 E5:4 | G5:8 E5:8 C#5:8 Bb4:8 G4:2 | D5:4 B4:8 D5:8 G4:4 B4:4 | D5:4 B4:8 G#4:8 E4:2 |
    A4:8 C#5:8 E5:8 C#5:8 G5:4 E5:4 | C5:4 A4:4 F#4:4 A4:4 | B4:4 D5:8 B4:8 G4:4 E4:4 | D4:2 r:2 |
    B4:4 A4:4 G#4:4 A4:4 | C5:2 B4:2 | G4:4 r:4 B4:4 D5:4 | G5:1`,
  chords: `Bb G7 | C7 F7 | Bb | F7 |
    Bb | Bb | Bb | Bb |
    Bb | Bb Bdim7 | F7 | F7 |
    F7 | F7 | F7 | F7 |
    F7 | F7 | Bb | Bb |
    Bb | Bb | Bb | Bb |
    Bb | Bb Bb7 | Cm7 G7 | Cm7 |
    Eb | Edim7 | Bb/F | G7 |
    C7 | Cm7 F7 | Bb | C7 F7 |
    Bb | Bb | Bb | Bb |
    Bb | Bb Bb7 | Cm7 G7 | Cm7 |
    Eb | Edim7 | Bb/F | G7 |
    C7 | Cm7 F7 | Bb | Cm7 F7 |
    C7 | Cm7 F7 | Bb F7 | Bb6`,
  arrangement: `shout | shout | groove | break |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout+ | stop | end`,
  horns: `r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    r:1 | r:1 | r:1 | r:1 |
    [Bb3 G4]:2 r:2 | [Bb3 G4]:2 r:2 | [Bb3 F4]:2 r:2 | [B3 F4]:2 r:2 |
    [Bb3 E4]:1 | [Bb3 Eb4]:2 [A3 Eb4]:2 | r:1 | r:1 |
    r:1 | r:1 | r:1 | [Bb3 D4 G4]:1`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Refrain", from: 5, to: 20 },
    { name: "Suite du refrain", from: 21, to: 36 },
    { name: "Solo", from: 37, to: 52 },
    { name: "Fin", from: 53, to: 56 },
  ],
};
