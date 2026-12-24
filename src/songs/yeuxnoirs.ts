import type { SongSource } from "../core/notation";

/**
 * Les Yeux noirs, d'après la valse de Florian Hermann (1879), en ré mineur écrit (fa mineur réel), à quatre temps comme
 * les guitaristes manouches. Au milieu, un solo écrit pour le jeu. Contrôle : docs/sources.md.
 */
export const yeuxnoirs: SongSource = {
  id: "yeuxnoirs",
  title: "Les Yeux noirs",
  credit: "D'après Florian Hermann, 1879",
  level: "Moyen",
  mood: "Jazz manouche",
  preview: { from: 5, to: 12 },
  reed: "2½",
  bpm: 152,
  beats: 4,
  beatUnit: 4,
  swing: 0.6,
  fifths: -1,
  style: "manouche",
  genre: "jazz",
  melody: `r:1 | r:1 | r:1 | r:2 G#4:4 A4:4 |
    Bb4:4. A4:8~ A4:2 | r:2 G#4:4 A4:4 | Bb4:4. A4:8~ A4:2 | r:2 A4:4 D5:4 |
    D5:4. C#5:8~ C#5:2 | r:2 E5:4 E5:4 | E5:4. D5:8~ D5:2 | r:2 F5:4 F5:4 |
    F5:4. E5:8~ E5:2 | r:2 E5:4 E5:4 | E5:4. D5:8~ D5:2 | r:2 G#4:4 A4:4 |
    Bb4:4. A4:8~ A4:2 | r:2 F5:4 E5:4 | D5:1~ | D5:2 r:2 |
    r:8 A4:8 C#5:8 E5:8 G5:4 E5:4 | F5:8 E5:8 C#5:8 Bb4:8 A4:2 | r:8 D5:8 F5:8 A5:8 G#5:8 A5:8 F5:4 | D5:4 A4:4 r:2 |
    r:8 E5:8 G5:8 Bb5:8 A5:4 G5:4 | E5:8 F5:8 E5:8 C#5:8 A4:2 | r:8 F5:8 D5:8 Bb4:8 D5:4 F5:4 | A5:4 G5:8 F5:8 D5:2 |
    r:8 G4:8 Bb4:8 D5:8 E5:4 G5:4 | F5:8 E5:8 D5:8 Bb4:8 G4:2 | r:8 A4:8 D5:8 F5:8 E5:4 D5:4 | A5:4 F5:8 D5:8 A4:2 |
    Bb4:8 A4:8 C#5:8 E5:8 G5:4 F5:4 | E5:8 C#5:8 Bb4:8 C#5:8 A4:4 C#5:4 | D5:4 F5:8 D5:8 A4:4 F4:4 | D4:2 G#4:4 A4:4 |
    Bb4:4. A4:8~ A4:2 | r:2 G#4:4 A4:4 | Bb4:4. A4:8~ A4:2 | r:2 A4:4 D5:4 |
    D5:4. C#5:8~ C#5:2 | r:2 E5:4 E5:4 | E5:4. D5:8~ D5:2 | r:2 F5:4 F5:4 |
    F5:4. E5:8~ E5:2 | r:2 E5:4 E5:4 | E5:4. D5:8~ D5:2 | r:2 G#4:4 A4:4 |
    Bb4:4. A4:8~ A4:2 | r:2 F5:4 E5:4 | D5:4 F5:8 D5:8 A4:4 C#5:4 | D5:1`,
  chords: `Fm | Bbm6 | C7 | Fm C7 |
    C7 | C7 | Fm | Fm |
    C7 | C7 | Db | Db |
    Bbm6 | Bbm6 | Fm | Fm |
    C7 | C7 | Fm | Fm C7 |
    C7 | C7 | Fm | Fm |
    C7 | C7 | Db | Db |
    Bbm6 | Bbm6 | Fm | Fm |
    C7 | C7 | Fm | Fm C7 |
    C7 | C7 | Fm | Fm |
    C7 | C7 | Db | Db |
    Bbm6 | Bbm6 | Fm | Fm |
    C7 | C7 | Fm C7 | Fm6`,
  arrangement: `light | light | light | light+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    groove | groove | groove | groove |
    groove | groove | groove | groove+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout | shout | shout |
    shout | shout | shout | shout+ |
    shout | shout | shout | shout |
    shout | shout | shout+ | end`,
  sections: [
    { name: "Introduction", from: 1, to: 3 },
    { name: "Thème", from: 4, to: 20 },
    { name: "Solo", from: 21, to: 36 },
    { name: "Thème, plus fort", from: 37, to: 52 },
  ],
};
