import type { SongSource } from "../core/notation";

/**
 * « Russian Lullaby » (Irving Berlin, 1927), en ré mineur écrit (fa mineur réel), en valse : le refrain, un solo écrit pour
 * le jeu, puis la seconde moitié du refrain. Contrôle : docs/sources.md.
 */
export const russianlullaby: SongSource = {
  id: "russianlullaby",
  title: "Russian Lullaby",
  credit: "Irving Berlin, 1927",
  level: "Facile",
  mood: "Berceuse en valse",
  preview: { from: 5, to: 20 },
  reed: "2",
  bpm: 146,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: -1,
  style: "swing",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:2. | r:2. | r:2. | r:2. |
    D4:2~ D4:8 E4:8 | F4:2~ F4:8 G4:8 | A4:2~ A4:8 F4:8 | A4:2~ A4:8 F4:8 |
    F4:2~ F4:8 A4:8 | E4:2~ E4:8 A4:8 | D4:2.~ | D4:2. |
    F4:2~ F4:8 G4:8 | A4:2~ A4:8 Bb4:8 | C5:2~ C5:8 A4:8 | C5:2~ C5:8 Bb4:8 |
    A4:2~ A4:8 C5:8 | G#4:2~ G#4:8 C5:8 | A4:2.~ | A4:2. |
    A4:2~ A4:8 B4:8 | C#5:2~ C#5:8 D5:8 | F5:2. | E5:2. |
    D5:2. | C5:2~ C5:8 A4:8 | G4:2. | F4:2 G4:4 |
    A4:2~ A4:8 G#4:8 | A4:2~ A4:8 Bb4:8 | G4:2~ G4:8 F#4:8 | G4:2 A4:8 G4:8 |
    F4:2~ F4:8 A4:8 | E4:2~ E4:8 A4:8 | D4:4 D5:4 C5:4 | A4:4 G4:4 E4:4 |
    D4:4 F4:4 A4:4 | C#5:2 A4:4 | C5:4 A4:4 F4:4 | D5:2 B4:4 |
    A4:4 D5:4 F5:4 | E5:2 G#4:4 | A4:4 F4:4 D4:4 | D4:2. |
    A4:4 C5:4 F5:4 | E5:2 C5:4 | A4:4 C5:4 Eb5:4 | D5:2 C#5:4 |
    C5:4 A4:4 F4:4 | G#4:4 E4:4 G#4:4 | A4:4 F4:4 D4:4 | E4:2. |
    A4:2~ A4:8 B4:8 | C#5:2~ C#5:8 D5:8 | F5:2. | E5:2. |
    D5:2. | C5:2~ C5:8 A4:8 | G4:2. | F4:2 G4:4 |
    A4:2~ A4:8 G#4:8 | A4:2~ A4:8 Bb4:8 | G4:2~ G4:8 F#4:8 | G4:2 A4:8 G4:8 |
    F4:2~ F4:8 A4:8 | E4:2~ E4:8 A4:8 | D5:2.~ | D5:2.`,
  chords: `Fm | Fm | C7 | C7 |
    Fm | Eaug | Ab/Eb | Dm7b5 |
    Fm/C | G7 | Fm | Fm |
    Ab | Cm/G | Ab7/F# | Fm Eaug |
    Ab/Eb | Em | Fm | G7 |
    C7 | C7 | Abdim7 | C7/G |
    Fm | Ab7 | Bbm/Db | Db Eb9 |
    Fm/C | Fm | Eb9/G | Bbm/Db |
    Fm/C | C7 | Fm Eb | Cm C7 |
    Fm | Eaug | Ab/Eb | Dm7b5 |
    Fm/C | G7 | Fm | Fm |
    Ab | Cm/G | Ab7/F# | Fm Eaug |
    Ab/Eb | Em | Fm | G7 |
    C7 | C7 | Abdim7 | C7/G |
    Fm | Ab7 | Bbm/Db | Db Eb9 |
    Fm/C | Fm | Eb9/G | Bbm/Db |
    Fm/C | C7 | Fm | Fm`,
  arrangement: `light | light | light | light+ |
    light | light | light | light |
    light | light | light | light |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | groove | groove | groove |
    groove | groove+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Refrain", from: 5, to: 20 },
    { name: "Suite du refrain", from: 21, to: 36 },
    { name: "Solo", from: 37, to: 52 },
    { name: "Dernière moitié", from: 53, to: 68 },
  ],
};
