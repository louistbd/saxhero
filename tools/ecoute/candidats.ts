/** Les saxophones proposés à l'écoute. Celui qui sera choisi prendra la place de `GAME_SAX` (src/audio/timbre.ts). */
import type { SaxSound } from "../../src/audio/sounds";
import { GAME_SAX, type SaxVoice } from "../../src/audio/timbre";
import b from "./sons/b.json";
import c from "./sons/c.json";
import d from "./sons/d.json";
import e from "./sons/e.json";

export interface Candidate {
  readonly letter: string;
  readonly label: string;
  readonly voice: SaxVoice;
}

/** Enchaînements communs aux nouveaux sons : liaisons fondues, vibrato qui vient après l'attaque, salle courte et mate. */
const voice = (id: string, sounds: readonly SaxSound[], change: Partial<SaxVoice> = {}): SaxVoice => ({
  id,
  sounds,
  file: (midi) => `ecoute/${id}/${midi}.mp3`,
  reverb: 0.13,
  room: { decay: 0.15, clear: 0.06 },
  vibrato: { after: 0.45, enter: 0.5, hertz: 4.9, depth: 0.005, level: 0.07, free: true },
  slur: 0.028,
  slurHold: 0.014,
  glide: 0.045,
  slurFrom: 0.42,
  tongue: 0.004,
  release: 0.06,
  varied: true,
  ...change,
});

export const CANDIDATES: readonly Candidate[] = [
  { letter: "A", label: "Le son d'aujourd'hui", voice: GAME_SAX },
  { letter: "B", label: "Le même sax, refait", voice: voice("b", b) },
  { letter: "C", label: "Un autre sax alto", voice: voice("c", c) },
  { letter: "D", label: "Un sax ténor", voice: voice("d", d, { slurHold: 0.02, slurFrom: 0.6 }) },
  { letter: "E", label: "Un autre sax ténor", voice: voice("e", e) },
];
