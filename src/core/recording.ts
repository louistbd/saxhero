import type { Hush } from "./hush";

/** La musique du joueur, derrière ses notes. Le fichier reste dans son navigateur ; le morceau n'en garde que ce qui suit. */
export interface Recording {
  /** Empreinte du fichier : c'est elle qui le retrouve. */
  readonly id: string;
  /** Nom du fichier, pour le redemander si le navigateur l'a perdu. */
  readonly file: string;
  /** Durée du fichier, en secondes. */
  readonly seconds: number;
  /** Instant de chaque temps dans le fichier. Le premier est celui de la partition ; il peut tomber avant le début du fichier. */
  readonly beats: readonly number[];
  /** Volume à donner au fichier, pour que tous sonnent aussi fort. */
  readonly gain: number;
  /** Écart d'accord avec le la 440, en centièmes de demi-ton. */
  readonly cents: number;
  /** L'accord de chaque temps, en sons réels, tel que l'oreille du jeu l'a trouvé. Absent : on ne les connaît pas. */
  readonly chords?: readonly string[];
  /** De quoi baisser celui qui joue l'air. Absent : le disque est en mono, ou le morceau date d'avant. */
  readonly hush?: Hush;
}

/** Un disque trop haut se joue un rien moins vite : il sonne alors juste avec l'instrument du joueur. */
export const rateOf = ({ cents }: Pick<Recording, "cents">): number => 2 ** (-cents / 1200);

/** Passe des temps aux secondes, et retour. Au-delà des bouts, la vitesse ne change plus. */
export interface Ruler {
  at(beat: number): number;
  beat(at: number): number;
}
export function rulerOf(beats: readonly number[]): Ruler {
  const last = beats.length - 2;
  /** Droite entre un temps et le suivant. */
  const along = (i: number, beat: number): number => beats[i]! + (beat - i) * (beats[i + 1]! - beats[i]!);
  return {
    at: (beat) => along(Math.max(0, Math.min(last, Math.floor(beat))), beat),
    beat: (at) => {
      let low = 0, high = last;
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (beats[middle]! <= at) low = middle; else high = middle - 1;
      }
      return low + (at - beats[low]!) / (beats[low + 1]! - beats[low]!);
    },
  };
}

/** L'instant du fichier qui sonne à la seconde `t` du morceau. */
export const fileTime = (recording: Recording, speed: number, t: number): number => recording.beats[0]! + t * speed * rateOf(recording);

/** L'empreinte d'un fichier : le même fichier a toujours la même, un autre en a une autre. */
export function fingerprint(bytes: Uint8Array): string {
  let a = 0x811c9dc5 ^ bytes.length, b = 0x9747b28c;
  for (let i = 0; i < bytes.length; i++) {
    a = Math.imul(a ^ bytes[i]!, 0x01000193);
    b = Math.imul(b ^ bytes[i]!, 0x5bd1e995);
    b ^= b >>> 15;
  }
  return [a ^ (a >>> 13), b].map((v) => (v >>> 0).toString(36).padStart(7, "0")).join("");
}
