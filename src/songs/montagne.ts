import type { SongSource } from "../core/notation";

/**
 * Dans l'antre du roi de la montagne (Grieg, 1876), en ré mineur écrit (fa mineur réel). Le même pas de loup trois
 * fois : dans le grave, à la dominante, puis une octave plus haut pendant que l'orchestre grossit. Le tempo ne bouge
 * pas : c'est l'orchestre qui accélère le cœur. Contrôle : docs/sources.md.
 */
export const montagne: SongSource = {
  id: "montagne",
  title: "Le Roi de la montagne",
  credit: "Edvard Grieg, Peer Gynt, 1876",
  level: "Difficile",
  mood: "Électro qui monte, qui monte",
  preview: { from: 21, to: 28 },
  reed: "3",
  bpm: 126,
  beats: 4,
  beatUnit: 4,
  swing: 0.5,
  fifths: -1,
  style: "house",
  melody: `r:1 | r:1 | r:1 | r:1 |
    D4:8 E4:8 F4:8 G4:8 A4:8 F4:8 A4:4 | G#4:8 E4:8 G#4:4 G4:8 Eb4:8 G4:4 | D4:8 E4:8 F4:8 G4:8 A4:8 F4:8 A4:8 D5:8 | C5:8 A4:8 F4:8 A4:8 C5:2 |
    D4:8 E4:8 F4:8 G4:8 A4:8 F4:8 A4:4 | G#4:8 E4:8 G#4:4 G4:8 Eb4:8 G4:4 | D4:8 E4:8 F4:8 G4:8 A4:8 F4:8 A4:8 D5:8 | C5:8 A4:8 F4:8 A4:8 C5:2 |
    A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:8 C#5:8 E5:4 | A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:2 |
    A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:8 C#5:8 E5:4 | A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:2 |
    D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:4 | G#5:8 E5:8 G#5:4 G5:8 Eb5:8 G5:4 | D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:8 D6:8 | C6:8 A5:8 F5:8 A5:8 C6:2 |
    D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:4 | G#5:8 E5:8 G#5:4 G5:8 Eb5:8 G5:4 | D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:8 D6:8 | C6:8 A5:8 F5:8 A5:8 C6:2 |
    A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:8 C#5:8 E5:4 | A4:8 B4:8 C#5:8 D5:8 E5:8 C#5:8 E5:4 | F5:8 C#5:8 F5:4 E5:2 |
    D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:4 | G#5:8 E5:8 G#5:4 G5:8 Eb5:8 G5:4 | D5:8 E5:8 F5:8 G5:8 A5:8 F5:8 A5:8 D6:8 | C6:8 A5:8 F5:8 A5:8 C6:2 |
    D4:8 E4:8 F4:8 G4:8 A4:8 F4:8 A4:8 D5:8 | C#5:8 A4:8 C#5:8 E5:8 D5:2 | r:4 D5:4 r:4 D5:4 | D5:1`,
  chords: `Fm | Fm | Fm | C7 |
    Fm | G Gb | Fm | Ab |
    Fm | G Gb | Fm | Ab |
    C | Caug C | C | Caug C |
    C | Caug C | C | Caug C |
    Fm | G Gb | Fm | Ab |
    Fm | G Gb | Fm | Ab |
    C | Caug C | C | Caug C |
    Fm | G Gb | Fm | Ab |
    Fm | C7 Fm | Fm C7 | Fm`,
  arrangement: `drums | drums | drums | drums+ |
    light | light | light | light |
    light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | break+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    light | light | light | break+ |
    shout | shout | shout | shout+ |
    shout | shout | stop | end`,
  sections: [
    { name: "Introduction", from: 1, to: 4 },
    { name: "À pas de loup", from: 5, to: 12 },
    { name: "Les trolls approchent", from: 13, to: 20 },
    { name: "Une octave plus haut", from: 21, to: 28 },
    { name: "Dernier souffle", from: 29, to: 32 },
    { name: "La poursuite", from: 33, to: 40 },
  ],
};
