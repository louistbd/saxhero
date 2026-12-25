/** Le nom des notes : fa♯ ou sol♭, selon l'armure. */
import type { SheetPitch } from "./musicxml";
import { parsePitch, pitchToMidi } from "./pitch";

const LINE = "FCGDAEB";
/** Place sur la ligne des quintes : do = 0, sol = 1, fa = -1, fa♯ = 6. Transposer revient à ajouter un nombre. */
export const placeOf = (step: string, alter: number): number => LINE.indexOf(step) - 1 + 7 * alter;
export function spell(place: number, low: number, high: number): string {
  let p = place;
  while (p > high) p -= 12;
  while (p < low) p += 12;
  return LINE[(p + 8) % 7]! + (["b", "", "#"][Math.floor((p + 1) / 7) + 1] ?? "");
}
/** Quintes à ajouter pour monter de tant de demi-tons, sans dépasser six altérations à la clé. */
export function fifthsUp(fifths: number, semitones: number): number {
  let to = fifths + (((semitones * 7) % 12) + 12) % 12;
  while (to > 6) to -= 12;
  return to - fifths;
}
/** L'orthographe d'une note la plus proche de l'armure. */
export function placeOfPc(pc: number, fifths: number): number {
  const place = (((pc * 7) % 12) + 12) % 12;
  return place > fifths + 6 ? place - 12 : place;
}
/** Une hauteur écrite comme le demande l'armure. En mineur, la note qui mène à la tonique garde son dièse : sol♯ en la mineur, pas la♭. */
export function namePitch(midi: number, fifths: number, minor: boolean): SheetPitch {
  const near = placeOfPc(midi % 12, fifths);
  const name = spell(minor && near === fifths - 4 ? near + 12 : near, -8, 12);
  return { step: name[0]!, alter: name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0, octave: Math.round((midi - pitchToMidi(parsePitch(`${name}0`))) / 12) };
}
