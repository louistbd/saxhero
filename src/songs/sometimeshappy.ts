import type { SongSource } from "../core/notation";

/**
 * « Sometimes I'm Happy » (Vincent Youmans, 1927), en fa écrit (la♭ réel), en bossa : le refrain, puis sa dernière
 * phrase. Contrôle : docs/sources.md.
 */
export const sometimeshappy: SongSource = {
  id: "sometimeshappy",
  title: "Sometimes I'm Happy",
  credit: "Vincent Youmans, 1927",
  level: "Facile",
  mood: "Bossa changeante",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "bossa",
  genre: "jazz",
  melody: `r:1 | r:1 | r:4 G#4:4 A4:4 A4:4 | A4:4 Bb4:2. |
    r:4 G#4:4 A4:4 A4:4 | A4:4 G4:2. | r:4 G#4:4 A4:4 A4:4 | A4:4 Bb4:2. |
    r:4 G#4:4 A4:4 A4:4 | A4:4 G4:2. | r:4 G#4:4 A4:4 C5:4 | Eb5:2 Eb5:2 |
    D5:4 E4:4 F4:4 Db5:4~ | Db5:1 | r:4 E4:4 F4:4 A4:4 | C5:2 C5:2 |
    Bb4:4 F4:4 A4:4 G4:4~ | G4:1 | r:4 G#4:4 A4:4 A4:4 | A4:4 Bb4:2. |
    r:4 G#4:4 A4:4 A4:4 | A4:4 G4:2. | r:4 G#4:4 A4:4 A4:4 | A4:4 Bb4:2. |
    r:4 G#4:4 A4:4 A4:4 | A4:4 G4:2. | r:4 G#4:4 A4:4 C5:4 | Eb5:2 Eb5:2 |
    D5:4 E4:4 F4:4 Db5:4~ | Db5:1 | r:4 G#4:4 A4:4 C5:4 | Bb4:4 G4:4 A4:2 |
    F4:1~ | F4:2 r:2 | r:4 G#4:4 A4:4 C5:4 | Eb5:2 Eb5:2 |
    D5:4 E4:4 F4:4 Db5:4~ | Db5:1 | r:4 G#4:4 A4:4 C5:4 | Bb4:4 G4:4 A4:2 |
    F4:1~ | F4:2 r:2`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Abmaj7 | Bbm7/Eb |
    Abmaj7 | Eb7 | Abmaj7 | Bbm7/Eb |
    Abmaj7 | Eb7 | Ab Abmaj7 | Ebm7 D7 |
    Dbmaj7 | Dbm7 F#9 | Ab | F#7 F9 |
    Bbm7 | E7 Eb9 | Abmaj7 | Bbm7/Eb |
    Abmaj7 | Eb7 | Abmaj7 | Bbm7/Eb |
    Abmaj7 | Eb7 | Ab Abmaj7 | Ebm7 D7 |
    Dbmaj7 | Dbm7 F#9 | Ab Abmaj7 | Bbm7 Eb7 |
    Ab6 | Ab6 | Ab Abmaj7 | Ebm7 D7 |
    Dbmaj7 | Dbm7 F#9 | Ab Abmaj7 | Bbm7 Eb7 |
    Ab6 | Ab6`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
