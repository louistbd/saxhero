import type { SongSource } from "../core/notation";

/**
 * « Everybody Loves My Baby » (Jack Palmer et Spencer Williams, 1924), en ré mineur écrit (fa mineur réel), à la
 * manouche : le refrain, qui finit en fa majeur, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const everybodyloves: SongSource = {
  id: "everybodyloves",
  title: "Everybody Loves My Baby",
  credit: "Jack Palmer et Spencer Williams, 1924",
  level: "Facile",
  mood: "Manouche en mineur",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | A4:4 A4:4 F4:8 D4:4. | A4:4 A4:4 F4:8 D4:4. |
    A4:4 A4:4 F4:8 D4:8 F4:4 | A4:4 A4:4 F4:8 D4:8 F4:4 | F4:8 D4:4.~ D4:2 | r:4 E4:8 G4:8~ G4:8 G4:8 E4:4 |
    D4:1 | r:1 | A4:4 A4:4 F4:8 D4:4. | A4:4 A4:4 F4:8 D4:4. |
    A4:4 A4:4 F4:8 D4:8 F4:4 | A4:4 A4:4 F4:8 D4:8 F4:4 | E4:1~ | E4:4 E4:4 E4:4 E4:4 |
    E4:1 | r:2 r:4 G4:4 | F4:4 F4:4 F4:4 F4:4 | F4:8 G4:4 G#4:8~ G#4:4 A4:4 |
    F4:4 F4:4 F4:4 F4:4 | F4:2 r:4 F4:4 | F4:4 F4:4 F4:4 F4:4 | F4:8 G4:4 G#4:8~ G#4:4 A4:4 |
    F4:4 F4:4 E4:4 F4:4 | G4:2 A4:4 A4:4 | A4:4 A4:4 F4:8 D4:4. | A4:4 A4:4 F4:8 D4:4. |
    A4:4 A4:4 F4:8 D4:8 F4:4 | A4:4 A4:4 F4:8 D4:8 F4:4 | F4:8 D4:4.~ D4:2 | r:4 A4:8 C5:8~ C5:8 A4:8 G4:4 |
    F4:1 | r:1 | A4:4 A4:4 F4:8 D4:4. | A4:4 A4:4 F4:8 D4:4. |
    A4:4 A4:4 F4:8 D4:8 F4:4 | A4:4 A4:4 F4:8 D4:8 F4:4 | F4:8 D4:4.~ D4:2 | r:4 A4:8 C5:8~ C5:8 A4:8 G4:4 |
    F4:1~ | F4:4 r:4 r:2`,
  chords: `Fm | Bbm7 C7 | Fm6 | Fm6 |
    Fm6 | Fm6 | Bb7 | Eb7 Ebaug |
    Ab6 | C7 | Fm6 | Fm6 |
    Fm6 | Fm6 | C Dbdim7 | G7/D G7 |
    C Bdim7 | Eb7/Bb Eb7 | Ab7 Abdim7 | Ab7 |
    Ab7 Abdim7 | Ab7 | Db Abaug | Db Bb7 |
    Bb7 | Eb7 C7 | Fm6 | Fm6 |
    Fm6 | Fm6 | Bb7 | Eb7 |
    Ab Db9 | C7 | Fm6 | Fm6 |
    Fm6 | Fm6 | Bb7 | Eb7 |
    Ab | Ab`,
  arrangement: `light | light+ | groove | groove |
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
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
    { name: "Dernière phrase", from: 35, to: 42 },
  ],
};
