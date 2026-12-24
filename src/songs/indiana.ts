import type { SongSource } from "../core/notation";

/**
 * « Indiana » (James F. Hanley, 1917), en fa écrit (la♭ réel) : le refrain, un solo be-bop écrit pour le jeu sur sa grille,
 * puis la dernière phrase. Contrôle : docs/sources.md.
 */
export const indiana: SongSource = {
  id: "indiana",
  title: "Indiana",
  credit: "James F. Hanley, 1917",
  level: "Difficile",
  mood: "Swing du grand voyage",
  preview: { from: 2, to: 10 },
  reed: "2½",
  bpm: 156,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:4 C4:4 F4:4 A4:4 | C5:1~ | C5:4 D5:4 C5:4 A4:4 |
    G4:2 D4:2~ | D4:2 E4:4 F4:4 | A4:2. E4:4 | A4:2 G4:2 |
    F4:1~ | F4:4 F4:4 E4:4 Eb4:4 | D4:4 F4:4 Bb4:2~ | Bb4:2 D4:2 |
    C4:4 F4:4 A4:2~ | A4:2 A4:4 A#4:4 | B4:4 A4:4 E4:2~ | E4:2 D4:2 |
    G4:1~ | G4:4 C4:4 F4:4 A4:4 | C5:1~ | C5:4 D5:4 C5:4 A4:4 |
    G4:2 D4:2~ | D4:2 E4:4 F4:4 | A4:2. E4:4 | A4:2 G4:2 |
    F4:1~ | F4:4 r:4 F4:4 G4:4 | A4:4 G#4:4 A4:4 F4:4 | G4:4 A4:4 G4:4 E4:4 |
    F4:2 D4:2~ | D4:2 E4:4 D4:4 | C4:2 F4:4 A4:4 | C5:4 G4:4 Bb4:4 A4:4 |
    F4:1~ | F4:2. r:4 | r:4 C5:4 B4:8 G#4:8 E4:4 | r:4 Bb4:4 A4:8 F#4:8 D4:4 |
    r:8 G4:8 B4:8 D5:8 F5:4 E5:4 | D5:8 B4:8 G4:8 B4:8 F4:2 | r:8 E4:8 G4:8 Bb4:8 D5:4 C5:4 | Bb4:8 G4:8 E4:8 G4:8 C4:2 |
    r:4 F4:8 A4:8 C5:4 D5:4 | Eb5:8 C5:8 A4:8 C5:8 F4:4 A4:4 | Bb4:4 D5:8 F5:8 D5:4 Bb4:4 | F4:4 Bb4:8 D5:8 B4:8 D5:8 F5:8 D5:8 |
    C5:4 A4:8 F4:8 C4:4 F4:4 | F#4:8 A4:8 C5:8 Eb5:8 D5:4 C5:4 | B4:4 G4:8 B4:8 D5:4 F5:4 | E5:8 D5:8 B4:8 G4:8 A4:4 B4:4 |
    Bb4:8 D5:8 F5:8 D5:8 Bb4:4 G4:4 | E4:8 G4:8 Bb4:8 C5:8 F4:4 G4:4 | A4:4 G#4:4 A4:4 F4:4 | G4:4 A4:4 G4:4 E4:4 |
    F4:2 D4:2~ | D4:2 E4:4 D4:4 | C4:2 F4:4 A4:4 | C5:4 G4:4 Bb4:4 A4:4 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Ab7 G7 | F#7 F7 |
    Bb7 | Bb7 | Eb7 | Eb7 |
    Ab | Ab7 | Db | Db Ddim7 |
    Ab/Eb | F7 | Bb7 | Bb7 |
    Bbm7 | Eb7 | Ab7 G7 | F#7 F7 |
    Bb7 | Bb7 | Gm7 | C7 |
    Fm | Dbm | Ab | Gm7 C7 |
    Fm Fm/Eb | Ddim7 | Ab | Bbm7 Eb7 |
    Ab | Ab | Ab7 G7 | F#7 F7 |
    Bb7 | Bb7 | Eb7 | Eb7 |
    Ab | Ab7 | Db | Db Ddim7 |
    Ab/Eb | F7 | Bb7 | Bb7 |
    Bbm7 | Eb7 | Ab | Gm7 C7 |
    Fm Fm/Eb | Ddim7 | Ab | Bbm7 Eb7 |
    Ab Eb7 | Ab6`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo be-bop", from: 35, to: 50 },
    { name: "Dernière phrase", from: 51, to: 58 },
  ],
};
