import type { SongSource } from "../core/notation";

/**
 * « I'll Get By » (Fred Ahlert, 1928), en do écrit (mi♭ réel), à la manouche : le refrain, puis sa dernière phrase.
 * Contrôle : docs/sources.md.
 */
export const illgetby: SongSource = {
  id: "illgetby",
  title: "I'll Get By",
  credit: "Fred Ahlert, 1928",
  level: "Facile",
  mood: "Manouche confiant",
  preview: { from: 3, to: 10 },
  reed: "2",
  bpm: 148,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: 0,
  style: "manouche",
  genre: "jazz",
  playedBy: ["John Coltrane"],
  melody: `r:1 | r:1 | C4:4 D4:4 C4:2~ | C4:2 D4:2 |
    E4:4 G4:4 D5:2~ | D5:2 C5:2 | D4:1~ | D4:2 E4:2 |
    F4:4 A4:4 E5:2~ | E5:2 D5:2 | C5:4 B4:4 B4:2~ | B4:2 C5:2 |
    B4:4 A4:4 A4:2~ | A4:2 B4:2 | A4:4 G4:4 G4:2~ | G4:1 |
    C4:4 D4:4 C4:2~ | C4:2 D4:2 | E4:4 G4:4 D5:2~ | D5:2 C5:2 |
    D4:1~ | D4:2 E4:2 | F4:4 A4:4 E5:2~ | E5:2 D5:2 |
    C5:4 E4:4 B4:2~ | B4:2 A4:2 | G4:4 F4:4 A4:2~ | A4:2 E5:2 |
    C5:1~ | C5:2. r:4 | F4:4 A4:4 E5:2~ | E5:2 D5:2 |
    C5:4 E4:4 B4:2~ | B4:2 A4:2 | G4:4 F4:4 A4:2~ | A4:2 E5:2 |
    C5:1~ | C5:2. r:4`,
  chords: `Eb Cm7 | Fm7 Bb7 | Eb6 | Eb6 Bb7 |
    Ebmaj7 Dm7 | Dm7 Gaug | Ab6 | Ab6 C7/G |
    Fm7 F9 | F9 | Bb7 | Bb7 F#dim7 |
    Bb7/F Bb7 | Bb7 Bbaug | Eb Edim7 | Fm7 Bb9 |
    Eb6 | Eb6 Bb7 | Ebmaj7 Dm7 | Dm7 Gaug |
    Ab6 | Ab6 C7/G | Fm7 G7 | G7 |
    Cm C7 | C7 Caug | Fm7 | Fm7 Bb7 |
    Eb6 B6 | Emaj7 Eb6 | Fm7 G7 | G7 |
    Cm C7 | C7 Caug | Fm7 | Fm7 Bb7 |
    Eb6 B6 | Emaj7 Eb6`,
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
