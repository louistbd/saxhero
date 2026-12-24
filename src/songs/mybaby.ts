import type { SongSource } from "../core/notation";

/**
 * « My Baby Just Cares for Me » (Walter Donaldson, 1930), en sol écrit (si♭ réel) : refrain, solo écrit pour le jeu, puis la
 * dernière phrase. L'accompagnement est à nous. Contrôle : docs/sources.md.
 */
export const mybaby: SongSource = {
  id: "mybaby",
  title: "My Baby Just Cares for Me",
  credit: "Walter Donaldson, 1930",
  level: "Moyen",
  mood: "Swing élégant",
  preview: { from: 5, to: 12 },
  reed: "2½",
  bpm: 138,
  beats: 4,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:1 |
    r:4 G4:4 F#4:8 F#4:8 E4:4 | F#4:4 G4:4 F#4:4 r:4 | r:4 G4:4 F#4:8 F#4:8 E4:4 | F#4:4 G4:4 F#4:4 r:4 |
    r:4 G4:4 F#4:8 F#4:8 G4:4 | F#4:2 E4:2 | C5:1~ | C5:1 |
    r:4 C5:4 C5:8 B4:8 C5:4 | B4:2 F#4:2 | A4:4. G4:8~ G4:2 | A4:4. G4:8~ G4:2 |
    r:4 A4:4 A4:8 G#4:8 A4:4 | D#4:2 E4:2 | B4:4. D5:8~ D5:2 | B4:4. A4:8~ A4:2 |
    r:4 G4:4 F#4:8 F#4:8 E4:4 | F#4:4 G4:4 F#4:4 r:4 | r:4 G4:4 F#4:8 F#4:8 E4:4 | F#4:4 G4:4 F#4:4 r:4 |
    r:4 F4:4 F4:8 F4:8 E4:4 | D#4:2 E4:2 | C5:1~ | C5:1 |
    r:4 E5:4 E5:8 D#5:8 E5:4 | F#5:2 C#5:2 | D5:1 | E5:1 |
    r:4 C5:4 C5:8 E5:8 E4:4 | B4:2 B4:2 | G4:1~ | G4:2. r:4 |
    r:8 D5:8 B4:8 D5:8 F#5:4 D5:4 | B4:8 A4:8 F#4:8 A4:8 D4:2 | r:8 G4:8 B4:8 D5:8 E5:4 D5:4 | B4:4 A#4:8 B4:8 D5:2 |
    r:8 B4:8 D5:8 G5:8 E5:4 C5:4 | D5:4 B4:4 C#5:4 Bb4:4 | A4:8 C5:8 E5:8 G5:8 G#5:4 E5:4 | A4:2. r:4 |
    r:4 E5:4 E5:8 D#5:8 E5:4 | F#5:2 C#5:2 | D5:1 | E5:1 |
    r:4 C5:4 C5:8 E5:8 E4:4 | B4:2 B4:2 | G4:4 B4:8 D5:8 E5:4 D5:4 | G5:1`,
  chords: `Bb Gm7 | Cm7 F7 | Bb Gm7 | Cm7 F7 |
    Bbmaj7 Faug | Bbmaj7 Faug | Bbmaj7 Faug | Bbmaj7 Faug |
    Bb Eb9 | Dm Dbdim7 | Cm7 Gaug | Cm7 |
    Am7b5 | D7 | Gm | Gm |
    C7 | C7 C9 | F7 | F7 |
    Bb Faug | Bbmaj7 Faug | Bb Faug | Bbmaj7 Faug |
    G7 | D/G G7 | Cm Ab/C | Cm6 |
    Ebmaj7 | A7 | Dm | G7 Gaug |
    Cm7 | C7 F7 | Bb Gm7 | Cm7 F7 |
    Bbmaj7 Faug | Bbmaj7 Faug | Bbmaj7 Faug | Bbmaj7 Faug |
    Bb Eb9 | Dm Dbdim7 | Cm7 Gaug | Cm7 |
    Ebmaj7 | A7 | Dm | G7 Gaug |
    Cm7 | C7 F7 | Bb F7 | Bb6`,
  arrangement: `light | light | light | light+ |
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
    shout | shout+ | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Refrain", from: 5, to: 20 },
    { name: "Suite du refrain", from: 21, to: 36 },
    { name: "Solo", from: 37, to: 44 },
    { name: "Dernière phrase", from: 45, to: 52 },
  ],
};
