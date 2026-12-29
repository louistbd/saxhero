/** Niveau de la plus forte valeur d'un son gardé : aussi fort que possible, sans saturer. */
export const PEAK = 0.89;
/** Par quoi multiplier un son pour que sa plus forte valeur soit à ce niveau, de 0 à 1. Un silence reste un silence. */
export function gainTo(channels: readonly Float32Array[], peak: number): number {
  let top = 0;
  for (const a of channels) for (const x of a) top = Math.max(top, Math.abs(x));
  return top ? peak / top : 0;
}

/** Un fichier son WAV en 16 bits, lu partout sans rien installer. `peak` : niveau de la plus forte valeur, de 0 à 1. */
export function wav(channels: readonly Float32Array[], rate: number, peak: number): Uint8Array<ArrayBuffer> {
  const sides = channels.length;
  const length = channels[0]!.length;
  const v = new DataView(new ArrayBuffer(44 + length * sides * 2));
  const word = (at: number, text: string): void => [...text].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  v.setUint32(4, v.byteLength - 8, true);
  word(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, sides, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * sides * 2, true);
  v.setUint16(32, sides * 2, true);
  v.setUint16(34, 16, true);
  word(36, "data");
  v.setUint32(40, length * sides * 2, true);
  const gain = gainTo(channels, peak) * 32767;
  channels.forEach((a, side) => {
    for (let i = 0; i < length; i++) v.setInt16(44 + (i * sides + side) * 2, Math.round(a[i]! * gain), true);
  });
  return new Uint8Array(v.buffer);
}
