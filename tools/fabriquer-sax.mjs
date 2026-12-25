/**
 * Fabrique les saxophones du jeu (public/sons/<voix>-*.mp3 et src/audio/sax.ts), voir CREDITS.md :
 * - sax : un ténor joué doucement, sans vibrato (Versilian Community Sample Library, CC0) ;
 * - alto : un alto joué fort (Music Technology Group, université Pompeu Fabra, CC BY) ;
 * - soprano : un saxello joué doucement, avec le vrai vibrato du musicien (Versilian, CC0) ;
 * - canard : une voix de canard, calculée ici.
 *
 *   node tools/fabriquer-sax.mjs [dossier de travail]
 *
 * Il faut git et ffmpeg. Les sources vont dans le dossier de travail, jamais dans le projet.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { decode, hertz, seconds, SR } from "./ondes.mjs";
import { build, clone, NAMES, range, source } from "./voix.mjs";

/** Couleur : bas-médium gardé, 2,5–6 kHz adoucis (dB). */
const evening = (f) => 2 * Math.max(0, Math.min(1, Math.log2(700 / f))) - 7 * Math.max(0, Math.min(1, Math.log2(f / 1500)));

/** Versilian : les noms de fichiers sont une octave sous le son réel (mesuré). `name` rend le nom du fichier. */
function versilian(instrument, playing, name) {
  const folder = `Aerophones/Reed Aerophones/${instrument}`;
  const root = source(`vcsl-${instrument}`, (d) => clone(d, "https://github.com/sgossner/VCSL.git", "c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e", folder));
  return range(48, 84).flatMap((midi) => {
    const file = join(root, folder, playing, name(`${NAMES[midi % 12]}${Math.floor(midi / 12) - 2}`));
    return existsSync(file) ? [{ midi, a: decode(file) }] : [];
  });
}
/** L'alto de Barcelone : 33 notes, une par demi-ton depuis 49 ; une sur deux suffit. */
function barcelona() {
  const folder = "MTG Solo Saxophones/Samples";
  const root = source("mtg", (d) => clone(d, "https://github.com/sfzinstruments/mtg.solosax.git", "b494d256549b3d088fdec176ce82867f8a1f58b2", folder));
  return range(0, 16).map((i) => ({ midi: 49 + 2 * i, a: decode(join(root, folder, `alt_f_${String(2 * i + 1).padStart(2, "0")}.flac`)) }));
}
/** Un canard qui tient la note : « ou-a » nasal et éraillé, la bouche s'ouvre puis reste ouverte. */
function duck() {
  const bump = (f, centre, width) => Math.exp(-(((f - centre) / width) ** 2));
  return range(0, 11).map((i) => {
    const midi = 49 + 3 * i, a = new Float32Array(seconds(3.6));
    let phase = 0;
    for (let n = 0; n < a.length; n++) {
      const t = n / SR, f = hertz(midi) * (1 + 0.03 * Math.exp(-t / 0.03)) * (1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t));
      phase += f / SR;
      const mouth = 1150 - 550 * Math.exp(-t / 0.045);
      let v = 0;
      for (let k = 1; k * f < 4200; k++) v += Math.sin(2 * Math.PI * k * phase) * (0.06 + bump(k * f, mouth, 300) + 0.45 * bump(k * f, 2400, 420));
      // Éraillé : une vibration sur deux est plus faible, comme une anche de canard.
      a[n] = 0.2 * v * (1 - 0.22 * (0.5 + 0.5 * Math.sin(Math.PI * phase))) * Math.min(1, t / 0.012);
    }
    return { midi, a };
  });
}

/** `color` : couleur en dB selon la fréquence ; `alive` : garder le vibrato de volume du musicien. */
const VOICES = {
  sax: { takes: () => versilian("Tenor Saxophone", "Non-Vibrato", (n) => `BrettTenor_NV_Main_${n}_vl2_rr1.wav`).filter((t) => t.midi <= 82), color: evening },
  alto: { takes: barcelona, color: (f) => -4 * Math.max(0, Math.min(1, Math.log2(f / 2500))) },
  soprano: { takes: () => versilian("Saxello", "Vibrato", (n) => `BrettSaxello_SusVB_MainSpirit_${n}_vl2_rr1.wav`), color: (f) => -4 * Math.max(0, Math.min(1, Math.log2(f / 2000))), alive: true },
  canard: { takes: duck, color: () => 0, raw: true },
};

build("src/audio/sax.ts", "fabriquer-sax.mjs", VOICES);
