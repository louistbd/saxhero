import type { SongSource } from "../core/notation";

/**
 * « That's a Plenty » (Lew Pollack, 1914), en ré mineur écrit (fa mineur réel), façon Nouvelle-Orléans : le couplet
 * mineur, puis le refrain en fa majeur, joué deux fois. Contrôle : docs/sources.md.
 */
export const thatsaplenty: SongSource = {
  id: "thatsaplenty",
  title: "That's a Plenty",
  credit: "Lew Pollack, 1914",
  level: "Difficile",
  mood: "Dixieland endiablé",
  preview: { from: 3, to: 10 },
  reed: "3",
  bpm: 132,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "nouvelle-orleans",
  genre: "jazz",
  melody: `r:1 | r:1 | D5:4 C#5:4 D5:4 C#5:4 | D5:4 C#5:8 C5:8~ C5:8 C5:8 B4:8 B4:8 |
    Bb4:4 A4:4 Bb4:4 A4:4 | Bb4:4 A4:8 G4:8~ G4:8 G4:8 F4:8 F4:8 | E4:8 Bb4:4 A4:8~ A4:4 r:4 | r:8 E4:4 Bb4:8 A4:4 r:8 A4:8~ |
    A4:8 D5:4 A4:8 F4:8t G4:8t G#4:8t A4:8 F4:8 | D4:8 F4:8 D4:8 E4:8~ E4:8 A4:4 r:8 | A4:8 D5:4 A4:8 G4:4 F4:8 D4:8~ | D4:2 D5:4 D#4:8t F#4:8t A4:8t |
    Bb4:8 G4:4 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | A4:4 F4:4 A4:4 r:8 F4:8 | A4:8 F4:8 A4:8 F4:8~ F4:8 D5:4 C5:8 |
    Bb4:4 G4:8 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | r:8 C5:4 D5:8 F5:8 D5:4 F5:8 | Db5:8 Bb4:4 G4:8 F4:4 r:4 |
    Bb4:8 G4:4 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | A4:4 F4:4 A4:4 r:8 F4:8 | A4:8 F4:8 A4:8 F4:8~ F4:8 D5:4 C5:8 |
    B4:4 G#4:8 F4:8 D4:8 F4:8 G#4:8 B4:8 | C5:8 B4:8 Bb4:8 A4:8~ A4:8 E5:4 D5:8 | C5:8 Bb4:8 C5:8 Bb4:8 A4:8 A4:4 F4:8~ | F4:2 r:2 |
    Bb4:8 G4:4 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | A4:4 F4:4 A4:4 r:8 F4:8 | A4:8 F4:8 A4:8 F4:8~ F4:8 D5:4 C5:8 |
    Bb4:4 G4:8 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | r:8 C5:4 D5:8 F5:8 D5:4 F5:8 | Db5:8 Bb4:4 G4:8 F4:4 r:4 |
    Bb4:8 G4:4 Bb4:8~ Bb4:4 r:8 G4:8 | Bb4:8 G4:8 Bb4:8 G4:8~ G4:8 C5:4 Bb4:8 | A4:4 F4:4 A4:4 r:8 F4:8 | A4:8 F4:8 A4:8 F4:8~ F4:8 D5:4 C5:8 |
    B4:4 G#4:8 F4:8 D4:8 F4:8 G#4:8 B4:8 | C5:8 B4:8 Bb4:8 A4:8~ A4:8 E5:4 D5:8 | C5:8 Bb4:8 C5:8 Bb4:8 A4:8 A4:4 F4:8~ | F4:2. r:4`,
  chords: `Fm | Bbm7 C7 | Fm | Fm |
    Fm | Fm | C7 | C7 |
    Fm Fm7/Eb | Db7 C7 | Fm C7 | Fm |
    Bbm7 | Eb7 | Ab | Abmaj7 Ab6 |
    Bbm7 | Eb7 | Ab Bdim7 | Bbm7b5 Ab6 |
    Bbm7 | Eb7 | Ab | Abmaj7 Ab6 |
    Bdim7 | Ab7 F7 | Bbm7 Eb7 | Ab |
    Bbm7 | Eb7 | Ab | Abmaj7 Ab6 |
    Bbm7 | Eb7 | Ab Bdim7 | Bbm7b5 Ab6 |
    Bbm7 | Eb7 | Ab | Abmaj7 Ab6 |
    Bdim7 | Ab7 F7 | Bbm7 Eb7 | Ab`,
  arrangement: `drums | drums+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout | shout | shout |
    shout | shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 28 },
    { name: "Second refrain", from: 29, to: 44 },
  ],
};
