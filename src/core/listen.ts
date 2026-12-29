/** Écoute un enregistrement d'un bout à l'autre : ses temps, ses mesures, son air et qui le joue, son accord et son volume. */
import { findBars, leadOf, pitchesOf, tuningOf } from "./ear";
import { hushOf } from "./hush";
import { isCentred, MIDDLE, placesOf, votesOf } from "./places";
import { attacksOf, findBeats, RATE } from "./pulse";
import type { Listening } from "./recorded";
import { within, type Work } from "./work";

/** Rien à en tirer. `message` dit pourquoi, en clair. */
export class NoMusic extends Error {}

/** Niveau moyen de notre orchestre à la sortie, avec un peu plus pour la voix qui est déjà dans le disque. Mesuré sur nos morceaux. */
const LEVEL = 0.065;
/** Une crête ne dépasse jamais ce niveau. */
const PEAK = 0.7;

/** Volume à donner à un enregistrement pour qu'il sonne aussi fort que l'orchestre du jeu. Les silences ne comptent pas. */
export function loudnessOf(left: Float32Array, right: Float32Array): number {
  const size = Math.round(0.4 * RATE);
  const powers: number[] = [];
  let peak = 0;
  for (let from = 0; from + size <= left.length; from += size) {
    let power = 0;
    for (let i = from; i < from + size; i++) {
      const [l, r] = [left[i]!, right[i]!];
      power += l * l + r * r;
      peak = Math.max(peak, Math.abs(l), Math.abs(r));
    }
    powers.push(power / size / 2);
  }
  const mean = (a: readonly number[]): number => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  const heard = powers.filter((p) => p > 1e-7);
  const level = Math.sqrt(mean(heard.filter((p) => p > mean(heard) / 10)));
  return level > 0 ? Math.min(LEVEL / level, PEAK / peak) : 0;
}

/** Tout ce que l'oreille du jeu trouve. `left` et `right` : le son à 22 050 échantillons par seconde. */
export function* listen(left: Float32Array, right: Float32Array): Work<Listening> {
  const seconds = left.length / RATE;
  const gain = loudnessOf(left, right);
  if (gain === 0) throw new NoMusic("Ce fichier est muet.");
  const mono = left.map((v, i) => (v + right[i]!) / 2);
  const attacks = yield* within(attacksOf(mono), 0, 0.3);
  const beats = findBeats(attacks, seconds);
  if (beats.length < 8) throw new NoMusic("Je n'entends pas de rythme dans ce fichier.");
  const cents = yield* within(tuningOf(left, right), 0.3, 0.4);
  let pitches = yield* within(pitchesOf(left, right, cents), 0.4, 0.8);
  let heard = leadOf(pitches, attacks), places = MIDDLE;
  if (!isCentred(yield* within(votesOf(left, right, heard, cents), 0.8, 0.81))) {
    // L'air ne vient pas clairement du milieu. On réécoute sans préférer personne, pour savoir d'où il vient, puis encore une fois, de là.
    const all = leadOf(yield* within(pitchesOf(left, right, cents, "partout"), 0.81, 0.89), attacks);
    places = placesOf(yield* within(votesOf(left, right, all, cents), 0.89, 0.9));
    if (places !== MIDDLE) {
      pitches = yield* within(pitchesOf(left, right, cents, places), 0.9, 0.97);
      heard = leadOf(pitches, attacks);
    }
  }
  if (heard.length === 0) throw new NoMusic("Je n'entends pas d'air dans ce fichier.");
  const hush = yield* within(hushOf(left, right, places, gain), 0.97, 1);
  return { seconds, beats, meter: findBars(beats, attacks, pitches), cents, gain, heard, attacks: attacks.all, tones: pitches.tones, hush };
}
