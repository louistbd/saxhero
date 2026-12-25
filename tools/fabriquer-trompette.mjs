/**
 * Fabrique les trompettes du jeu (public/sons/<voix>-*.mp3 et src/audio/trompette.ts), voir CREDITS.md. Toutes viennent des mêmes
 * séances de la bibliothèque VSCO 2 Community Edition (Versilian Studios, CC0) :
 * - trompette : jouée fort, ramenée vers le timbre de la même note jouée doucement ;
 * - fanfare : jouée fort, telle quelle ;
 * - bugle : jouée doucement, ronde et sombre ;
 * - sourdine : avec une sourdine Harmon, celle des ballades de jazz.
 *
 *   node tools/fabriquer-trompette.mjs [dossier de travail]
 *
 * Il faut git et ffmpeg. Les sources vont dans le dossier de travail, jamais dans le projet.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { decode } from "./ondes.mjs";
import { build, clone, NAMES, range, source } from "./voix.mjs";

const FOLDER = "Brass/Trumpet";
const root = source("vsco2", (d) => clone(d, "https://github.com/sgossner/VSCO-2-CE.git", "440300901dfe9275fd84e0b7763af1f8443ae62e", FOLDER));
/** Les noms de fichiers sont une octave sous le son réel (mesuré). `v1` : doucement ; `v3` : fort. */
const file = (playing, midi, force) => join(root, FOLDER, playing, `Sum_SHTrumpet_${playing}_${NAMES[midi % 12]}${Math.floor(midi / 12) - 2}_v${force}_rr1.wav`);
const takes = (playing, force, soft) => () => range(50, 86).filter((midi) => existsSync(file(playing, midi, force))).map((midi) => ({
  midi, a: decode(file(playing, midi, force)), ...(soft && { soft: decode(file(playing, midi, soft)) }),
}));
/** Adoucit au-dessus d'une hauteur, de tant de décibels à l'octave suivante. */
const softer = (from, by) => (f) => -by * Math.max(0, Math.min(1, Math.log2(f / from)));

build("src/audio/trompette.ts", "fabriquer-trompette.mjs", {
  trompette: { takes: takes("sus", 3, 1), soften: 0.45, color: softer(3500, 3) },
  fanfare: { takes: takes("sus", 3), color: softer(4500, 3) },
  bugle: { takes: takes("sus", 1), color: () => 0 },
  sourdine: { takes: takes("harmonM-sus", 1), color: softer(6000, 3) },
});
