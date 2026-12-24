import type { SongSource } from "../core/notation";

/**
 * « My Melancholy Baby » (Ernie Burnett, 1912), en do écrit (mi♭ réel), en ballade : le refrain entier. Contrôle :
 * docs/sources.md.
 */
export const melancholybaby: SongSource = {
  id: "melancholybaby",
  title: "My Melancholy Baby",
  credit: "Ernie Burnett, 1912",
  level: "Moyen",
  mood: "Ballade consolante",
  preview: { from: 3, to: 10 },
  reed: "2½",
  bpm: 92,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "swing",
  genre: "jazz",
  playedBy: ["Charlie Parker"],
  melody: `r:1 | r:1 | E4:8 G4:8 E4:8 D#4:8~ D#4:2 | E4:8 G4:8 E4:8 D#4:8~ D#4:2 |
    E4:8 G4:8 A4:8 B4:8 D5:8 C5:8 G4:8 E4:8 | G4:4 F#4:4 F4:2 | F4:8 A4:8 F4:8 E4:8~ E4:2 | F4:8 A4:8 F4:8 E4:8~ E4:2 |
    D4:8 E4:8 F#4:8 G4:8 A4:8 G#4:8 A4:8 B4:8 | A4:4 G#4:4 G4:2 | E4:8 G4:8 E4:8 D#4:8~ D#4:2 | E4:8 G4:8 E4:8 D#4:8~ D#4:2 |
    E4:8 G4:8 A4:8 B4:8 D5:8 C5:8 G4:8 E4:8 | G4:4 F#4:4 F4:2 | F#4:8 G4:8 G#4:8 A4:8~ A4:2 | G4:8 A4:8 A#4:8 B4:8~ B4:2 |
    A4:8 B4:8 A4:8 B4:8 A4:8 F#4:8 E4:8 D4:8 | A4:4 G#4:4 G4:2 | E4:8 F4:8 F#4:8 G4:8 D5:8 C5:8 G4:8 F4:8 | F4:2 E4:2 |
    E4:8 D4:8 C#4:8 D4:8 F4:4 B4:4 | A4:2. r:4 | D4:8 E4:8 F4:8 G4:8 A4:8 C5:8 B4:8 A4:8 | E4:2 D4:2 |
    D4:8 C4:8 B3:8 C4:8 D4:8 C4:8 D4:8 E4:8 | G4:2. r:4 | E4:8 F4:8 F#4:8 G4:8 D5:8 C5:8 G4:8 F4:8 | F4:2 E4:2 |
    E4:8 D4:8 C#4:8 D4:8 F4:4 B4:4 | A4:2. r:4 | A4:8 G#4:8 A4:8 B4:8 C5:4 B4:8 A4:8 | G4:8 F#4:8 G4:8 G#4:8 A4:4. E4:8 |
    F4:8 G4:8 G#4:8 A4:8 E4:8 G4:8 E4:8 D4:8 | C4:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb B7 | Eb B7 |
    Eb | Eb/G Bb7 | Fm C7 | Fm C7 |
    F7 | Bb7 | Eb B7 | Eb B7 |
    Eb | Eb/G Bb7 | F7 | Bb G7 |
    C7 F7 | Fm7 Bb7 | Eb Gm7b5 | Db7 C7 |
    Fm7 Caug | Fm7 C7 | Fm7 Bb7 | F7 Bb7 |
    Eb F7 | Bb Bb7/D | Eb Gm7b5 | Db7 C7 |
    Fm7 Caug | Fm7 C7 | Fm7 F#dim7 | Gm7 C7 |
    Fm Bb7 | Eb`,
  arrangement: `light | light+ | light | light |
    light | light | light | light |
    light | light+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove |
    groove | groove+ | groove | groove |
    groove | groove | groove | groove+ |
    groove | end`,
  sections: [
    { name: "Introduction", from: 1, to: 2 },
    { name: "Refrain", from: 3, to: 18 },
    { name: "Suite du refrain", from: 19, to: 34 },
  ],
};
