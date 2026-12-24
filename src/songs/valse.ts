import type { SongSource } from "../core/notation";

/**
 * Valse jazz originale écrite pour le jeu, en sol écrit (si♭ réel) : thème, réponse en mineur, solo, puis la réponse.
 */
export const valse: SongSource = {
  id: "valse",
  title: "Valse du petit matin",
  credit: "Composition originale, 2026",
  level: "Difficile",
  mood: "Valse jazz",
  preview: { from: 5, to: 20 },
  reed: "2½",
  bpm: 150,
  beats: 3,
  beatUnit: 4,
  swing: 0.62,
  fifths: 1,
  style: "swing",
  genre: "jazz",
  melody: `r:2. | r:2. | r:2. | r:2. |
    B4:4. D5:8 F#5:4 | E5:2 D5:4 | C5:4. E5:8 A5:4 | F#5:2. |
    F#5:4 E5:4 D5:4 | B4:4. G#4:8 B4:4 | C5:4 A4:4 E4:4 | F#4:2. |
    B4:4. D5:8 G5:4 | F5:2 D5:4 | E5:4. C5:8 E5:4 | G5:4 E5:4 C#5:4 |
    D5:2 B4:4 | G#4:4 B4:4 D5:4 | C5:4 A4:4 G4:4 | F#4:2. |
    r:4 E4:4 G4:4 | B4:2. | r:4 D#4:4 F#4:4 | A4:2. |
    G4:4 B4:4 E5:4 | C#5:4. B4:8 A4:4 | C5:4 E5:4 G5:4 | F#5:2 D5:4 |
    B4:4. D5:8 G5:4 | F5:2 D5:4 | E5:4. C5:8 E5:4 | G5:4 E5:4 C#5:4 |
    E5:4 C5:4 A4:4 | F#4:4 A4:4 C5:4 | G4:2.~ | G4:2. |
    r:8 D5:8 B4:8 D5:8 G5:4 | E5:8 D5:8 B4:8 G4:8 E4:4 | A4:8 C5:8 E5:8 G5:8 E5:4 | F#5:8 E5:8 C5:8 A4:8 F#4:4 |
    B4:8 D5:8 F#5:8 A5:8 F#5:4 | G#5:4 E5:4 B4:4 | C5:8 B4:8 A4:8 G4:8 E4:4 | F#4:4 A4:4 C5:4 |
    D5:4. B4:8 G4:4 | F5:8 D5:8 B4:8 G4:8 F4:4 | E4:8 G4:8 C5:8 E5:8 G5:4 | G5:8 E5:8 C#5:8 Bb4:8 G4:4 |
    B4:4 D5:4 G5:4 | G#5:8 E5:8 D5:8 B4:8 G#4:4 | A4:4 C5:4 E5:4 | D5:2 A4:4 |
    r:4 E4:4 G4:4 | B4:2. | r:4 D#4:4 F#4:4 | A4:2. |
    G4:4 B4:4 E5:4 | C#5:4. B4:8 A4:4 | C5:4 E5:4 G5:4 | F#5:2 D5:4 |
    B4:4. D5:8 G5:4 | F5:2 D5:4 | E5:4. C5:8 E5:4 | G5:4 E5:4 C#5:4 |
    E5:4 C5:4 A4:4 | F#4:4 A4:4 C5:4 | G4:4 B4:4 D5:4 | G5:2.`,
  chords: `Bbmaj7 | Gm7 | Cm7 | F7 |
    Bbmaj7 | Gm7 | Cm7 | F7 |
    Dm7 | G7 | Cm7 | F7 |
    Bbmaj7 | Bb7 | Ebmaj7 | Edim7 |
    Bb/F | G7 | Cm7 | F7 |
    Gm7 | Gm7 | D7 | D7 |
    Gm7 | C7 | Cm7 | F7 |
    Bbmaj7 | Bb7 | Ebmaj7 | Edim7 |
    Cm7 | F7 | Bb6 | Bb6 |
    Bbmaj7 | Gm7 | Cm7 | F7 |
    Dm7 | G7 | Cm7 | F7 |
    Bbmaj7 | Bb7 | Ebmaj7 | Edim7 |
    Bb/F | G7 | Cm7 | F7 |
    Gm7 | Gm7 | D7 | D7 |
    Gm7 | C7 | Cm7 | F7 |
    Bbmaj7 | Bb7 | Ebmaj7 | Edim7 |
    Cm7 | F7 | Bb6 | Bb6`,
  arrangement: `light | light | light | light+ |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "Thème", from: 5, to: 20 },
    { name: "Réponse", from: 21, to: 36 },
    { name: "Solo", from: 37, to: 52 },
    { name: "Dernière réponse", from: 53, to: 68 },
  ],
};
