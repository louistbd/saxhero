import type { SongSource } from "../core/notation";

/**
 * « But Not for Me » (George Gershwin, 1930), en fa écrit (la♭ réel) : le refrain, un solo écrit pour le jeu, puis la
 * dernière phrase. Contrôle : docs/sources.md.
 */
export const butnotforme: SongSource = {
  id: "butnotforme",
  title: "But Not for Me",
  credit: "George Gershwin, 1930",
  level: "Moyen",
  mood: "Swing moqueur",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 140,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:4 G4:4 A4:4 G4:4 | A4:2 G4:4 F4:4~ | F4:4 G4:4 A4:4 G4:4 |
    A4:1 | r:4 G4:4 A4:4 G4:4 | A4:2 G4:4 F4:4~ | F4:4 G4:4 A4:4 G4:4 |
    A4:1 | r:4 A4:4 Bb4:4 C5:4 | C#5:2 D5:4 F5:4 | r:4 G4:4 A4:4 Bb4:4 |
    B4:2 C5:4 F5:4 | r:4 F4:4 G4:4 A4:4 | A4:2 Bb4:4 F5:4 | r:4 F5:4 D5:4 Bb4:4 |
    G4:1 | r:4 G4:4 A4:4 G4:4 | A4:2 G4:4 F4:4~ | F4:4 G4:4 A4:4 G4:4 |
    A4:1 | r:4 G4:4 A4:4 G4:4 | A4:2 G4:4 F4:4~ | F4:4 G4:4 A4:4 G4:4 |
    A4:1 | r:4 A4:4 Bb4:4 C5:4 | C#5:2 D5:4 F5:4 | r:4 G4:4 A4:4 Bb4:4 |
    B4:2 C5:4 G5:4 | r:4 F5:4 D5:4 Bb4:4 | A4:1 | G4:1 |
    F4:1~ | F4:2. r:4 | B4:4 D5:8 B4:8 G4:4 F4:4 | Bb4:8 D5:8 C5:8 Bb4:8 G4:4 E4:4 |
    F4:4 A4:8 C5:8 E5:4 C5:4 | D5:8 C5:8 A4:8 F4:8 D4:2 | r:4 G4:8 B4:8 D5:4 F5:4 | E5:8 D5:8 Bb4:8 G4:8 C5:4 Bb4:4 |
    A4:8 C5:8 F5:8 C5:8 A4:4 F4:4 | r:4 Eb5:8 C5:8 A4:4 F4:4 | C#5:2 D5:4 F5:4 | r:4 G4:4 A4:4 Bb4:4 |
    B4:2 C5:4 G5:4 | r:4 F5:4 D5:4 Bb4:4 | A4:1 | G4:1 |
    F4:1~ | F4:1`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Fm7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Ebm7 Ab7 | Dbmaj7 | Dbm7 F#7 |
    Abmaj7 | Abmaj7 | Fm7 | Bb7 |
    Bbm7 | Eb7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Fm7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Ebm7 Ab7 | Dbmaj7 | Dbm7 F#7 |
    Abmaj7 | Fm7 | Bbm7 | Eb7 |
    Abmaj7 | Abmaj7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Fm7 | Bb7 | Bbm7 Eb7 |
    Abmaj7 | Ebm7 Ab7 | Dbmaj7 | Dbm7 F#7 |
    Abmaj7 | Fm7 | Bbm7 | Eb7 |
    Ab Db7 | Ab6`,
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
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 1 },
    { name: "Refrain", from: 2, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Solo", from: 35, to: 42 },
    { name: "Dernière phrase", from: 43, to: 50 },
  ],
};
