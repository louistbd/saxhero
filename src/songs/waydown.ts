import type { SongSource } from "../core/notation";

/**
 * « Way Down Yonder in New Orleans » (Henry Creamer et Turner Layton, 1922), en fa écrit (la♭ réel), en swing : le
 * refrain, puis sa dernière phrase. Contrôle : docs/sources.md.
 */
export const waydown: SongSource = {
  id: "waydown",
  title: "Way Down Yonder in New Orleans",
  credit: "Henry Creamer et Turner Layton, 1922",
  level: "Moyen",
  mood: "Swing du Sud",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 144,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | A4:8 A4:4 A4:8~ A4:2 |
    r:4 G4:8 E4:8 G4:8 E4:8 G4:4 | E4:8 E4:4 E4:8~ E4:2 | r:4 D4:8 E4:8 F4:8 G4:8 A4:4 | C5:2 C5:2 |
    r:4 D5:4 D5:8 D5:4 A4:8~ | A4:1 | C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | A4:8 A4:4 A4:8~ A4:2 |
    r:4 G4:8 E4:8 G4:8 E4:8 G4:4 | E4:8 E4:4 E4:8~ E4:2 | Eb4:4 r:4 r:8 F4:8 G4:8 A4:8 | C5:4 A4:4 G4:8 F4:4 G4:8~ |
    G4:2~ G4:8 F4:8 A4:8 F4:8 | G4:1 | G4:4 r:4 r:8 A4:8 B4:8 C5:8 | D5:4 B4:4 A4:8 G4:4 C5:8~ |
    C5:2~ C5:8 C5:8 D5:8 A4:8 | C5:1 | C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | D5:8 D5:4 D5:8~ D5:2 |
    C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | Db5:1 | C5:8 C5:4 C5:8~ C5:8 D5:8 A4:4 | C5:2 A4:2 |
    F4:1 | r:1 | C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | D5:8 D5:4 D5:8~ D5:2 |
    C5:8 C5:4 C5:8~ C5:8 A4:8 C5:4 | Db5:1 | C5:8 C5:4 C5:8~ C5:8 D5:8 A4:4 | C5:2 A4:2 |
    F4:1~ | F4:2~ F4:8 r:8 r:4`,
  chords: `Ab Fm7 | Bbm7 Eb7 | Eb7/Bb Eb7 | Bbm7 Eb7 |
    Abmaj7 | Abmaj7 | Abmaj7 | Eb7/Bb Adim7 |
    Bbm7 Ebaug | Ab Adim7 | Eb7/Bb Eb7 | Bbm7 Eb7 |
    Abmaj7 | Abmaj7 | Ebm7 Ab7 | Ebm7 Ab9 |
    Db6 Abaug | Db6 B7 | Bb7 | Bb7 |
    Bbm7 Ebdim7 | Eb7 | Ab | Abdim7 |
    Ab | E7 | Ab Adim7 | Bbm7 Eb7 |
    Ab Adim7 | Bbm7 Eb7 | Ab | Abdim7 |
    Ab | E7 | Ab Adim7 | Bbm7 Eb7 |
    Ab | Bbm7 Ab6`,
  arrangement: `light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove+ | shout | shout |
    shout | shout | shout | shout+ |
    stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 30 },
    { name: "Dernière phrase", from: 31, to: 38 },
  ],
};
